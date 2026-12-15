# Chính Sách Bảo Mật (Security Policy) — ChemVerse VN

## Phiên bản được hỗ trợ

| Phiên bản | Hỗ trợ bảo mật |
| --- | --- |
| `main` (mới nhất) | Được hỗ trợ |
| Các nhánh / commit cũ hơn | Không được hỗ trợ |

---

## Kiến trúc phòng thủ nhiều tầng (Defense-in-Depth)

ChemVerse VN phục vụ cả **học sinh**, **giáo viên** và **quản trị viên nhà trường** với yêu cầu nghiêm ngặt về chống gian lận thi cử, bảo vệ đáp án và quyền riêng tư tài khoản. Hệ thống áp dụng các lớp bảo vệ sau:

1. **Xác thực & Phiên đơn thiết bị (Single-Device Session Lock):**
   - Mật khẩu băm một chiều bằng `bcryptjs`, mã OTP 6 số sinh bằng `crypto.randomInt(100000, 1000000)`, lưu hash SHA-256 và đối chiếu bằng `crypto.timingSafeEqual` (hết hạn 5 phút, tối đa 5 lần thử sai).
   - Phiên đăng nhập ký JWT `HS256` (`jose` ở Node.js, WebCrypto `crypto.subtle` thuần ở Edge Middleware) lưu trong cookie `chemverse_session` (`HttpOnly`, `SameSite=Lax`, `Secure` trên HTTPS).
   - Mỗi lần đăng nhập hợp lệ cập nhật `User.activeSessionId` và ghi `SessionLog`; các phiên cũ bị đá tức thì qua SSE (`/api/auth/session/stream`), heartbeat và Upstash Redis cross-Lambda revocation (`src/lib/redis.ts`), kèm email cảnh báo thiết bị lạ và liên kết khóa tài khoản khẩn cấp (`/auth/emergency-lock` ký mục đích riêng `purpose: "EMERGENCY_LOCK"`).
2. **Phân quyền 3 cổng & Chống IDOR:**
   - Edge Middleware (`src/middleware.ts`) tách luồng chặt giữa `/student/**`, `/teacher/**`, `/admin-portal/**` và các nhánh `/api/{student,teacher,admin}/**` (ngoại lệ công khai duy nhất cho khách trải nghiệm là `/student/molecular-3d`).
   - Toàn bộ Route Handlers xác thực lại phiên sống trực tiếp với DB qua `requireAuthenticatedApi` (`src/lib/session-guard.ts`), kiểm tra quyền sở hữu lớp học / bài nộp / hội thoại AI (chống IDOR) và chặn học sinh truy vấn dữ liệu học sinh khác hoặc đề chưa được giao.
3. **Bảo vệ Phòng thi & Chống lộ đáp án:**
   - API lấy đề thi trả về câu hỏi đã lọc sạch trường đáp án (`correctOption`, `isTrue`, `shortAnswerValue`); điểm chỉ được tính server-side tại `src/lib/exam-grading.ts`.
   - Gia sư AI Socratic (`/api/student/ai-tutor`) xác minh ngữ cảnh trang ở phía server, từ chối giải hộ đáp án khi học sinh đang trong phiên làm bài thi và kiểm soát chặt danh sách tool được phép gọi theo `roleScope` (`STUDENT` vs `TEACHER`).
   - Ảnh chụp giám sát phòng thi (`src/lib/proctor-storage.ts`) giới hạn cứng `200 KB` trước khi cấp phát Buffer, xác thực MIME ảnh (`webp`/`jpeg`/`png`) và đẩy ra Vercel Blob Object Storage thay vì phình cơ sở dữ liệu.
4. **Per-Request Nonce CSP, HTTP Security Headers & Rate Limiting:**
   - Mỗi request HTML được cấp một `nonce` 128-bit từ `crypto.getRandomValues` cho `Content-Security-Policy` (`script-src 'self' 'nonce-...' 'strict-dynamic'`), kết hợp `HSTS`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy` và `Permissions-Policy: camera=(self), microphone=(), geolocation=()`.
   - Rate limit phân tán theo IP trên Upstash Redis REST pipeline (`20 req/phút` cho các endpoint `POST` xác thực nhạy cảm, `180 req/phút` chung) với cơ chế fail-open bounded in-memory (`MAX_MEMORY_RATE_LIMIT_BUCKETS = 2000`) và header chuẩn RFC `RateLimit-*`.
5. **Observability & Che giấu bí mật (Secret Scrubbing):**
   - Bộ ghi log có cấu trúc và Sentry HTTP Envelope (`src/lib/observability.ts`, `src/instrumentation.ts`) tự động ẩn `password`, `secret`, `token`, `otp`, `cookie`, `authorization` và Bearer token trước khi xuất log hoặc gửi ra ngoài.

---

## Quy trình báo cáo lỗ hổng (Responsible Disclosure)

Nếu bạn phát hiện lỗ hổng bảo mật (ví dụ: lộ đáp án đề thi, vượt qua RBAC/IDOR, bypass Single-Device Lock, XSS/CSP bypass, lộ secret hoặc lỗi upload), **vui lòng không mở Issue công khai**.

Thay vào đó, hãy:

1. Mở báo cáo riêng tư qua tính năng **GitHub Security Advisories** (**Security -> Advisories -> Report a vulnerability**) trên repository `giakiet22102006/ChemVerseVN`, hoặc liên hệ trực tiếp maintainer (`@giakiet22102006`).
2. Mô tả tối thiểu gồm:
   - Đường dẫn / endpoint / cổng bị ảnh hưởng (`Student`, `Teacher`, `Admin`, `MCP/API`).
   - Các bước tái hiện chi tiết (PoC / request mẫu đã ẩn thông tin cá nhân).
   - Đánh giá mức độ ảnh hưởng và gợi ý khắc phục (nếu có).

### Cam kết phản hồi

- **Xác nhận tiếp nhận:** trong vòng **48 giờ**.
- **Đánh giá & lên kế hoạch vá:** trong vòng **5 ngày làm việc**.
- **Phát hành bản vá & ghi nhận đóng góp:** ngay sau khi kiểm thử hồi quy (`tsc`, `lint`, `test`, `build`) thông qua.
