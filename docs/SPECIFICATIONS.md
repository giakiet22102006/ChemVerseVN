# Đặc Tả Kỹ Thuật Hệ Thống (System Specifications) — ChemVerse VN

Tài liệu này mô tả đặc tả kỹ thuật đầy đủ của nền tảng học tập, thí nghiệm ảo 3D và luyện thi Hóa học THPT **ChemVerse VN** (chuẩn Chương trình GDPT 2018 & Đề thi Tốt nghiệp THPT từ năm 2025), bao gồm Tech Stack, Mô hình Dữ liệu PostgreSQL/Prisma, Ma trận 54 API Route Handlers, Pipeline Bảo mật, Giao thức AI Agent (MCP/OpenAPI/CLI) và Cấu hình Biến Môi Trường.

---

## 1. Tech Stack & Phiên Bản

| Tầng | Công nghệ | Phiên bản (`package.json`) | Vai trò chính |
| --- | --- | --- | --- |
| **Framework** | Next.js (App Router) | `^15.5.28` | Full-stack RSC, Route Handlers, Edge Middleware, Standalone Docker Build |
| **UI Library** | React / React DOM | `^19.0.0` | Server & Client Components |
| **Ngôn ngữ** | TypeScript (`strict: true`) | `^5.8.2` | An toàn kiểu end-to-end |
| **Styling & Motion** | Tailwind CSS v4 + Framer Motion + `lucide-react` | `^4.1.0` / `^12.6.2` | Design System "Vibrant Lab Studio", nút tactile, chuyển cảnh mượt |
| **3D & Công thức Hóa** | Three.js + KaTeX (`mhchem`) | `^0.186.1` / `^0.16.21` | Mô hình phân tử 3D WebGL, hiển thị phương trình hóa học `\ce{...}` |
| **ORM & Database** | Prisma ORM + PostgreSQL | `6.6.0` / PG `16` | 16 Models, 6 Enums, Versioned Migrations (`migrate deploy`) |
| **Auth & Crypto** | `jose` (HS256) + WebCrypto `crypto.subtle` + `bcryptjs` + `nodemailer` | `^6.0.10` / `^3.0.2` | Single-Device Session Lock, OTP SHA-256 `timingSafeEqual`, Emergency Lock |
| **AI & Document Parser** | `@google/genai` + `mammoth` + `pdf-parse` | `2.31.0` / `^1.13.0` / `^2.4.5` | Gia sư Socratic, Sinh đề THPT 2025, Trích xuất đề từ `.docx` / `.pdf` |
| **Infra & Observability** | Upstash Redis REST + Vercel Blob REST + Sentry Envelope | Zero-SDK Native `fetch` | Distributed Rate Limit, Cross-Lambda SSE Revocation, Proctoring Storage, Logging |
| **Quality & Testing** | ESLint 9 + `tsx --test` (`node:test`) | `^9.39.5` / `^4.19.3` | 11 file test, 25 suites, 102 test cases tự động trên GitHub Actions CI |
| **Container & Hosting** | Docker Multi-stage (`node:22-alpine`) + Docker Compose + Vercel | — | Non-root user `nextjs`, `HEALTHCHECK /api/health`, Auto-Deploy từ `main` |

---

## 2. Đặc Tả Cơ Sở Dữ Liệu (PostgreSQL + Prisma)

File nguồn: [`prisma/schema.prisma`](../prisma/schema.prisma). Schema gồm **6 Enums** (`Role`, `TextbookSeries`, `VerificationTokenType`, `SessionStatus`, `QuestionType`, `ClassroomMemberStatus`) và **16 Models**:

| Phân hệ | Model | Chức năng & Điểm nhấn thiết kế |
| --- | --- | --- |
| **Identity & Security** | `User` | Tài khoản `STUDENT` / `TEACHER` / `ADMIN`, khối lớp (10–12), bộ sách (`KNTT`/`CTST`/`CD`), `activeSessionId` + `activeDeviceFingerprint` cho Single-Device Lock, cờ `isLocked`. |
| | `VerificationToken` | Lưu `otpCodeHash` (SHA-256) cho xác thực đăng ký (`REGISTER_VERIFY`) và đặt lại mật khẩu (`PASSWORD_RESET`), `expiresAt` (5 phút), giới hạn `attempts <= 5`. |
| | `SessionLog` | Nhật ký phiên đăng nhập (`deviceName`, `browser`, `os`, `ipAddress`, `status`, `revokedByDevice`, `alertSent`) phục vụ đối soát và Admin Security Logs. |
| | `SimulatedEmail` | Hộp thư giả lập In-App (chỉ bật khi `ALLOW_SIMULATED_EMAIL="true"` ở dev/demo) để kiểm thử OTP và email cảnh báo thiết bị lạ không cần SMTP. |
| **Curriculum (GDPT 2018)** | `Topic` | Chuyên đề hiển thị dưới dạng thẻ nguyên tố (`elementSymbol`, `atomicNumber`, `atomicMass`), ánh xạ danh pháp cũ → IUPAC (`iupacTermsJson`). |
| | `Lesson` | Bài giảng Markdown tích hợp KaTeX `\ce{...}`, phương trình trọng tâm (`keyEquationsJson`), bảng thuật ngữ IUPAC và mẹo giải nhanh bằng định luật bảo toàn. |
| **THPT 2025 Exam Engine** | `Exam` | Đề thi chuẩn 50 phút (`totalScore = 10.0`), hỗ trợ đề giáo viên tạo hoặc AI sinh (`isAiGenerated`), xuất bản linh hoạt. |
| | `Question` | Hỗ trợ đủ 3 định dạng đề 2025: `MULTIPLE_CHOICE` (Phần I), `TRUE_FALSE_GROUP` (Phần II — 4 mệnh đề `a/b/c/d` kèm `trapExplanation`), `SHORT_ANSWER` (Phần III — `shortAnswerValue` + `shortAnswerTolerance`). |
| | `ExamSubmission` | Lưu điểm tách 3 phần (`part1Score`, `part2Score`, `part3Score`), `misconceptionAnalysis`, `proctoringLogJson`, `violationsCount`, `integrityScore` (0–100). |
| **Classroom & Proctoring** | `Classroom` | Lớp học trực tuyến với `classCode` 6 ký tự duy nhất viết hoa, gắn giáo viên chủ nhiệm (`teacherId`). |
| | `ClassroomMember` | Quan hệ học sinh – lớp (`@@unique([classroomId, studentId])`) với trạng thái duyệt `PENDING` / `APPROVED`, hỗ trợ nhập hàng loạt từ CSV. |
| | `ClassroomAssignment` | Giao đề thi theo khung giờ (`startTime`, `dueDate`), cấu hình `maxAttempts`, `allowLateSubmission`, `showAnswerAfterSubmit`, `gradingMethod` (`HIGHEST`/`LATEST`). |
| | `ClassroomAnnouncement` | Bảng tin thông báo lớp học kèm liên kết tài liệu đính kèm. |
| | `LiveProctorSession` | Phiên giám sát phòng thi trực tiếp: tiến độ câu hiện tại, đếm ngược, `violationsCount`, `integrityScore`, trạng thái camera, `latestSnapshot` (Vercel Blob URL), lệnh giáo viên (`WARNING` / `FORCE_SUBMIT`). |
| **Socratic AI (Tier 3–4)** | `AiConversation` | Phiên hội thoại đa lượt tách biệt `roleScope` (`STUDENT` vs `TEACHER`/`ADMIN`), lưu `persona` nhà khoa học và ngữ cảnh (`contextType`, `contextId`). |
| | `AiMessage` | Nội dung hội thoại kèm `pageContextJson`, chip hành động điều hướng (`actionsJson`) và vết công cụ đã gọi (`toolsUsedJson`) để audit. |

---

## 3. Ma Trận 54 API Route Handlers

Toàn bộ API nội bộ được bảo vệ 2 tầng (Edge Middleware + DB Session Guard); nhóm API công khai v1 & MCP được mô tả đầy đủ trong [`public/openapi.json`](../public/openapi.json).

| Phân hệ API | Số route | Các nhóm endpoint chính | Xác thực & Bảo vệ |
| --- | :---: | --- | --- |
| **Auth & Session Security** | 12 | `/api/auth/{register,login,google,logout,verify-email,resend-otp,forgot-password,reset-password,emergency-lock}`, `/api/auth/session/{validate,heartbeat,stream}` | Strict rate limit (`20 req/phút` cho POST), OTP SHA-256 `timingSafeEqual`, Single-Device Lock + SSE + Redis revocation |
| **Classroom & Live Proctoring** | 10 | `/api/classrooms`, `/api/classrooms/join`, `/api/classrooms/[id]/{route,announcements,assignments,gradebook,members,members/import,proctoring,proctoring/snapshot}` | `requireAuthenticatedApi`, kiểm tra tư cách giáo viên/học sinh thuộc lớp (chống IDOR), Vercel Blob snapshot offload & proxy |
| **Admin Portal** | 8 | `/api/admin/{dashboard,topics,security-logs}`, `/api/admin/exams[/{id}]`, `/api/admin/users[/{id},/{id}/actions]` | Chỉ cho phép `role === "ADMIN"` cả ở Edge Middleware lẫn DB Session Guard |
| **Student Learning, Exam & AI** | 8 | `/api/student/{profile,ai-tutor,chembattle/room}`, `/api/student/lessons[/{slug}]`, `/api/student/exams[/{id},/{id}/submit]` | `STUDENT`/`TEACHER`/`ADMIN`; lọc sạch đáp án khi tải đề; chấm điểm server-side; AI anti-cheat context verification |
| **Teacher Studio & Parser** | 7 | `/api/teacher/{overview,profile,analytics,my-exams,upload-exam,ai-assistant}`, `/api/teacher/exams/[id]` | Chỉ `TEACHER`/`ADMIN`; kiểm tra quyền sở hữu đề thi; parse `.docx`/`.pdf` thành đề 2025 |
| **Public REST v1 & MCP** | 4 | `GET /api/v1/elements`, `GET /api/v1/solubility`, `GET /api/v1/exam-structure`, `POST /api/v1/mcp` | Công khai cho Developer & AI Agents; RFC `RateLimit-*` (`180 req/phút`); RFC 9457 `application/problem+json` |
| **AI Exam Gen & System** | 5 | `/api/ai/generate-exam`, `/api/health`, `/api/contact`, `/api/mcp` (alias), `/api/simulated-emails` | `/api/ai/generate-exam` yêu cầu `TEACHER`/`ADMIN`; `/api/simulated-emails` khóa theo cờ `ALLOW_SIMULATED_EMAIL` |

---

## 4. Đặc Tả AI Agent Readiness (MCP, REST v1 & CLI)

- **Discovery & Instructions:** [`/llms.txt`](../public/llms.txt), [`/llms-full.txt`](../public/llms-full.txt), [`/openapi.json`](../public/openapi.json), `/.well-known/mcp`, và **Markdown Content Negotiation** (`Accept: text/markdown` trên `/`, `/about`, `/contact`, `/privacy`, `/docs`, `/developer`, kể cả trang 404).
- **MCP Server (JSON-RPC 2.0 Streamable HTTP):** `https://chem-verse-vn.vercel.app/.well-known/mcp`
  - **4 Tools:** `search_chemical_element`, `check_solubility`, `get_exam_structure_2025`, `balance_redox_reaction`.
  - **4 Resources:** `chemverse://elements/periodic-table`, `chemverse://data/solubility-rules`, `chemverse://curriculum/exam-matrix-2025`, `chemverse://guides/when-to-use`.
- **Official CLI (`bin/chemverse.js`):**
  ```bash
  npx chemverse-vn element Fe
  npx chemverse-vn solubility Ba2+ SO42-
  npx chemverse-vn exam-2025
  npx chemverse-vn mcp
  ```

---

## 5. Biến Môi Trường (`.env.example`)

| Biến | Bắt buộc Production | Mục đích |
| --- | :---: | --- |
| `DATABASE_URL` | Có | Chuỗi kết nối PostgreSQL 16 (Neon / Supabase / Docker) |
| `JWT_SECRET` | Có | Khóa bí mật ký & xác thực HS256 JWT (tối thiểu 32 ký tự; fail-fast nếu thiếu ở production) |
| `APP_URL` / `NEXT_PUBLIC_APP_URL` | Tùy chọn | URL gốc của ứng dụng (tạo liên kết khóa khẩn cấp trong email & metadata công khai) |
| `TEACHER_INVITE_CODE` | Tùy chọn | Mã mời bắt buộc khi tự đăng ký tài khoản `TEACHER` (để trống nếu tắt tự đăng ký giáo viên) |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Tùy chọn | Client ID của Google Identity Services để kích hoạt nút Đăng nhập bằng Google |
| `ALLOWED_EMAIL_DOMAINS` | Tùy chọn | Giới hạn tên miền đăng ký (mặc định `gmail.com`, hỗ trợ đa tên miền như `gmail.com,*.edu.vn`) |
| `ALLOW_SIMULATED_EMAIL` | Tùy chọn | Bật hộp thư giả lập in-app khi test local (`false` trên production) |
| `ALLOW_CLOUD_DB_RESEED` | Tùy chọn | Cờ an toàn chặn chạy lại `prisma/seed.ts` lên CSDL Cloud ngoài ý muốn (mặc định `false`) |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `MAIL_FROM` | Tùy chọn | Gửi email OTP & cảnh báo đăng nhập thiết bị lạ qua SMTP thực |
| `GEMINI_API_KEY` / `GEMINI_MODEL` | Tùy chọn | Kích hoạt Gia sư AI Socratic, sinh đề 2025 và tùy chọn model Gemini (mặc định `gemini-2.5-flash`) |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Tùy chọn | Distributed Rate Limit & Cross-Lambda SSE Session Revocation (tự fallback RAM nếu trống) |
| `BLOB_READ_WRITE_TOKEN` | Tùy chọn | Lưu ảnh giám sát phòng thi trên Vercel Blob (tự fallback `80 KB` inline nếu trống) |
| `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN` | Tùy chọn | Gửi báo lỗi production qua Sentry HTTP Envelope không cần SDK ngoài |
