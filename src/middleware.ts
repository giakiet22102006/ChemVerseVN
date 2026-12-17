import { NextRequest, NextResponse } from "next/server";
import {
  type ChemSessionPayload,
  ChemUserRole,
  getPortalHomeByRole,
  SESSION_COOKIE_NAME,
  verifyChemSessionTokenEdge as verifyChemSessionToken,
} from "@/lib/auth-shared";
import { evaluateDistributedRateLimit, type RateLimitDecision } from "@/lib/redis";
import { MARKDOWN_404_BODY, MARKDOWN_PAGE_BODIES } from "@/lib/middleware-docs";

const PUBLIC_API_PREFIXES = [
  "/api/auth/google",
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/verify-email",
  "/api/auth/resend-otp",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
  "/api/auth/emergency-lock",
  "/api/auth/logout",
  "/api/auth/session/validate",
  "/api/auth/session/heartbeat",
  "/api/auth/session/stream",
  "/api/simulated-emails",
  "/api/contact",
  "/api/health",
  "/api/mcp",
  "/api/v1",
];

const KNOWN_STATIC_ROUTES = new Set([
  "/",
  "/about",
  "/contact",
  "/privacy",
  "/docs",
  "/developer",
  "/tools/periodic-table",
  "/tools/chem-reference",
  "/auth/login",
  "/auth/register",
  "/auth/verify-email",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/auth/emergency-lock",
  "/student/dashboard",
  "/student/learn",
  "/student/exams",
  "/student/virtual-lab",
  "/student/reaction-chains",
  "/student/molecular-3d",
  "/student/ai-tutor",
  "/student/chembattle",
  "/student/profile",
  "/student/classrooms",
  "/teacher/dashboard",
  "/teacher/profile",
  "/teacher/classrooms",
  "/teacher/exams/create",
  "/teacher/questions",
  "/teacher/lessons",
  "/admin-portal",
  "/admin-portal/dashboard",
  "/admin-portal/users",
  "/admin-portal/classrooms",
  "/admin-portal/exams",
  "/admin-portal/curriculum",
  "/admin-portal/contacts",
  "/admin-portal/security-logs",
  "/.well-known/mcp",
  "/.well-known/mcp.json",
  "/sitemap.xml",
  "/robots.txt",
  "/llms.txt",
  "/llms-full.txt",
  "/openapi.json",
  "/og-image.png",
  "/opengraph-image",
  "/twitter-image",
  "/icon",
  "/apple-icon",
  "/favicon.ico",
]);

const KNOWN_PREFIXES = [
  "/api/",
  "/.well-known/",
  "/student/learn/",
  "/student/exams/",
  "/student/exam/",
  "/student/classrooms/",
  "/teacher/classrooms/",
  "/teacher/exams/",
  "/_next/",
];

const AUTH_ENTRY_POST_PREFIXES = [
  "/api/auth/login",
  "/api/auth/google",
  "/api/auth/register",
  "/api/auth/verify-email",
];

const STRICT_POST_API_PREFIXES = [
  "/api/auth/resend-otp",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
  "/api/auth/emergency-lock",
  "/api/contact",
];

const PROCTOR_SNAPSHOT_GET_REGEX = /^\/api\/classrooms\/[^/]+\/proctoring\/snapshot\/?$/;

const PUBLIC_STUDENT_ROUTES = new Set(["/student/molecular-3d"]);

const API_STATIC_CSP =
  "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

/**
 * Trích xuất IP khách chống giả mạo X-Forwarded-For:
 * Ưu tiên header do edge proxy đáng tin cậy gắn (x-vercel-forwarded-for, cf-connecting-ip, x-real-ip).
 * Nếu chỉ có x-forwarded-for, lấy hop ngoài cùng bên phải do reverse proxy thêm vào thay vì hop đầu tiên
 * vốn dễ bị client tự chèn giả mạo.
 */
export function extractClientIp(req: NextRequest): string {
  const trustedSingleHeaders = [
    req.headers.get("x-vercel-forwarded-for"),
    req.headers.get("cf-connecting-ip"),
    req.headers.get("x-real-ip"),
  ];

  for (const headerVal of trustedSingleHeaders) {
    if (!headerVal) continue;
    const parts = headerVal
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const candidate = parts[parts.length - 1];
    if (candidate) {
      return candidate.slice(0, 64);
    }
  }

  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const rightmost = parts[parts.length - 1];
    if (rightmost) {
      return rightmost.slice(0, 64);
    }
  }

  return "local-client";
}

async function evaluateRateLimit(
  req: NextRequest,
  pathname: string,
  decoded: ChemSessionPayload | null
): Promise<RateLimitDecision> {
  const ip = extractClientIp(req);

  // 1. Authenticated proctoring snapshot reads: high-throughput per-user bucket (300/min)
  if (req.method === "GET" && decoded && PROCTOR_SNAPSHOT_GET_REGEX.test(pathname)) {
    return evaluateDistributedRateLimit({
      bucketKey: `proctor-img:user:${decoded.userId}`,
      limit: 300,
      windowSeconds: 60,
    });
  }

  // 2. Classroom join: per-user bucket (15/min) + school-NAT IP safety net (120/min)
  if (
    req.method === "POST" &&
    (pathname === "/api/classrooms/join" || pathname.startsWith("/api/classrooms/join/"))
  ) {
    if (decoded) {
      const [userDecision, ipDecision] = await Promise.all([
        evaluateDistributedRateLimit({
          bucketKey: `join:user:${decoded.userId}`,
          limit: 15,
          windowSeconds: 60,
        }),
        evaluateDistributedRateLimit({
          bucketKey: `join:ip:${ip}`,
          limit: 120,
          windowSeconds: 60,
        }),
      ]);
      if (!userDecision.allowed) return userDecision;
      if (!ipDecision.allowed) return ipDecision;
      return userDecision;
    }

    return evaluateDistributedRateLimit({
      bucketKey: `strict:${ip}:/api/classrooms/join`,
      limit: 20,
      windowSeconds: 60,
    });
  }

  // 3. School-NAT friendly auth entry endpoints (80 req/min per IP; login also enforces per-email guard)
  if (
    req.method === "POST" &&
    AUTH_ENTRY_POST_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    )
  ) {
    return evaluateDistributedRateLimit({
      bucketKey: `strict:${ip}:${pathname}`,
      limit: 80,
      windowSeconds: 60,
    });
  }

  // 4. High-sensitivity abuse-prone endpoints remain strict 20 req/min per IP
  if (
    req.method === "POST" &&
    STRICT_POST_API_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    )
  ) {
    return evaluateDistributedRateLimit({
      bucketKey: `strict:${ip}:${pathname}`,
      limit: 20,
      windowSeconds: 60,
    });
  }

  // 5. General routes: isolate authenticated users behind school NAT by userId, fallback to IP for anonymous traffic
  const bucketKey = decoded ? `user:${decoded.userId}` : `ip:${ip}`;
  return evaluateDistributedRateLimit({
    bucketKey,
    limit: 180,
    windowSeconds: 60,
  });
}

function isKnownRoute(pathname: string): boolean {
  if (KNOWN_STATIC_ROUTES.has(pathname)) return true;
  return KNOWN_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

function isPublicApiRoute(pathname: string): boolean {
  return PUBLIC_API_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function generateCspNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function buildPageContentSecurityPolicy(nonce: string, isHttps: boolean): string {
  const isDev = process.env.NODE_ENV !== "production";
  const scriptSrc = [
    "'self'",
    `'nonce-${nonce}'`,
    "'strict-dynamic'",
    "https://accounts.google.com/gsi/client",
    ...(isDev ? ["'unsafe-eval'"] : []),
  ].join(" ");

  return [
    "default-src 'none'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style",
    "img-src 'self' data: blob: https://*.blob.vercel-storage.com https://lh3.googleusercontent.com",
    "font-src 'self' data:",
    "connect-src 'self' https://accounts.google.com/gsi/",
    "media-src 'self'",
    "manifest-src 'self'",
    "worker-src 'self' blob:",
    "frame-src 'self' https://accounts.google.com/gsi/",
    "frame-ancestors 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    ...(!isDev && isHttps ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}

function applyRateLimitHeaders(
  res: NextResponse,
  decision?: RateLimitDecision
): NextResponse {
  const limit = decision?.limit ?? 180;
  const remaining = decision?.remaining ?? 179;
  const reset = decision?.resetSeconds ?? 60;

  res.headers.set("RateLimit-Limit", String(limit));
  res.headers.set("RateLimit-Remaining", String(remaining));
  res.headers.set("RateLimit-Reset", String(reset));
  res.headers.set("RateLimit-Policy", `${limit};w=60`);
  res.headers.set("X-RateLimit-Limit", String(limit));
  res.headers.set("X-RateLimit-Remaining", String(remaining));
  res.headers.set("X-RateLimit-Reset", String(reset));
  res.headers.set("X-API-Version", "1.0");
  res.headers.set("Vary", "Accept");
  if (!res.headers.has("Content-Security-Policy")) {
    res.headers.set("Content-Security-Policy", API_STATIC_CSP);
  }
  if (!res.headers.has("Cross-Origin-Opener-Policy")) {
    res.headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  }
  return res;
}

function createNoncePageResponse(
  req: NextRequest,
  decision?: RateLimitDecision
): NextResponse {
  const nonce = generateCspNonce();
  const isHttps =
    req.nextUrl.protocol === "https:" ||
    req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() === "https";
  const csp = buildPageContentSecurityPolicy(nonce, isHttps);

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const res = NextResponse.next({
    request: { headers: requestHeaders },
  });
  res.headers.set("Content-Security-Policy", csp);
  return applyRateLimitHeaders(res, decision);
}

function createProblemResponse(params: {
  status: number;
  title: string;
  code: string;
  detail: string;
  pathname: string;
  decision: RateLimitDecision;
  retryAfterSeconds?: number;
}): NextResponse {
  const res = NextResponse.json(
    {
      ok: false,
      error: params.detail,
      type: "https://chem-verse-vn.vercel.app/docs#errors",
      title: params.title,
      status: params.status,
      code: params.code,
      detail: params.detail,
      instance: params.pathname,
      timestamp: new Date().toISOString(),
    },
    { status: params.status }
  );
  if (params.retryAfterSeconds !== undefined) {
    res.headers.set("Retry-After", String(params.retryAfterSeconds));
  }
  return applyRateLimitHeaders(res, params.decision);
}

function isRoleAuthorizedForPath(role: ChemUserRole, pathname: string): boolean {
  if (pathname.startsWith("/admin-portal") || pathname.startsWith("/api/admin")) {
    return role === "ADMIN";
  }
  if (pathname.startsWith("/teacher") || pathname.startsWith("/api/teacher")) {
    return role === "TEACHER" || role === "ADMIN";
  }
  if (pathname.startsWith("/student") || pathname.startsWith("/api/student")) {
    return role === "STUDENT" || role === "TEACHER" || role === "ADMIN";
  }
  return true;
}

function isProtectedPath(pathname: string): boolean {
  if (
    PUBLIC_STUDENT_ROUTES.has(pathname) ||
    pathname.startsWith("/student/molecular-3d/")
  ) {
    return false;
  }

  return (
    pathname.startsWith("/student") ||
    pathname.startsWith("/teacher") ||
    pathname.startsWith("/admin-portal") ||
    pathname.startsWith("/api/student") ||
    pathname.startsWith("/api/teacher") ||
    pathname.startsWith("/api/admin")
  );
}

function acceptsMarkdown(req: NextRequest): boolean {
  const acceptHeader = req.headers.get("accept");
  return Boolean(acceptHeader && acceptHeader.includes("text/markdown"));
}

function handleMarkdownNegotiation(
  pathname: string,
  rateDecision: RateLimitDecision
): NextResponse | null {
  const staticBody = MARKDOWN_PAGE_BODIES[pathname];
  if (staticBody) {
    return applyRateLimitHeaders(
      new NextResponse(staticBody, {
        status: 200,
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          Vary: "Accept",
        },
      }),
      rateDecision
    );
  }

  if (!isKnownRoute(pathname)) {
    return applyRateLimitHeaders(
      new NextResponse(MARKDOWN_404_BODY, {
        status: 404,
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          Vary: "Accept",
        },
      }),
      rateDecision
    );
  }

  return null;
}

async function handleApiRequest(
  req: NextRequest,
  pathname: string,
  rawToken: string | null | undefined,
  decoded: ChemSessionPayload | null,
  rateDecision: RateLimitDecision
): Promise<NextResponse> {
  if (isPublicApiRoute(pathname)) {
    return applyRateLimitHeaders(NextResponse.next(), rateDecision);
  }

  if (!rawToken) {
    return createProblemResponse({
      status: 401,
      title: "Unauthorized: Missing Token",
      code: "MISSING_TOKEN",
      detail: "Yêu cầu API bị từ chối: Chưa xác thực phiên đăng nhập.",
      pathname,
      decision: rateDecision,
    });
  }

  if (!decoded) {
    return createProblemResponse({
      status: 401,
      title: "Unauthorized: Invalid or Expired Token",
      code: "INVALID_OR_EXPIRED_TOKEN",
      detail: "Token phiên đăng nhập không hợp lệ hoặc đã hết hạn.",
      pathname,
      decision: rateDecision,
    });
  }

  if (!isRoleAuthorizedForPath(decoded.role, pathname)) {
    return createProblemResponse({
      status: 403,
      title: "Forbidden Role",
      code: "FORBIDDEN_ROLE",
      detail: `Truy cập API bị chặn: Tài khoản ${decoded.role} không có quyền truy cập ${pathname}.`,
      pathname,
      decision: rateDecision,
    });
  }

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-chemverse-user-id", decoded.userId);
  requestHeaders.set("x-chemverse-role", decoded.role);
  requestHeaders.set("x-chemverse-session-id", decoded.sessionId);

  const res = NextResponse.next({
    request: { headers: requestHeaders },
  });
  return applyRateLimitHeaders(res, rateDecision);
}

async function handleAuthPageAccess(
  req: NextRequest,
  cookieToken: string | undefined,
  decoded: ChemSessionPayload | null,
  rateDecision: RateLimitDecision
): Promise<NextResponse> {
  if (!cookieToken) {
    return createNoncePageResponse(req, rateDecision);
  }

  if (!decoded) {
    const cleanRes = createNoncePageResponse(req, rateDecision);
    cleanRes.cookies.delete(SESSION_COOKIE_NAME);
    return cleanRes;
  }

  return NextResponse.redirect(new URL(getPortalHomeByRole(decoded.role), req.url));
}

async function handleProtectedPageAccess(
  req: NextRequest,
  pathname: string,
  cookieToken: string | undefined,
  decoded: ChemSessionPayload | null,
  rateDecision: RateLimitDecision
): Promise<NextResponse> {
  if (!cookieToken) {
    const loginUrl = new URL("/auth/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    if (pathname.startsWith("/admin-portal")) {
      loginUrl.searchParams.set("portal", "admin");
    }
    return NextResponse.redirect(loginUrl);
  }

  if (!decoded) {
    const loginUrl = new URL("/auth/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    const redirectRes = NextResponse.redirect(loginUrl);
    redirectRes.cookies.delete(SESSION_COOKIE_NAME);
    return redirectRes;
  }

  if (pathname === "/student/profile" && decoded.role === "TEACHER") {
    return NextResponse.redirect(new URL("/teacher/profile", req.url));
  }

  if (!isRoleAuthorizedForPath(decoded.role, pathname)) {
    const correctHome = new URL(getPortalHomeByRole(decoded.role), req.url);
    correctHome.searchParams.set("forbiddenPortal", pathname);
    correctHome.searchParams.set("forbiddenPath", pathname);
    return NextResponse.redirect(correctHome);
  }

  return createNoncePageResponse(req, rateDecision);
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/student/exams/") && pathname !== "/student/exams") {
    const suffix = pathname.slice("/student/exams/".length);
    if (suffix) {
      const targetUrl = new URL(`/student/exam/${suffix}${req.nextUrl.search}`, req.url);
      return NextResponse.redirect(targetUrl, 308);
    }
  }

  const cookieToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const authHeader = req.headers.get("authorization");
  const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
  const rawToken = cookieToken || bearerToken;
  const decoded = rawToken ? await verifyChemSessionToken(rawToken) : null;

  const rateDecision = await evaluateRateLimit(req, pathname, decoded);
  if (!rateDecision.allowed) {
    return createProblemResponse({
      status: 429,
      title: "Too Many Requests",
      code: "RATE_LIMIT_EXCEEDED",
      detail: `Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau ${rateDecision.resetSeconds} giây.`,
      pathname,
      decision: rateDecision,
      retryAfterSeconds: rateDecision.resetSeconds,
    });
  }

  if (
    pathname === "/.well-known/mcp" ||
    pathname === "/.well-known/mcp.json" ||
    pathname === "/api/mcp"
  ) {
    const rewriteRes = NextResponse.rewrite(new URL("/api/v1/mcp", req.url));
    return applyRateLimitHeaders(rewriteRes, rateDecision);
  }

  if (acceptsMarkdown(req)) {
    const mdRes = handleMarkdownNegotiation(pathname, rateDecision);
    if (mdRes) return mdRes;
  }

  if (pathname.startsWith("/api/")) {
    return handleApiRequest(req, pathname, rawToken, decoded, rateDecision);
  }

  const cookieDecoded = cookieToken ? decoded : null;

  if (pathname === "/auth/login" || pathname === "/auth/register") {
    return handleAuthPageAccess(req, cookieToken, cookieDecoded, rateDecision);
  }

  if (isProtectedPath(pathname)) {
    return handleProtectedPageAccess(req, pathname, cookieToken, cookieDecoded, rateDecision);
  }

  return createNoncePageResponse(req, rateDecision);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon|apple-icon|opengraph-image|twitter-image|og-image.png|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff|woff2)$).*)",
  ],
};
