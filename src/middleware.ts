import { NextRequest, NextResponse } from "next/server";
import {
  ChemUserRole,
  getPortalHomeByRole,
  SESSION_COOKIE_NAME,
  verifyChemSessionTokenEdge as verifyChemSessionToken,
} from "@/lib/auth-shared";
import { evaluateDistributedRateLimit, type RateLimitDecision } from "@/lib/redis";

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

const STRICT_POST_API_PREFIXES = [
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/verify-email",
  "/api/auth/resend-otp",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
  "/api/contact",
];

function extractClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip")?.trim() || "local-client";
}

async function evaluateRateLimit(req: NextRequest, pathname: string): Promise<RateLimitDecision> {
  const isStrictAuthPost =
    req.method === "POST" &&
    STRICT_POST_API_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );

  const limit = isStrictAuthPost ? 20 : 180;
  const ip = extractClientIp(req);
  const bucketKey = isStrictAuthPost ? `strict:${ip}:${pathname}` : `general:${ip}`;

  return evaluateDistributedRateLimit({
    bucketKey,
    limit,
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

const API_STATIC_CSP =
  "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

/**
 * Sinh chuỗi nonce ngẫu nhiên 128-bit (base64) chuẩn mật mã Web Crypto cho từng request HTML.
 * Dùng trong Content-Security-Policy (`'nonce-...' 'strict-dynamic'`) để loại bỏ `'unsafe-inline'`
 * khỏi `script-src` mà vẫn tương thích Next.js 15 App Router + Google Identity Services.
 */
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

const PUBLIC_STUDENT_ROUTES = new Set([
  "/student/molecular-3d",
]);

function isProtectedPath(pathname: string): boolean {
  // Cho phép khách vãng lai xem thử mô hình phân tử 3D không cần đăng nhập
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
  if (!acceptHeader) return false;
  return acceptHeader.includes("text/markdown");
}

const MARKDOWN_HOMEPAGE_BODY = `# ChemVerse VN — Nền Tảng Học Tập & Luyện Thi Hóa Học THPT 2025

ChemVerse VN là hệ sinh thái số hóa học tập, thực hành thí nghiệm ảo 3D và luyện thi môn Hóa học Trung học Phổ thông (Lớp 10, 11, 12) theo Chương trình Giáo dục Phổ thông (GDPT) 2018 và ma trận cấu trúc đề thi Tốt nghiệp THPT từ năm 2025 của Bộ Giáo dục & Đào tạo Việt Nam.

## Tính Năng & Không Gian Học Tập Cốt Lõi
- **Lộ trình học theo khối lớp**: Hệ thống bài giảng Hóa 10, 11, 12 chuẩn hóa danh pháp tiếng Anh quốc tế IUPAC mới nhất.
- **Phòng thi thử THPT 2025**: Ngân hàng đề thi trắc nghiệm đầy đủ 3 phần (18 câu nhiều lựa chọn, 4 câu đúng/sai đa lệnh, 6 câu trả lời ngắn).
- **Phòng thí nghiệm ảo 3D**: Trực quan hóa cấu trúc nguyên tử, mô hình phân tử 3D, mô phỏng chuẩn độ axit - bazơ với chỉ thị màu và tính tan.
- **Công cụ Hóa học tương tác**: Bảng tuần hoàn 118 nguyên tố hóa học, bảng tính tan & màu kết tủa, dãy điện hóa và pin Galvani.
- **Gia sư AI Socratic**: Hướng dẫn học sinh giải bài theo 4 định luật Bảo toàn (Khối lượng, Mol, Điện tích, Electron).
- **Official CLI**: \`npx chemverse-vn element Fe\` | \`npx chemverse-vn exam-2025\`

## Điều Hướng Nhanh Cho AI Agents & Người Dùng
- **Lộ trình học**: https://chem-verse-vn.vercel.app/student/learn
- **Phòng thi thử 2025**: https://chem-verse-vn.vercel.app/student/exams
- **Phòng thí nghiệm ảo**: https://chem-verse-vn.vercel.app/student/virtual-lab
- **Bảng tuần hoàn 118 nguyên tố**: https://chem-verse-vn.vercel.app/tools/periodic-table
- **Bảng tính tan & Dãy điện hóa**: https://chem-verse-vn.vercel.app/tools/chem-reference
- **Giới thiệu**: https://chem-verse-vn.vercel.app/about
- **Liên hệ**: https://chem-verse-vn.vercel.app/contact
- **Chính sách bảo mật**: https://chem-verse-vn.vercel.app/privacy
- **Tài liệu Nhà phát triển & MCP**: https://chem-verse-vn.vercel.app/docs
- **Model Context Protocol (MCP)**: https://chem-verse-vn.vercel.app/.well-known/mcp
- **REST API v1**: https://chem-verse-vn.vercel.app/api/v1/elements
- **OpenAPI 3.1 Specification**: https://chem-verse-vn.vercel.app/openapi.json
- **Sitemap**: https://chem-verse-vn.vercel.app/sitemap.xml
- **Agent Instructions**: https://chem-verse-vn.vercel.app/llms.txt
`;

const MARKDOWN_404_BODY = `# 404 Not Found — ChemVerse VN

Đường dẫn bạn yêu cầu không tồn tại trên hệ thống ChemVerse VN.

### Tài nguyên tham khảo dành cho AI Agents & Người dùng:
- **Trang chủ ChemVerse VN**: https://chem-verse-vn.vercel.app/
- **Agent Instructions (when-to-use guidance)**: https://chem-verse-vn.vercel.app/llms.txt
- **Sitemap XML**: https://chem-verse-vn.vercel.app/sitemap.xml
- **Tài liệu Nhà phát triển & MCP**: https://chem-verse-vn.vercel.app/docs
- **Model Context Protocol (MCP) Server**: https://chem-verse-vn.vercel.app/.well-known/mcp
- **OpenAPI 3.1 Spec**: https://chem-verse-vn.vercel.app/openapi.json
`;

const MARKDOWN_ABOUT_BODY = `# Giới Thiệu Dự Án ChemVerse VN — Nền Tảng Hóa Học THPT Chuẩn 2025

ChemVerse VN là nền tảng học tập, ôn luyện và làm chủ môn Hóa học THPT theo chuẩn Chương trình GDPT 2018 và cấu trúc đề thi Tốt nghiệp THPT mới từ năm 2025 của Bộ GD&ĐT Việt Nam.

## Sứ Mệnh Giáo Dục
- Trực quan hóa kiến thức hóa học trừu tượng thông qua mô phỏng 3D và phòng lab ảo.
- Phổ cập danh pháp quốc tế IUPAC theo định hướng hiện đại hóa giáo dục.
- Đồng hành cùng học sinh và giáo viên trong cấu trúc đề thi mới 3 phần (nhiều lựa chọn, đúng/sai, trả lời ngắn).

## Liên Kết Hữu Ích
- **Trang chủ**: https://chem-verse-vn.vercel.app/
- **Liên hệ**: https://chem-verse-vn.vercel.app/contact
- **Bảo mật**: https://chem-verse-vn.vercel.app/privacy
- **Sitemap**: https://chem-verse-vn.vercel.app/sitemap.xml
- **Agent Spec**: https://chem-verse-vn.vercel.app/llms.txt
`;

const MARKDOWN_CONTACT_BODY = `# Liên Hệ Ban Quản Trị & Đội Ngũ Phát Triển ChemVerse VN

Thông tin liên hệ chính thức của ChemVerse VN phục vụ hỗ trợ kỹ thuật, hợp tác trường học và góp ý đề thi:
- **Địa chỉ trụ sở**: Tòa nhà ChemVerse Tech, Số 1 Đại Cồ Việt, Phường Bách Khoa, Quận Hai Bà Trưng, Hà Nội, Việt Nam. Mã bưu chính: 100000.
- **Hotline**: +84-24-3869-2025 (08:00 – 21:00 GMT+7, Thứ 2 – Thứ 7).
- **Email Hỗ trợ**: support@chemverse.vn
- **Email Học vụ & Đề thi**: academic@chemverse.vn
- **Website**: https://chem-verse-vn.vercel.app/
- **Sitemap**: https://chem-verse-vn.vercel.app/sitemap.xml
`;

const MARKDOWN_PRIVACY_BODY = `# Chính Sách Bảo Mật Thông Tin & Quyền Riêng Tư — ChemVerse VN

ChemVerse VN cam kết bảo vệ dữ liệu cá nhân của học sinh và giáo viên theo Nghị định 13/2023/NĐ-CP:
1. **Thu thập tối thiểu**: Chỉ lưu thông tin tài khoản và lịch sử làm bài thi. Mật khẩu được mã hóa một chiều an toàn bằng Bcrypt/PBKDF2.
2. **Bảo mật phiên đăng nhập**: Sử dụng HTTP-Only Secure JWT cookie và bảo vệ chống gian lận kiểm tra chéo thiết bị.
3. **Không thương mại hóa**: Tuyệt đối không bán dữ liệu học sinh/giáo viên cho bên thứ ba.
4. **Quyền người dùng**: Có quyền yêu cầu truy xuất hoặc xóa vĩnh viễn dữ liệu tài khoản bất cứ lúc nào.
`;

const MARKDOWN_DOCS_BODY = `# Tài Liệu Nhà Phát Triển, REST API v1, CLI Tool & Model Context Protocol (MCP) | ChemVerse VN

ChemVerse VN cung cấp các chuẩn kết nối mở cho nhà phát triển và AI Agents (Claude, ChatGPT, Cursor, Gemini):

## 1. Official CLI Tool
\`\`\`bash
npx chemverse-vn element Fe
npx chemverse-vn exam-2025
\`\`\`

## 2. Model Context Protocol (MCP)
- **Manifest / Discovery**: \`https://chem-verse-vn.vercel.app/.well-known/mcp\`
- **Endpoint**: \`https://chem-verse-vn.vercel.app/api/v1/mcp\`
- **Protocol**: JSON-RPC 2.0 (Streamable HTTP transport)
- **Tools**: \`search_chemical_element\`, \`check_solubility\`, \`get_exam_structure_2025\`, \`balance_redox_reaction\`
- **Resources**: \`chemverse://elements/periodic-table\`, \`chemverse://data/solubility-rules\`, \`chemverse://curriculum/exam-matrix-2025\`

## 3. Versioned REST API (v1)
- \`GET /api/v1/elements?query=Fe\`
- \`GET /api/v1/solubility?cation=Ag%2B&anion=Cl-\`
- \`GET /api/v1/exam-structure\`
- Rate Limiting: 120 req/min with standard \`RateLimit-Limit\`, \`RateLimit-Remaining\`, \`RateLimit-Reset\` headers.

## 4. OpenAPI 3.1 & Content Negotiation
- **OpenAPI Spec**: https://chem-verse-vn.vercel.app/openapi.json
- **Markdown Negotiation**: Gửi header \`Accept: text/markdown\` đến bất kỳ endpoint nào để nhận tài liệu dạng Markdown.
- **Sitemap**: https://chem-verse-vn.vercel.app/sitemap.xml
`;

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Chuẩn hóa route làm bài thi duy nhất: chuyển hướng /student/exams/[id] -> /student/exam/[id]
  if (pathname.startsWith("/student/exams/") && pathname !== "/student/exams") {
    const suffix = pathname.slice("/student/exams/".length);
    if (suffix) {
      const targetUrl = new URL(`/student/exam/${suffix}${req.nextUrl.search}`, req.url);
      return NextResponse.redirect(targetUrl, 308);
    }
  }

  const rateDecision = await evaluateRateLimit(req, pathname);
  if (!rateDecision.allowed) {
    const limitedRes = NextResponse.json(
      {
        type: "https://chem-verse-vn.vercel.app/docs#errors",
        title: "Too Many Requests",
        status: 429,
        code: "RATE_LIMIT_EXCEEDED",
        detail: `Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau ${rateDecision.resetSeconds} giây.`,
        instance: pathname,
        timestamp: new Date().toISOString(),
      },
      { status: 429 }
    );
    limitedRes.headers.set("Retry-After", String(rateDecision.resetSeconds));
    return applyRateLimitHeaders(limitedRes, rateDecision);
  }

  // ==========================================================================
  // A. REWRITE CHO MODEL CONTEXT PROTOCOL (MCP):
  //    Cho phép gọi /.well-known/mcp, /.well-known/mcp.json, /api/mcp
  // ==========================================================================
  if (
    pathname === "/.well-known/mcp" ||
    pathname === "/.well-known/mcp.json" ||
    pathname === "/api/mcp"
  ) {
    return NextResponse.rewrite(new URL("/api/v1/mcp", req.url));
  }

  // ==========================================================================
  // B. MARKDOWN CONTENT NEGOTIATION (acceptmarkdown.com) & AGENT-FRIENDLY 404:
  // ==========================================================================
  if (acceptsMarkdown(req)) {
    if (pathname === "/") {
      return applyRateLimitHeaders(
        new NextResponse(MARKDOWN_HOMEPAGE_BODY, {
          status: 200,
          headers: {
            "Content-Type": "text/markdown; charset=utf-8",
            Vary: "Accept",
          },
        }),
        rateDecision
      );
    }

    if (pathname === "/about") {
      return applyRateLimitHeaders(
        new NextResponse(MARKDOWN_ABOUT_BODY, {
          status: 200,
          headers: {
            "Content-Type": "text/markdown; charset=utf-8",
            Vary: "Accept",
          },
        }),
        rateDecision
      );
    }

    if (pathname === "/contact") {
      return applyRateLimitHeaders(
        new NextResponse(MARKDOWN_CONTACT_BODY, {
          status: 200,
          headers: {
            "Content-Type": "text/markdown; charset=utf-8",
            Vary: "Accept",
          },
        }),
        rateDecision
      );
    }

    if (pathname === "/privacy") {
      return applyRateLimitHeaders(
        new NextResponse(MARKDOWN_PRIVACY_BODY, {
          status: 200,
          headers: {
            "Content-Type": "text/markdown; charset=utf-8",
            Vary: "Accept",
          },
        }),
        rateDecision
      );
    }

    if (pathname === "/docs" || pathname === "/developer") {
      return applyRateLimitHeaders(
        new NextResponse(MARKDOWN_DOCS_BODY, {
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
  }

  const cookieToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const authHeader = req.headers.get("authorization");
  const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
  const rawToken = cookieToken || bearerToken;

  // ==========================================================================
  // 1. BẢO VỆ TOÀN BỘ API ROUTES (/api/*):
  // ==========================================================================
  if (pathname.startsWith("/api/")) {
    if (isPublicApiRoute(pathname)) {
      const res = NextResponse.next();
      return applyRateLimitHeaders(res, rateDecision);
    }

    if (!rawToken) {
      const errorRes = NextResponse.json(
        {
          type: "https://chem-verse-vn.vercel.app/docs#errors",
          title: "Unauthorized: Missing Token",
          status: 401,
          code: "MISSING_TOKEN",
          detail: "Yêu cầu API bị từ chối: Chưa xác thực phiên đăng nhập.",
          instance: pathname,
          timestamp: new Date().toISOString(),
        },
        { status: 401 }
      );
      return applyRateLimitHeaders(errorRes, rateDecision);
    }

    const decoded = await verifyChemSessionToken(rawToken);
    if (!decoded) {
      const errorRes = NextResponse.json(
        {
          type: "https://chem-verse-vn.vercel.app/docs#errors",
          title: "Unauthorized: Invalid or Expired Token",
          status: 401,
          code: "INVALID_OR_EXPIRED_TOKEN",
          detail: "Token phiên đăng nhập không hợp lệ hoặc đã hết hạn.",
          instance: pathname,
          timestamp: new Date().toISOString(),
        },
        { status: 401 }
      );
      return applyRateLimitHeaders(errorRes, rateDecision);
    }

    if (!isRoleAuthorizedForPath(decoded.role, pathname)) {
      const errorRes = NextResponse.json(
        {
          type: "https://chem-verse-vn.vercel.app/docs#errors",
          title: "Forbidden Role",
          status: 403,
          code: "FORBIDDEN_ROLE",
          detail: `Truy cập API bị chặn: Tài khoản ${decoded.role} không có quyền truy cập ${pathname}.`,
          instance: pathname,
          timestamp: new Date().toISOString(),
        },
        { status: 403 }
      );
      return applyRateLimitHeaders(errorRes, rateDecision);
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

  // ==========================================================================
  // 2. XỬ LÝ TRANG ĐĂNG NHẬP / ĐĂNG KÝ KHI ĐÃ CÓ COOKIE
  // ==========================================================================
  if (pathname === "/auth/login" || pathname === "/auth/register") {
    if (!cookieToken) {
      return createNoncePageResponse(req, rateDecision);
    }

    const decoded = await verifyChemSessionToken(cookieToken);
    if (!decoded) {
      const cleanRes = createNoncePageResponse(req, rateDecision);
      cleanRes.cookies.delete(SESSION_COOKIE_NAME);
      return cleanRes;
    }

    return NextResponse.redirect(new URL(getPortalHomeByRole(decoded.role), req.url));
  }

  // ==========================================================================
  // 3. BẢO VỆ PHÂN LUỒNG GIAO DIỆN:
  // ==========================================================================
  if (isProtectedPath(pathname)) {
    if (!cookieToken) {
      const loginUrl = new URL("/auth/login", req.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      if (pathname.startsWith("/admin-portal")) {
        loginUrl.searchParams.set("portal", "admin");
      }
      return NextResponse.redirect(loginUrl);
    }

    const decoded = await verifyChemSessionToken(cookieToken);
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

  return createNoncePageResponse(req, rateDecision);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon|apple-icon|opengraph-image|twitter-image|og-image.png|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff|woff2)$).*)",
  ],
};
