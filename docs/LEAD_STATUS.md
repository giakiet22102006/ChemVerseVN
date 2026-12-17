# ChemVerse VN — Project Lead Status (Single Source of Truth)

> **Cập nhật lần cuối:** 2026-12-17 | **Baseline Git:** `main` @ `cbc4ecf` *(Milestone 1 hoàn tất 100% cả code, docs, Git cleanup và hạ tầng Production; chỉ còn duy nhất nhánh `main` và workspace chính)*
> **Mục tiêu chiến lược đã chốt:** **Chuẩn bị pilot / triển khai cho lớp học & trường THPT thật** (ưu tiên độ ổn định phòng máy, bảo mật tài khoản, quyền riêng tư học sinh và anti-cheat phòng thi).
> **Ưu tiên hiện tại:** **Milestone 1 (Pha 1) — ĐÃ HOÀN TẤT 100% & LIVE PRODUCTION** (`P0-1`..`P0-5`, `P1-1`..`P1-4`, `P2-1`..`P2-3`, Neon `3/3` migrations, Private Vercel Blob `sin1`, Upstash Redis `chemverse-redis` Free `ap-southeast-1`, `TEACHER_INVITE_CODE`, Vercel Web Analytics). Sẵn sàng chuyển sang **Milestone 2 (Pha 2)**.

---

## 1. Snapshot Kiến Trúc & Kiểm Chứng Sau Milestone 1 (`9b52360`)

- **Surface:** `41` App Router pages (14 Public, 13 Student protected, 7 Teacher, 6 Admin + 1 Public 3D), **`54` API Route Handlers** *(bổ sung proxy ảnh proctoring `/api/classrooms/[id]/proctoring/snapshot`)*, **`17` Prisma models** *(bổ sung `ExamAttempt`)*, `6` enums, **`3` SQL migrations** *(đã apply 3/3 lên Neon Production)*.
- **Stack thực tế:** Next.js `15.5.28` (`output: "standalone"`), React `19.3.1`, TypeScript `5.9.3` (`strict`), Tailwind `4.3.3` (*Vibrant Lab Studio* light-first — đồng bộ cả Email templates), Framer Motion `12.43.0`, Three.js `0.186.1`, KaTeX `0.16.47`, Prisma `6.6.0` + PostgreSQL 16 (Neon `ap-southeast-1`), `@google/genai` `2.31.0`.
- **Trạng thái kiểm chứng cục bộ (2026-12-17):**
  - `npx prisma validate` & `npx prisma generate`: **PASS**
  - `npx prisma migrate status` (Neon Production): **PASS** (`3 migrations found`, `Database schema is up to date!`)
  - `npx tsc --noEmit`: **PASS** (`0` errors)
  - `npm run lint`: **PASS** (`0` errors; chỉ còn warnings độ phức tạp từ trước)
  - `npm test`: **PASS** (`156/156` tests, `39` suites, `0` fail)
  - `npx next build`: **PASS** (Middleware `44 kB`)
  - `docker compose config --quiet`: **PASS**
  - Private Vercel Blob live smoke test (`PUT` → `GET` → `DELETE`): **PASS** (`200` / `200 image/png` / `ok: true`)

---

## 2. Hiện Trạng Hạ Tầng Production (Đã Kiểm Chứng Qua Vercel MCP & CLI)

- **Dự án Vercel:** `chem-verse-vn` (`prj_ciHKqA3qkwFt2VR3SQAwrpHnWvCG`), Team `Kiet` (`kiet-8033`), Domain `https://chem-verse-vn.vercel.app`, Region `sin1` (Singapore), Runtime `LAMBDAS`, Node `24.x` *(CI đã đồng bộ lên Node `24` trong `62cdf1a`)*.
- **Deploy Production đã kiểm chứng:** `dpl_AeBf5ephfbLR84ByU9ASiykXamQv` (`READY`, `https://chem-verse-vn.vercel.app`) — `/api/health` HTTP `200` (`database: connected`, `186ms`), distributed rate-limit counter giảm đơn điệu `179 → 178 → 177 → 176` qua 3 Vercel instance khác nhau (`ww4jt`, `th7z5`, `g82xq`), `0` runtime errors/warnings.
- **Database:** **Neon PostgreSQL** (`neondb`, `ap-southeast-1`) — đã baseline `20250101000000_init_baseline` và apply sạch `20261215000000_audit_indexes_and_lock_flag` + `20261217000000_exam_attempts_and_assignment_scope`.
- **Biến môi trường & Tích hợp ĐÃ CÓ trên Vercel Production:**
  - [x] `DATABASE_URL` (Production, secret)
  - [x] `JWT_SECRET` (Production, secret)
  - [x] `GEMINI_API_KEY` (Production, secret)
  - [x] `SMTP_USER` (Production, config) + `SMTP_PASS` (Production, secret)
  - [x] `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (Production / Preview / Development)
  - [x] **`BLOB_READ_WRITE_TOKEN` (Private Vercel Blob):** Đã tạo Private store `chemverse-proctor-private` (`store_UWyhpdCjWkQuVQfU`, `access: "private"`, `region: "sin1"`) sau khi `P0-2` lên Production, đã smoke test `PUT`/`GET`/`DELETE` thật qua `src/lib/proctor-storage.ts` (`9b52360`).
  - [x] **`TEACHER_INVITE_CODE`:** Đã cấp trên Production dạng Secret (`fail-closed` an toàn). *Sếp/user đổi lại thành mã mời giáo viên mong muốn trong Vercel Dashboard → Settings → Environment Variables trước khi phát cho trường pilot.*
  - [x] **Vercel Web Analytics:** Đã bật (`enabledAt: 1797479800873`).
  - [x] **`UPSTASH_REDIS_REST_URL` (`encrypted`) & `UPSTASH_REDIS_REST_TOKEN` (`sensitive`):** Tạo trực tiếp trên Upstash Console gói **Free** (`chemverse-redis`, `ap-southeast-1`, 0đ không cần Visa), gắn cho `Production` + `Preview`, đã redeploy (`dpl_AeBf5ephfbLR84ByU9ASiykXamQv`) và xác minh distributed rate-limit chạy đồng bộ qua 3 instance Vercel khác nhau với `0` lỗi/cảnh báo.
- **Biến môi trường TÙY CHỌN trên Vercel Production:**
  - [ ] **`SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN`:** Tùy chọn — bổ sung khi user tạo dự án Sentry.
  - [ ] **`APP_URL` / `NEXT_PUBLIC_APP_URL`:** Tùy chọn — hiện fallback an toàn về `https://chem-verse-vn.vercel.app`; chỉ bắt buộc khi gắn custom domain trường.

---

## 3. Lộ Trình & Backlog Chi Tiết

### 🎯 Milestone 1 (Pha 1): Hardening Cho Pilot Trường THPT + Đồng Bộ Docs & Git

#### Nhóm P0 — Bắt buộc vá trước khi cho 1 lớp học thật vào thi
- [x] **P0-1: NAT Rate Limit cho phòng máy trường học (40+ HS chung 1 IP)** — `091ced8`, `f7f0279`, `c826ea1`, `975b50f`
  - Tách bucket theo `user:${userId}` (`proctor-img:user` 300/m, `join:user` 15/m + `join:ip` 120/m, auth entry IP 80/m, login per-email `sha256` 10/300s, general auth 180/m/user), enforce `HS256` + decode JWT 1 lần, hỗ trợ `KV_REST_API_*` fallback.
- [x] **P0-2: Vòng đời & Quyền riêng tư ảnh webcam Proctoring (Blob + Neon)** — `2694a2b`, `04b13ef`, `9b52360`, `4d68e12`
  - Fixed-key overwrite (`x-add-random-suffix: 0`, `x-allow-overwrite: 1`, `x-vercel-blob-access: private`), chặn client bơm URL `http(s)://`, proxy có xác thực `/api/classrooms/[id]/proctoring/snapshot`, xóa ảnh Blob ngay khi `SUBMITTED` (qua `scheduleBackgroundTask`) và khi `DELETE` phiên, giãn heartbeat 15s / snapshot 20s / teacher poll 8s + visibility guard.
- [x] **P0-3: Vá 2 lỗ hổng Auth nghiêm trọng (Admin Lock Bypass & OAuth Pre-Account Takeover)** — `f7f0279`, `975b50f`
  - `emergency-lock` & `reset-password` chặn tuyệt đối tài khoản `lockedByAdmin: true` (403 + `updateMany` chống TOCTOU); Admin lock xóa `VerificationToken` + upsert `pwreset-${id}`; Google OAuth trên tài khoản chưa xác thực tự xoay `passwordHash`, cập nhật `fullName`, xóa token cũ và bắt `exp` hữu hạn.
- [x] **P0-4: Sửa Docker Quick Start (3 lỗi chồng nhau)** — `c69d81e`
  - `Dockerfile` Node 24 + stage `migrator`; `docker-compose.yml` có service `migrate` init, `seed` opt-in profile và fail-fast `JWT_SECRET`; `prisma/seed.ts` phân biệt local DB vs cloud DB thay vì chặn cứng `NODE_ENV=production`.
- [x] **P0-5: ChemBattle PvP Server Authority & Atomic Redis Update** — `23caa5a`
  - Chuyển tính điểm/sát thương/timeout sang server authority, kiểm tra membership trên `GET`, thay `GET→SET` bằng Lua CAS (`src/lib/redis-cas.ts`, trả `"1"`/`"0"`).

#### Nhóm P1 — Anti-cheat Phòng Thi, Serverless Vercel & Bảo Toàn Dữ Liệu
- [x] **P1-1: Anti-cheat kỳ thi phía Server & Schema tách lượt thi theo bài giao** — `f530337`, `04b13ef`, `4d68e12`
  - Bảng `ExamAttempt` + server timer (60s grace), `ExamSubmission.assignmentId` / `classroomId` / `startedAt`, bảo toàn `DISQUALIFIED`, chặn `POST /api/student/ai-tutor` (403 `AI_TUTOR_BLOCKED_DURING_EXAM`) khi đang thi, giới hạn kích thước JSON (64KB/32KB → 413), namespace `useExamDraftStorage.ts` theo `userId` & `assignmentId`.
- [x] **P1-2: Ổn định Serverless Vercel (`SSE` + `after()` + Cookie Deadlock)** — `a1d11b3`, `7516e3c`, `975b50f`
  - `session/stream/route.ts` `maxDuration = 60`, graceful `event: recycle` sau 45–50s + `retry: 5000`, bỏ DB poll khi Redis bật; xóa cookie chết khi terminal error; bọc fire-and-forget qua `scheduleBackgroundTask` (`after()`).
- [x] **P1-3: API Rate Limit, Validation, Enumeration & Dọn Bảng Log** — `60e8127`, `f7f0279`, `975b50f`
  - `checkAiRateLimit` cho `generate-exam` (5/m) & `upload-exam` parse (10/m), mặc định `isPublished: false`, `crypto.randomInt` + `P2002` retry cho `examCode`, validate admin/assignment input, anti-enumeration auth, retention 6h (`src/lib/retention.ts`) và không ghi OTP ra `SimulatedEmail` trên Production.
- [x] **P1-4: Kết nối & Cấu hình Hạ tầng Production cho Pilot** *(hoàn tất 5/5 & kiểm chứng live 2026-12-17)*
  - [x] Áp dụng 3/3 Prisma migrations lên Neon Production (`npx prisma migrate status` = up to date).
  - [x] Tạo Private Vercel Blob store `chemverse-proctor-private` (`sin1`) sau khi `P0-2` live và smoke test `PUT/GET/DELETE` thành công.
  - [x] Cấu hình `TEACHER_INVITE_CODE` (Secret trên Production) & bật **Vercel Web Analytics** (`enabledAt` đã xác nhận).
  - [x] Đồng bộ Node `24` giữa GitHub Actions CI và Vercel (`62cdf1a`).
  - [x] Tạo Upstash Redis Free (`chemverse-redis`, `ap-southeast-1`) trên Upstash Console, gắn `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` lên Vercel (`Production` + `Preview`), redeploy `dpl_AeBf5ephfbLR84ByU9ASiykXamQv` và xác minh live distributed rate-limit (`179→178→177→176` xuyên 3 instance, `0` runtime errors).

#### Nhóm P2 (Gộp trong Pha 1 — Đồng bộ Docs, Hygiene & Dọn Git)
- [x] **P2-1: Đồng bộ toàn bộ Tài liệu & Env Spec** — `5f6c310`, `62cdf1a`
  - Gỡ header rate-limit giả `120/119` ở `mcp-shared.ts`, đồng bộ OpenAPI/llms/README/SPECIFICATIONS/DESIGN/REVIEWER_GUIDE/`.env.example`, sửa JSON-LD `sameAs` sang `giakietdev`.
- [x] **P2-2: Đồng bộ Email Templates & Hygiene nhỏ** — `25f4760`, `83af96e`
  - Chuyển toàn bộ email templates sang *Vibrant Lab Studio* light, hỗ trợ domain email trường học (`getAllowedEmailDomainsLabel`), xóa dead module `demo-seeder.ts`, thêm `AbortController` + visibility guard cho Admin polling, làm sạch `scripts/create-admin.ts`.
- [x] **P2-3: Dọn rác Git an toàn** — *(hoàn tất & kiểm chứng 2026-12-17)*
  - Đã `git worktree prune` (`19` prunable worktrees cũ) + xóa `4` Wave 1 worktrees + xóa toàn bộ `31` nhánh local cũ ngoài `main` sau khi đối chiếu `git cherry`. `git branch` chỉ còn `* main`, `git worktree list` chỉ còn workspace chính.

---

### 🔮 Milestone 2 (Pha 2 — Kế Tiếp): Nội Dung Học Liệu, Tính Năng & Kiểm Thử E2E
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
| 2026-12-17 | Khóa 4 quyết định Pha 1: mặc định `isPublished: false` cho đề AI/upload; xóa ảnh webcam Blob ngay khi `SUBMITTED`; bật Vercel Web Analytics + Private Blob `sin1` sau khi `P0-2` live; thêm fallback `KV_REST_API_*` & header `x-vercel-blob-access: private`. | Đảm bảo riêng tư học sinh THPT, tương thích chuẩn Vercel Marketplace/Private Blob và tránh rơi về inline base64 hoặc in-memory ngoài ý muốn. |
| 2026-12-17 | Dùng Upstash Console Free Tier trực tiếp (`chemverse-redis`, `ap-southeast-1`) thay vì Vercel Marketplace Paid Upstash. | Team đã hết slot Free Upstash trên Vercel Marketplace (dành cho `tuyen-dung-it`); tạo trực tiếp trên Upstash Console giữ chi phí 0đ không cần thẻ Visa, tách biệt hoàn toàn blast-radius & quota `500K commands/tháng`. |
