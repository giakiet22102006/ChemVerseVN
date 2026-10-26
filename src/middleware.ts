import { NextRequest, NextResponse } from "next/server";
import {
  ChemUserRole,
  getPortalHomeByRole,
  SESSION_COOKIE_NAME,
  verifyChemSessionTokenEdge as verifyChemSessionToken,
} from "@/lib/auth-shared";

const PUBLIC_API_PREFIXES = [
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
  "/api/auth/session/simulate-concurrent-login",
  "/api/simulated-emails",
];

function isPublicApiRoute(pathname: string): boolean {
  return PUBLIC_API_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function getRequiredRoleForPath(pathname: string): ChemUserRole | null {
  if (pathname.startsWith("/student") || pathname.startsWith("/api/student")) {
    return "STUDENT";
  }
  if (pathname.startsWith("/teacher") || pathname.startsWith("/api/teacher")) {
    return "TEACHER";
  }
  if (pathname.startsWith("/admin-portal") || pathname.startsWith("/api/admin")) {
    return "ADMIN";
  }
  return null;
}

async function verifySessionAgainstDatabase(req: NextRequest, token: string) {
  try {
    const validateUrl = new URL("/api/auth/session/validate", req.url);
    const res = await fetch(validateUrl.toString(), {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });
    const data = await res.json();
    return { status: res.status, data };
  } catch {
    return null;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const cookieToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const authHeader = req.headers.get("authorization");
  const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
  const rawToken = cookieToken || bearerToken;

  // ==========================================================================
  // 1. BẢO VỆ TOÀN BỘ API ROUTES (/api/*):
  //    Đối chiếu bắt buộc `token.sessionId === user.activeSessionId` + RBAC
  // ==========================================================================
  if (pathname.startsWith("/api/")) {
    if (isPublicApiRoute(pathname)) {
      return NextResponse.next();
    }

    if (!rawToken) {
      return NextResponse.json(
        {
          ok: false,
          code: "MISSING_TOKEN",
          error: "Yêu cầu API bị từ chối: Chưa xác thực phiên đăng nhập.",
        },
        { status: 401 }
      );
    }

    const decoded = await verifyChemSessionToken(rawToken);
    if (!decoded) {
      return NextResponse.json(
        {
          ok: false,
          code: "INVALID_OR_EXPIRED_TOKEN",
          error: "Token phiên đăng nhập không hợp lệ hoặc đã hết hạn.",
        },
        { status: 401 }
      );
    }

    const requiredApiRole = getRequiredRoleForPath(pathname);
    if (requiredApiRole && decoded.role !== requiredApiRole) {
      return NextResponse.json(
        {
          ok: false,
          code: "FORBIDDEN_ROLE",
          error: `Truy cập API bị chặn: Yêu cầu quyền ${requiredApiRole}, tài khoản hiện tại là ${decoded.role}.`,
        },
        { status: 403 }
      );
    }

    // Đối chiếu trực tiếp `token.sessionId === user.activeSessionId` trong CSDL
    const dbValidation = await verifySessionAgainstDatabase(req, rawToken);
    if (dbValidation && !dbValidation.data?.valid) {
      return NextResponse.json(dbValidation.data, { status: dbValidation.status });
    }

    const requestHeaders = new Headers(req.headers);
    requestHeaders.set("x-chemverse-user-id", decoded.userId);
    requestHeaders.set("x-chemverse-role", decoded.role);
    requestHeaders.set("x-chemverse-session-id", decoded.sessionId);

    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  }

  // ==========================================================================
  // 2. XỬ LÝ TRANG ĐĂNG NHẬP / ĐĂNG KÝ KHI ĐÃ CÓ COOKIE
  // ==========================================================================
  if (pathname === "/auth/login" || pathname === "/auth/register") {
    if (!cookieToken) {
      return NextResponse.next();
    }

    const decoded = await verifyChemSessionToken(cookieToken);
    if (!decoded) {
      const cleanRes = NextResponse.next();
      cleanRes.cookies.delete(SESSION_COOKIE_NAME);
      return cleanRes;
    }

    const dbValidation = await verifySessionAgainstDatabase(req, cookieToken);
    if (dbValidation && dbValidation.data?.valid) {
      return NextResponse.redirect(new URL(getPortalHomeByRole(decoded.role), req.url));
    }

    // Nếu cookie cũ đã bị thu hồi hoặc hết hiệu lực DB -> Xóa cookie cũ để tránh vòng lặp redirect
    const cleanRes = NextResponse.next();
    cleanRes.cookies.delete(SESSION_COOKIE_NAME);
    return cleanRes;
  }

  // ==========================================================================
  // 3. BẢO VỆ NGHIÊM NGẶT 3 PHÂN LUỒNG GIAO DIỆN:
  //    - /student/*      (Role: STUDENT)
  //    - /teacher/*      (Role: TEACHER)
  //    - /admin-portal/* (Role: ADMIN)
  // ==========================================================================
  const requiredPortalRole = getRequiredRoleForPath(pathname);
  if (requiredPortalRole) {
    if (!cookieToken) {
      const loginUrl = new URL("/auth/login", req.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      if (requiredPortalRole === "ADMIN") {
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

    // Đối chiếu `token.sessionId === user.activeSessionId` trước khi cho phép truy cập trang phân luồng
    const dbValidation = await verifySessionAgainstDatabase(req, cookieToken);
    if (dbValidation && !dbValidation.data?.valid) {
      const loginUrl = new URL("/auth/login", req.url);
      loginUrl.searchParams.set("revoked", "1");
      if (dbValidation.data?.error) {
        loginUrl.searchParams.set("message", dbValidation.data.error);
      }
      const redirectRes = NextResponse.redirect(loginUrl);
      redirectRes.cookies.delete(SESSION_COOKIE_NAME);
      return redirectRes;
    }

    // Kiểm tra đúng phân luồng (Chặn tuyệt đối đi chéo sang cổng của Role khác)
    if (decoded.role !== requiredPortalRole) {
      const correctHome = new URL(getPortalHomeByRole(decoded.role), req.url);
      correctHome.searchParams.set("forbiddenPortal", requiredPortalRole);
      return NextResponse.redirect(correctHome);
    }

    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/student/:path*",
    "/teacher/:path*",
    "/admin-portal/:path*",
    "/auth/login",
    "/auth/register",
    "/api/:path*",
  ],
};
