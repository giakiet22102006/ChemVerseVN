# ChemVerse VN — Project Lead Status (Single Source of Truth)

> **Cập nhật lần cuối:** 2026-12-17 | **Baseline Git:** `main` @ `bc40f41` (`origin/main` đồng bộ, working tree sạch)
> **Mục tiêu chiến lược đã chốt:** **Chuẩn bị pilot / triển khai cho lớp học & trường THPT thật** (ưu tiên độ ổn định phòng máy, bảo mật tài khoản, quyền riêng tư học sinh và anti-cheat phòng thi).
> **Ưu tiên hiện tại:** **Milestone 1 (Pha 1)** — Vá dứt điểm toàn bộ lỗi **P0/P1** + cấu hình đủ hạ tầng Production + đồng bộ Docs & Email templates + dọn `27` nhánh local / `19` prunable worktrees.

---

## 1. Snapshot Kiến Trúc & Kiểm Chứng Baseline (`bc40f41`)

- **Quy mô mã nguồn:** `349` file trong `src/` (`348` file `.ts/.tsx/.css` = `74,893` dòng + `1` file `src/data/molecules-thpt-2025.json` gồm `58` phân tử).
- **Surface:** `41` App Router pages (14 Public, 13 Student protected, 7 Teacher, 6 Admin + 1 Public 3D), **`53` API Route Handlers**, `16` Prisma models (`6` enums, `2` SQL migrations).
- **Stack thực tế (lockfile):** Next.js `15.5.28` (`output: "standalone"`), React `19.3.1`, TypeScript `5.9.3` (`strict`), Tailwind `4.3.3` (*Vibrant Lab Studio* light-first), Framer Motion `12.43.0`, Three.js `0.186.1`, KaTeX `0.16.47`, Prisma `6.6.0` + PostgreSQL 16, `@google/genai` `2.31.0`.
- **Trạng thái kiểm chứng cục bộ (2026-12-17):**
  - `npx tsc --noEmit`: **PASS**
  - `npm run lint`: **PASS** (`0` errors, `23` warnings: 21 `complexity > 20`, 2 `max-depth > 4`)
  - `npm test`: **PASS** (`120/120` tests, `32` suites, `13` files)
  - `npx next build`: **PASS** (`34s`, Shared JS `103 kB`, Middleware `43.8 kB`; trang nặng nhất `/teacher/dashboard` `234 kB`, `/student/exam/[id]` `224 kB`, `/student/virtual-lab` `222 kB`)

---

## 2. Hiện Trạng Hạ Tầng Production (Đã Kiểm Chứng Qua Vercel MCP)

- **Dự án Vercel:** `chem-verse-vn` (`prj_ciHKqA3qkwFt2VR3SQAwrpHnWvCG`), Team `Kiet` (`kiet-8033`), Domain `https://chem-verse-vn.vercel.app`, Region `sin1` (Singapore), Runtime `LAMBDAS`, Node `24.x` *(lưu ý: CI đang chạy Node `22` — cần đồng bộ)*.
- **Deploy Production mới nhất:** `dpl_7m89m3yPMfsC33jm8yEDoFPTtd1y` (`READY`, `main` @ `bc40f41`).
- **Database:** **Neon PostgreSQL** (`DATABASE_URL` lưu dạng secret trên Vercel; `.env` local trỏ `neon.tech`).
- **Biến môi trường ĐÃ CÓ trên Vercel Production (6 biến):**
  - [x] `DATABASE_URL` (Production, secret)
  - [x] `JWT_SECRET` (Production, secret)
  - [x] `GEMINI_API_KEY` (Production, secret)
  - [x] `SMTP_USER` (Production, config) + `SMTP_PASS` (Production, secret) *(code tự fallback `smtp.gmail.com:587` & `MAIL_FROM = SMTP_USER`)*
  - [x] `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (Production / Preview / Development)
- **Biến môi trường / Tích hợp ĐANG THIẾU trên Vercel Production (ảnh hưởng trực tiếp pilot THPT):**
  - [ ] **`UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`:** Integration Upstash (`icfg_SMIRq0IWqrVBU8uL3q2Gz0fv`) đã cài ở cấp Team **nhưng `projects: []` (chưa gắn vào `chem-verse-vn`)**. Hệ quả: Rate limit, Distributed Session Revocation và ChemBattle PvP đang chạy **in-memory per Lambda** → không đồng bộ giữa các serverless instances!
  - [ ] **`BLOB_READ_WRITE_TOKEN` (Vercel Blob):** Chưa gắn → ảnh webcam Proctoring đang rơi về **inline base64 lưu thẳng vào cột PostgreSQL trên Neon** (gây phình storage & egress DB khi cả lớp thi). *Chỉ bật sau khi vá P0-2 (lifecycle xóa ảnh + private/ownership check).*
  - [ ] **`TEACHER_INVITE_CODE`:** Chưa gắn → `src/lib/auth.ts` fail-closed nên **giáo viên trường pilot hiện không thể tự đăng ký `TEACHER`** (chỉ Admin tạo/chuyển role thủ công).
  - [ ] **`SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN`:** Chưa gắn → Production chưa có error alerting khi pilot gặp sự cố.
  - [ ] **`APP_URL` / `NEXT_PUBLIC_APP_URL`:** Chưa gắn *(hiện `getCanonicalAppUrl()` fallback an toàn về `https://chem-verse-vn.vercel.app`; bắt buộc set nếu gắn custom domain trường)*.
  - [ ] **Vercel Web Analytics:** Chưa bật (`enabledAt: null`).

---

## 3. Lộ Trình & Backlog Chi Tiết

### 🎯 Milestone 1 (Pha 1 — Ưu tiên hiện tại): Hardening Cho Pilot Trường THPT + Đồng Bộ Docs & Git

#### Nhóm P0 — Bắt buộc vá trước khi cho 1 lớp học thật vào thi
- [ ] **P0-1: NAT Rate Limit cho phòng máy trường học (40+ HS chung 1 IP)**
  - *Vấn đề:* `src/middleware.ts:153-169` giới hạn `180 req/min/IP` (`general`) và `20 req/min/IP` (`POST /api/auth/login`), trong khi `ExamProctorGuard.tsx:236-256` gửi heartbeat mỗi 6s (~12 req/min/HS) → 40 HS chung NAT trường bị chặn HTTP 429 sau ~20s và nửa lớp không đăng nhập được.
  - *Hướng xử lý:* Tách bucket theo `(userId/sessionId)` đã xác thực cho API học sinh/proctoring, điều chỉnh ngưỡng login + IP/email composite key, giảm tần suất heartbeat proctoring hợp lý, đồng bộ Redis Upstash.
- [ ] **P0-2: Vòng đời & Quyền riêng tư ảnh webcam Proctoring (Blob + Neon)**
  - *Vấn đề:* `src/lib/proctor-storage.ts:109-123` upload với `x-add-random-suffix: 1` (public URL) mỗi 6s nhưng không bao giờ xóa blob cũ (kể cả khi `DELETE /api/classrooms/[id]/proctoring` ở `route.ts:654`) → ~21,200 ảnh public bị bỏ rơi/ca thi 40 HS; `L158-168` chấp nhận mọi `*.blob.vercel-storage.com` từ client không verify ownership. Khi chưa có Blob token thì dội inline base64 vào Neon DB.
  - *Hướng xử lý:* Gắn lifecycle xóa blob cũ khi thay thế/kết thúc phiên/xóa phiên (hoặc dùng fixed key overwrite + xóa khi kết thúc thi), chặn client tự bơm URL blob lạ, tối ưu tần suất/kích thước snapshot & dọn sạch sau thi.
- [ ] **P0-3: Vá 2 lỗ hổng Auth nghiêm trọng (Admin Lock Bypass & OAuth Pre-Account Takeover)**
  - *Vấn đề 1:* `src/app/api/auth/emergency-lock/route.ts:212-220` ghi cứng `lockedByAdmin: false` mà không check xem tài khoản có đang bị Admin khóa hay không → user bị Admin khóa tự xóa cờ qua link 24h rồi mở khóa bằng `reset-password`.
  - *Vấn đề 2:* `src/app/api/auth/google/route.ts:376-383` + `src/lib/auth-session-rotation.ts:100-107` bật `isEmailVerified: true` khi đăng nhập Google nhưng không hủy `passwordHash` của tài khoản chưa xác thực trước đó → OAuth Pre-Account Takeover.
- [ ] **P0-4: Sửa Docker Quick Start (3 lỗi chồng nhau)**
  - *Vấn đề:* (1) `docker-compose.yml:32-34` đặt `NODE_ENV=production` + `JWT_SECRET` placeholder làm `auth-shared.ts` crash; (2) `Dockerfile:33-38` bản `runner` thiếu `prisma` CLI/`tsx`; (3) `prisma/seed.ts:11-18` tự abort khi `NODE_ENV=production`.
- [ ] **P0-5: ChemBattle PvP Server Authority & Atomic Redis Update**
  - *Vấn đề:* `src/app/api/student/chembattle/room/route.ts:282-331` tin trực tiếp `damageDealt`/`score` từ client, `action: "timeout"` không kiểm tra thời gian trận phía server, `GET` không kiểm tra membership, `GET→SET` Redis không có CAS/Lua lock.

#### Nhóm P1 — Anti-cheat Phòng Thi, Serverless Vercel & Bảo Toàn Dữ Liệu
- [ ] **P1-1: Anti-cheat kỳ thi phía Server & Schema tách lượt thi theo bài giao**
  - Lưu thời điểm bắt đầu lượt thi trên server (chống F5 reset 50 phút ở `useExamSession.ts:183` và tin `timeSpentSeconds` ở `submit/route.ts:37-39`); namespace `useExamDraftStorage.ts` theo `userId`.
  - Bổ sung `assignmentId` / `classroomId` (nullable) vào `ExamSubmission` (`prisma/schema.prisma:249-275`) để tính `maxAttempts` theo từng bài giao thay vì toàn cục `{ examId, userId }`.
  - Không trộn vi phạm từ `LiveProctorSession` lượt cũ và không ghi đè mất `DISQUALIFIED` khi nộp bài (`submit/route.ts:173-238`).
  - Thực thi đúng cam kết `SECURITY.md:25`: chặn `POST /api/student/ai-tutor` phía server khi học sinh đang có `LiveProctorSession` `ACTIVE`.
  - Giới hạn kích thước byte cho `answersJson`, `proctoringLogJson`, `pageContextJson` trước khi ghi PostgreSQL.
- [ ] **P1-2: Ổn định Serverless Vercel (`SSE` + `after()` + Cookie Deadlock)**
  - Xử lý SSE `src/app/api/auth/session/stream/route.ts:10-15` phù hợp Vercel Serverless (đặt `maxDuration`/graceful close + jitter reconnect hoặc nâng cấp chiến lược heartbeat/Redis thay vì giữ stream vô hạn gây reconnect storm vào Neon).
  - Bọc các tác vụ nền fire-and-forget (`session-events.ts:124`, `captureServerException`, `proctoring/route.ts:291`) bằng Next.js `after()` để tránh Lambda freeze làm rơi sự kiện.
  - Sửa kẹt cookie JWT cũ ở `middleware.ts:422-439` + `SessionGuardProvider.tsx:168-180` (clear cookie khi gặp `USER_NOT_FOUND`/`EMAIL_NOT_VERIFIED`).
- [ ] **P1-3: API Rate Limit, Validation, Enumeration & Dọn Bảng Log**
  - Gắn `checkAiRateLimit()` cho `POST /api/ai/generate-exam` và `POST /api/teacher/upload-exam` (`action=parse`); thêm retry đụng `@unique examCode`; xem xét mặc định `isPublished: false` (draft) cho đề AI/upload mới tạo.
  - Validate `grade` (`10|11|12`) & `textbookSeries` trong `PUT /api/admin/users/[id]`; validate `startTime`/`dueDate` hợp lệ và `startTime <= dueDate` trong `POST /api/classrooms/[id]/assignments`.
  - Khép Account Enumeration side-channel (`register`, `forgot-password`, `resend-otp`).
  - Có chính sách không lưu rác hoặc TTL/cleanup định kỳ cho `SimulatedEmail` (không ghi email production khi SMTP thật đang bật), `VerificationToken`, `SessionLog`, `LiveProctorSession`.
- [ ] **P1-4: Kết nối & Cấu hình Hạ tầng Production cho Pilot**
  - Link Upstash Redis vào project `chem-verse-vn` (hoặc cấp `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`).
  - Cấp `TEACHER_INVITE_CODE` (hoặc chốt quy trình cấp tài khoản giáo viên cho trường pilot).
  - Cấp `BLOB_READ_WRITE_TOKEN` *sau khi xong P0-2*; cân nhắc bật `SENTRY_DSN` & Vercel Web Analytics; đồng bộ Node version giữa CI (`22`) và Vercel (`24.x`).

#### Nhóm P2 (Gộp trong Pha 1 — Đồng bộ Docs, Hygiene & Dọn Git)
- [ ] **P2-1: Đồng bộ toàn bộ Tài liệu & Env Spec**
  - Cập nhật số liệu thật (`53` APIs, `120+` tests, `@google/genai` version, Rate Limit thực thi khớp `openapi.json`/`llms.txt`/`middleware-docs.ts` và bỏ header cứng `120/119` ở `/api/v1/*`).
  - Gỡ phần `SurfaceScope.tsx`/`LEGACY_DARK_PREFIXES` lỗi thời khỏi `docs/DESIGN.md`; thống nhất `migrate deploy` giữa `README.md` và `REVIEWER_GUIDE.md`; bổ sung đầy đủ biến env vào `.env.example` & `docs/SPECIFICATIONS.md`; sửa JSON-LD `sameAs` ở `layout.tsx:92` sang `giakietdev`.
- [ ] **P2-2: Đồng bộ Email Templates & Hygiene nhỏ**
  - Chuyển toàn bộ email templates (`src/lib/mailer-templates.ts`, `src/app/api/contact/route.ts`) từ dark-neon sang *Vibrant Lab Studio*; ẩn thông báo *"Hộp thư Gmail giả lập"* trên Production ở `SessionGuardProvider.tsx:448`; dùng `getAllowedEmailDomainsLabel()` thay vì hardcode `@gmail.com`; xóa dead module `src/lib/teacher-analytics/demo-seeder.ts`; thêm visibility check + `AbortController` cho polling 6s ở `admin-portal/dashboard/page.tsx:365`; xử lý `scripts/create-admin.ts` không in plaintext password.
- [ ] **P2-3: Dọn rác Git an toàn**
  - Rà soát & dọn `19` prunable git worktrees (`git worktree prune`) và `27` nhánh local cũ ngoài `main` (chỉ xóa sau khi kiểm tra không còn commit chưa merge).

---

### 🔮 Milestone 2 (Pha 2 — Sau Khi Xong Pha 1): Nội Dung Học Liệu, Tính Năng & Kiểm Thử E2E
- [ ] Viết bổ sung học liệu cho `9/13` chuyên đề đang trống (0 bài giảng) và mở rộng ngân hàng đề mẫu chuẩn THPT 2025.
- [ ] Đồng bộ tiến độ hoàn thành bài học (`learn/[slug]`) và Gamification (XP, Daily Quests, Rank) từ `localStorage` lên PostgreSQL (`userId`-scoped).
- [ ] Xây **Admin Curriculum CMS** (CRUD Topic/Lesson đầy đủ trong `/admin-portal`) và **Admin Contact Inbox** (đọc/xử lý `CONTACT_INQUIRY`).
- [ ] Hoàn thiện MCP tool `balance_redox_reaction` (nối thẳng engine `src/lib/chem-redox`) & sửa CLI `bin/chemverse.js` (đủ 118 nguyên tố, sửa lỗi logic bảng tính tan, xem xét publish npm hoặc chỉnh lại docs).
- [ ] Thiết lập bộ **E2E tests (Playwright)** cho luồng thi/proctoring/auth và chạy CI tích hợp PostgreSQL thật.

---

## 4. Nhật Ký Quyết Định (Decision Log)

| Ngày | Quyết định | Lý do |
| :---: | :--- | :--- |
| 2026-12-17 | Thiết lập Khung chat Sếp (`👑 [LEAD]`) và chốt `docs/LEAD_PLAYBOOK.md` + `docs/LEAD_STATUS.md` làm Single Source of Truth. | Giữ kỷ luật kiến trúc, phân luồng Sếp/Lính rõ ràng, không trôi quyết định sau `/compact`. |
| 2026-12-17 | Chốt mục tiêu sản phẩm: **Chuẩn bị pilot / triển khai cho lớp học & trường THPT thật**. | Ảnh hưởng trực tiếp đến mức độ ưu tiên: NAT phòng máy, bảo mật Auth, quyền riêng tư webcam, anti-cheat server-side và hạ tầng Redis/Blob trở thành P0. |
| 2026-12-17 | Chốt lộ trình **Pha 1 trước** (Vá P0/P1 + nối hạ tầng Production + đồng bộ Docs + dọn Git) rồi mới sang **Pha 2** (Nội dung 9/13 chuyên đề, DB progress/XP, CMS, MCP/CLI, Playwright). | Đảm bảo nền móng chịu tải & an toàn cho lớp học thật trước khi mở rộng tính năng và học liệu. |
