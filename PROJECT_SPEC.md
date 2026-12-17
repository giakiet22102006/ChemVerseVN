# CHEMVERSE VN — MASTER ARCHITECTURE & PROJECT SPECIFICATION

> **Nền tảng Học tập, Ôn tập và Luyện thi Môn Hóa học THPT (Lớp 10, 11, 12) theo Chương trình GDPT 2018 & Cấu trúc Đề thi Tốt nghiệp THPT từ năm 2025.**

---

## 1. TỔNG QUAN HỆ THỐNG & TECH STACK

| Thành phần | Công nghệ sử dụng | Chi tiết kỹ thuật |
| :--- | :--- | :--- |
| **Frontend Framework** | Next.js 15 (App Router, TypeScript 5.8) | React 19, Server & Client Components, Edge Middleware bảo vệ phân luồng, Nonce CSP & Markdown Negotiation. |
| **Styling & Motion** | Tailwind CSS v4, Framer Motion, Lucide Icons, Three.js | Thiết kế **Light-first "Vibrant Lab Studio" (Molecular Lab UI)**: bàn thí nghiệm sáng (`#F8FAFC` / `#FFFFFF`), nút tactile có gờ đáy, buồng tối quang học (`#0B1220`) chỉ dùng cục bộ cho 3D WebGL, lab ảo và khối code. |
| **Chemical Rendering** | KaTeX + `mhchem` Extension | Hiển thị chuẩn xác phương trình hóa học, ion, trạng thái kết tủa/bay hơi (VD: `\ce{Fe3O4 + 10HNO3 -> 3Fe(NO3)3 + NO ^ + 5H2O}`). |
| **Backend & Realtime** | Next.js API Routes + SSE + Upstash Redis REST | Xác thực HS256 JWT (WebCrypto trên Edge), Server-Sent Events (SSE) & Heartbeat khóa phiên 1 thiết bị tức thời, rate limiting phân tán qua Upstash Redis REST (fail-open local fallback). |
| **Database & ORM** | PostgreSQL 16 + Prisma 6 ORM | **16 models, 6 enums** quản lý chặt chẽ qua versioned SQL migrations (`prisma/migrations/`), hỗ trợ Docker Compose & cloud PostgreSQL (Neon/Supabase). |
| **Mail Service** | Nodemailer (Gmail SMTP) + In-App Simulator (Opt-in) | Gửi OTP 6 số & cảnh báo bảo mật qua SMTP thực tế. Hộp thư giả lập In-App mặc định tắt trên Production (`ALLOW_SIMULATED_EMAIL="false"`), chỉ bật khi demo/test cục bộ. |
| **AI Engine** | Google Gemini API (`@google/genai` `2.31.0`) | Sử dụng **`gemini-2.5-flash`** (cấu hình qua `GEMINI_MODEL`, fallback **`gemini-2.5-flash-lite`**) qua Models API cho Gia sư Socratic (4 Định luật Bảo toàn), phân tích bẫy Đúng/Sai và sinh đề tự động chuẩn ma trận 2025. |
| **Verification & CI** | Node Test Runner (`tsx --test`) + GitHub Actions | **102+ automated unit/integration tests** (25+ suites), `tsc --noEmit`, ESLint và production standalone build (`next build`). |

---

## 2. KIẾN TRÚC 3 PHÂN LUỒNG ĐỘC LẬP & RBAC (TRI-PORTAL ARCHITECTURE)

Hệ thống phân tách nghiêm ngặt thành 3 phân luồng độc lập qua `src/middleware.ts` và Role-Based Access Control (`RBAC`):

### 2.1. Phân luồng Học sinh (`/student/*` — Role: `STUDENT`)
- **`/student/dashboard`**: Bảng điều khiển cá nhân hóa theo Khối lớp (`10`, `11`, `12`) và Bộ sách giáo khoa (`KNTT` - Kết nối tri thức, `CTST` - Chân trời sáng tạo, `CD` - Cánh diều).
- **`/student/learn` & `/student/learn/[topicId]`**: Thư viện chuyên đề Hóa học hiển thị dạng **Thẻ Nguyên Tố Bảng Tuần Hoàn (Periodic Element Card)**, bài giảng tích hợp danh pháp IUPAC mới (Sodium, Potassium, Iron, Copper, Aluminium, Sulfur, Ester, Carboxylic acid...) và công thức `\ce{...}`.
- **`/student/exams` & `/student/exam/[id]`**: Phòng luyện thi Tốt nghiệp THPT chuẩn cấu trúc 2025 (3 phần: 18 câu Trắc nghiệm 4 lựa chọn, 4 câu Đúng/Sai chùm 4 mệnh đề chấm điểm lũy tiến, 6 câu Trả lời ngắn điền số có dung sai dấu chấm/phẩy).
- **`/student/virtual-lab`, `/student/molecular-3d`, `/student/reaction-chains`, `/student/chembattle`, `/student/classrooms`**: Phòng thí nghiệm chuẩn độ ảo, xưởng phân tử 3D (mở công khai cho khách trải nghiệm), chuỗi phản ứng, đấu trường ChemBattle và lớp học trực tuyến.
- **`/student/ai-tutor`**: Gia sư Hóa học Socratic AI (`gemini-2.5-flash`) hướng dẫn giải bài theo 4 định luật Bảo toàn (Khối lượng, Mol nguyên tố, Điện tích, Electron) và phân tích lỗi tư duy.

### 2.2. Phân luồng Giáo viên (`/teacher/*` — Role: `TEACHER` | `ADMIN`)
- **Cơ chế đăng ký có kiểm soát (`TEACHER_INVITE_CODE`)**: Tự đăng ký tài khoản `TEACHER` bắt buộc cung cấp đúng mã mời `TEACHER_INVITE_CODE` từ biến môi trường (hoặc do `ADMIN` cấp trực tiếp).
- **`/teacher/dashboard` & `/teacher/classrooms`**: Quản lý lớp học, nhập danh sách học sinh hàng loạt qua CSV, giao bài tập, thông báo lớp và giám sát phòng thi trực tiếp (**Live Exam Proctoring** với ảnh chụp lưu trên Vercel Blob Storage).
- **`/teacher/exams/create` & `/teacher/questions`**: Trình soạn thảo đề thi Hóa học hỗ trợ Live Preview KaTeX + `mhchem`, Smart Parser đọc đề `.docx`/`.pdf` (`mammoth` + `pdf-parse`) và **AI Exam Generator** sinh câu hỏi chuẩn ma trận GDPT 2018.
- **Phân quyền học liệu**: Giáo viên xem và sử dụng kho bài giảng chuẩn; quyền **chỉnh sửa/tạo/xóa chuyên đề & bài giảng chương trình chung (`Topic` / `Lesson`) chỉ dành riêng cho `ADMIN`** để đảm bảo tính nhất quán học thuật toàn hệ thống.

### 2.3. Cổng Quản trị Hệ thống Độc lập (`/admin-portal/*` — Role: `ADMIN`)
- Tách biệt hoàn toàn tại `/admin-portal/*` và `/api/admin/*`.
- **`/admin-portal/dashboard`**: Giám sát hệ thống theo thời gian thực (Active Sessions, Security Alerts, OTP Logs, Lớp học & Ngân hàng đề).
- **`/admin-portal/users`**: Quản lý tài khoản Học sinh & Giáo viên, khóa/mở khóa tài khoản (`isLocked`), kiểm tra `activeDeviceFingerprint` / `activeSessionId` và thu hồi phiên đăng nhập cưỡng bức.
- **`/admin-portal/exams`, `/admin-portal/classrooms` & Quản trị chương trình học**: Duyệt ngân hàng đề, giám sát lớp học và nắm độc quyền biên tập chương trình/bài giảng chuẩn (`ADMIN`-only curriculum editing).
- **`/admin-portal/security-logs`**: Nhật ký kiểm toán bảo mật (`SessionLog`), lịch sử thu hồi thiết bị cũ (`REVOKED_BY_NEW_DEVICE`) và trạng thái gửi cảnh báo email (`alertSent`).

---

## 3. HỆ MÀU & NGÔN NGỮ THIẾT KẾ "VIBRANT LAB STUDIO" (LIGHT-FIRST MOLECULAR LAB UI)

Giao diện **ChemVerse VN** đi theo hướng **Light-first Molecular Lab** (chi tiết chuẩn tại `docs/DESIGN.md`): sáng sủa, khoa học, độ tương phản AA/AAA cao, không lạm dụng nền tối neon hay glow trang trí.

### 3.1. Bảng màu Chuẩn (Design Tokens trong `src/app/globals.css`)
| Token | Mã Hex | Vai trò & Ý nghĩa Hóa học |
| :--- | :--- | :--- |
| **`canvas`** | `#F8FAFC` | Nền bàn thí nghiệm sáng chủ đạo, tối ưu đọc phương trình và làm đề thi dài. |
| **`surface`** | `#FFFFFF` | Bề mặt thẻ, tờ đề thi, biểu mẫu và thanh điều hướng. |
| **`subtle` / `line`** | `#F1F5F9` / `#E2E8F0` | Nền nhóm phụ, đường kẻ phân tách 1px yên tĩnh. |
| **`ink` / `ink-secondary`** | `#0F172A` / `#475569` | Chữ chính (tương phản 16.1:1 trên nền trắng) và chữ phụ. |
| **`accent` / `accent-lip`** | `#2563EB` / `#1E40AF` | Màu nhấn chính duy nhất cho nút tactile primary, link và trạng thái active. |
| **`optical` / `optical-ink`** | `#0B1220` / `#E2E8F0` | **Buồng quan sát tối cục bộ** — chỉ dùng cho canvas 3D WebGL, lab ảo và khối code. |
| **`copper` / `phenol` / `sodium`** | `#0D9488` / `#E11D48` / `#F97316` | Màu phản ứng có ngữ nghĩa: dung dịch/thí nghiệm (`copper`), điểm tương đương/cảnh báo sai (`phenol`), streak/XP/năng lượng (`sodium`). |

### 3.2. Thành phần UI Đặc trưng (Signature Chemical Geometry)
1. **Thẻ chương học dạng Ô nguyên tố Bảng tuần hoàn (`Periodic Element Card`)**:
   - Góc trên trái là số thứ tự chuyên đề (`Z`), góc trên phải là số bài học, chính giữa là ký hiệu Hóa học nổi bật (`Es`, `Fe`, `Th`...), bên dưới là danh pháp IUPAC và tiến độ (`tabular-nums`).
2. **Nút bấm Tactile & Bề mặt phân tách rõ ràng**:
   - Nút chính `.btn-primary` có gờ đáy 3px (`accent-lip`), không lồng thẻ trong thẻ, sử dụng font `Be Vietnam Pro` (subset `vietnamese`) và `JetBrains Mono` cho code/OTP.
3. **Thanh tiến độ & Mô phỏng thí nghiệm chuẩn độ**:
   - Hiển thị tiến độ làm bài và mô phỏng chuẩn độ acid–base với chuyển màu chỉ thị Phenolphthalein thực tế trong buồng quan sát.

---

## 4. QUY TẮC BẢO MẬT 4 LỚP & DEFENSE-IN-DEPTH

1. **Lớp 1 — Xác thực Email OTP 6 số (`REGISTER_VERIFY`)**:
   - Kiểm tra tên miền email theo `ALLOWED_EMAIL_DOMAINS` (mặc định `gmail.com`, có thể mở rộng cho tên miền trường THPT).
   - OTP 6 chữ số sinh bằng `crypto.randomInt`, băm SHA-256 lưu vào `VerificationToken`, TTL **5 phút**, tối đa **5 lần nhập sai**, đối chiếu bằng `crypto.timingSafeEqual`.
2. **Lớp 2 — Khôi phục mật khẩu an toàn (`PASSWORD_RESET`)**:
   - Phát hành OTP 6 số mới, vô hiệu hóa token cũ, băm mật khẩu bằng `bcryptjs` và xóa `activeSessionId` sau khi đặt lại mật khẩu để buộc đăng nhập lại.
3. **Lớp 3 — Khóa phiên 1 thiết bị (`Single-Device Active Session Lock`)**:
   - Mỗi lần đăng nhập tạo `sessionId` (UUID) mới và cập nhật `activeSessionId` trên `User`; thu hồi toàn bộ phiên cũ (`REVOKED_BY_NEW_DEVICE`) trên DB và đồng bộ thu hồi xuyên Lambda qua Upstash Redis REST.
   - Các request API và luồng SSE/Heartbeat từ thiết bị cũ lập tức bị ngắt (`HTTP 401 SESSION_REVOKED_CONCURRENT_LOGIN`).
4. **Lớp 4 — Cảnh báo tức thời & Khóa khẩn cấp + Per-Request Nonce CSP**:
   - Hiển thị cảnh báo ngay trên màn hình thiết bị bị đá và gửi email cảnh báo kèm liên kết khóa tài khoản khẩn cấp (`/auth/emergency-lock`).
   - Toàn bộ trang HTML dùng **128-bit Nonce CSP** (`script-src 'self' 'nonce-...' 'strict-dynamic'`), API dùng CSP `default-src 'none'`, kết hợp phân quyền RBAC chặt (`TEACHER_INVITE_CODE`, `ADMIN`-only curriculum editing).

---

## 5. CẤU TRÚC ĐỀ THI & CƠ CHẾ CHẤM ĐIỂM CHUẨN THPT 2025

Đề thi chuẩn Tốt nghiệp THPT môn Hóa học từ năm 2025 (50 phút, 28 câu, thang điểm 10.0) được chấm tự động tại `src/lib/exam-grading.ts`:

1. **Phần I — Trắc nghiệm nhiều phương án lựa chọn (`MULTIPLE_CHOICE`)**:
   - **18 câu** × `0.25` điểm = **4.5 điểm**.
2. **Phần II — Trắc nghiệm Đúng/Sai chùm 4 mệnh đề (`TRUE_FALSE_GROUP`)**:
   - **4 câu** × 4 mệnh đề (`a, b, c, d`), chấm điểm lũy tiến chuẩn Bộ GD&ĐT:
     - Đúng 1 ý: `0.10` điểm | Đúng 2 ý: `0.25` điểm | Đúng 3 ý: `0.50` điểm | Đúng 4 ý: `1.00` điểm.
   - Tổng tối đa Phần II: **4.0 điểm**.
3. **Phần III — Trắc nghiệm Trả lời ngắn (`SHORT_ANSWER`)**:
   - **6 câu** × `0.25` điểm = **1.5 điểm**.
   - Hỗ trợ chuẩn hóa cả dấu chấm (`.`) và dấu phẩy (`,`) thập phân kèm dung sai `tolerance` cấu hình sẵn.

---

## 6. CẤU TRÚC DỰ ÁN & VẬN HÀNH DOCKER

```text
ChemVerseVN/
├── PROJECT_SPEC.md                  # Tài liệu kiến trúc tổng thể & đặc tả kỹ thuật
├── README.md                        # Tổng quan dự án, UI showcase & hướng dẫn chạy nhanh
├── package.json                     # Dependencies (pinned @google/genai 2.31.0, Node >=20) & scripts
├── Dockerfile & docker-compose.yml  # Multi-stage standalone build + PostgreSQL 16 + migrate/seed services
├── .github/workflows/ci.yml         # CI: prisma generate, tsc, eslint, 102+ tests, next build
├── bin/chemverse.js                 # Official CLI (`npx chemverse-vn`)
├── prisma/
│   ├── schema.prisma                # 16 models & 6 enums (User, VerificationToken, SessionLog, Topic, Lesson, Exam, Question, ExamSubmission, SimulatedEmail, Classroom, ClassroomMember, ClassroomAssignment, ClassroomAnnouncement, LiveProctorSession, AiConversation, AiMessage)
│   ├── migrations/                  # Versioned PostgreSQL SQL migrations
│   └── seed.ts                      # Dữ liệu mẫu Hóa học THPT chuẩn IUPAC & Đề thi mẫu 2025
├── src/
│   ├── middleware.ts                # Edge Nonce CSP, Upstash rate limit, RBAC, MCP & Markdown negotiation
│   ├── app/                         # 41 trang & 54 API routes (Student, Teacher, Admin, REST v1, MCP)
│   ├── components/                  # ChemFormula (KaTeX+mhchem), 3D Viewer, Exam UI, Proctoring, SessionGuard
│   └── lib/                         # prisma, auth, auth-shared, redis, proctor-storage, exam-grading, chem-redox, gemini, observability
└── tests/                           # 102+ automated unit/integration tests across 25+ suites
```

### Lệnh chạy Migration & Seed chuẩn trong Docker

```bash
# Tự động chạy dịch vụ `migrate` (`prisma migrate deploy`) trước khi khởi động `app`:
docker compose up -d --build
# Chỉ chạy seed trên CSDL local trống mới khởi tạo (opt-in profile):
docker compose --profile seed run --rm seed
```
