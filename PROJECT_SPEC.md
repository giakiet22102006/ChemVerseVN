# CHEMVERSE VN — MASTER ARCHITECTURE & PROJECT SPECIFICATION

> **Nền tảng Học tập, Ôn tập và Luyện thi Môn Hóa học THPT (Lớp 10, 11, 12) theo Chương trình GDPT 2018 & Cấu trúc Đề thi Tốt nghiệp THPT từ năm 2025.**

---

## 1. TỔNG QUAN HỆ THỐNG & TECH STACK

| Thành phần | Công nghệ sử dụng | Chi tiết kỹ thuật |
| :--- | :--- | :--- |
| **Frontend Framework** | Next.js (App Router, TypeScript) | React 19 / Next.js 15+, Server & Client Components, Middleware bảo vệ phân luồng. |
| **Styling & Motion** | Tailwind CSS, Framer Motion, Lucide Icons | Thiết kế **Molecular Lab UI**, hiệu ứng kính mờ phòng thí nghiệm, chuyển động phân tử mượt mà. |
| **Chemical Rendering** | KaTeX + `mhchem` Extension | Hiển thị chuẩn xác phương trình hóa học, ion, trạng thái kết tủa/bay hơi (VD: `\ce{Fe3O4 + 10HNO3 -> 3Fe(NO3)3 + NO ^ + 5H2O}`). |
| **Backend & Realtime** | Next.js API Routes + SSE + Session Heartbeat | Xử lý xác thực JWT/Session, Server-Sent Events (SSE) & Heartbeat 3s/lần để khóa phiên đăng nhập 1 thiết bị tức thời. |
| **Database & ORM** | SQLite / PostgreSQL + Prisma ORM | Lưu trữ quan hệ chặt chẽ, vận hành trực tiếp và kiểm thử tức thì trong môi trường Antigravity (`prisma/dev.db`). |
| **Mail Service** | Nodemailer (Gmail SMTP) + **In-App Gmail Simulator** | Gửi email qua SMTP thực tế kết hợp **Hộp thư Gmail Giả lập In-App** ngay góc màn hình giúp nhận mã OTP 6 số và cảnh báo bảo mật tức thời khi kiểm thử. |
| **AI Engine** | Google Gemini API (`@google/genai`) | Sử dụng `gemini-3.8-flash` / `gemini-4-argon` qua Interactions API cho Gia sư Socratic (Phương pháp Bảo toàn), phát hiện bẫy Đúng/Sai và sinh đề tự động chuẩn ma trận 2025. |

---

## 2. KIẾN TRÚC 3 PHÂN LUỒNG ĐỘC LẬP (TRI-PORTAL ARCHITECTURE)

Hệ thống được phân tách nghiêm ngặt thành 3 phân luồng độc lập thông qua Next.js Middleware và Role-Based Access Control (`RBAC`):

### 2.1. Phân luồng Học sinh (`/student/*` — Role: `STUDENT`)
- **`/student/dashboard`**: Bảng điều khiển cá nhân hóa theo Khối lớp (`10`, `11`, `12`) và Bộ sách giáo khoa (`KNTT` - Kết nối tri thức, `CTST` - Chân trời sáng tạo, `CD` - Cánh diều).
- **`/student/learn` & `/student/learn/[topicId]`**: Thư viện chuyên đề Hóa học hiển thị dưới dạng **Thẻ Nguyên Tố Bảng Tuần Hoàn (Periodic Element Card)**, bài giảng tích hợp danh pháp IUPAC mới (Sodium, Potassium, Iron, Copper, Aluminium, Sulfur, Ester, Carboxylic acid...) và công thức `\ce{...}`.
- **`/student/exams` & `/student/exams/[examId]`**: Phòng luyện thi Tốt nghiệp THPT chuẩn cấu trúc 2025 (3 phần: 18 câu Trắc nghiệm 4 lựa chọn, 4 câu Đúng/Sai chùm 4 mệnh đề chấm điểm lũy tiến, 6 câu Trả lời ngắn điền số có dung sai dấu chấm/phẩy). Tiến độ làm bài hiển thị qua **Ống chuẩn độ nhỏ giọt (Titration Burette Progress Bar)**.
- **`/student/ai-tutor`**: Gia sư Hóa học Socratic AI hướng dẫn giải bài toán theo 4 định luật Bảo toàn (Bảo toàn mol nguyên tố, Bảo toàn khối lượng, Bảo toàn điện tích, Bảo toàn electron) và phân tích lỗi tư duy (Misconception Analysis).

### 2.2. Phân luồng Giáo viên (`/teacher/*` — Role: `TEACHER`)
- **`/teacher/dashboard`**: Thống kê chuyên cần, phổ điểm học sinh theo từng lớp và phân tích các mệnh đề Đúng/Sai học sinh hay mắc bẫy nhất.
- **`/teacher/exams/create` & `/teacher/questions`**: Trình soạn thảo đề thi Hóa học chuyên dụng hỗ trợ Live Preview công thức KaTeX + `mhchem` (`\ce{...}`), kết hợp **AI Exam Generator** sinh câu hỏi tự động theo ma trận đặc tả GDPT 2018.
- **`/teacher/lessons`**: Quản lý học liệu, bài giảng lý thuyết, chuỗi phản ứng hóa học và bài tập vận dụng cao.

### 2.3. Cổng Quản trị Hệ thống Độc lập (`/admin-portal/*` — Role: `ADMIN`)
- Tách biệt hoàn toàn khỏi giao diện học tập thông thường, định tuyến riêng tại `/admin-portal/*`.
- **`/admin-portal/dashboard`**: Giám sát toàn bộ hệ thống theo thời gian thực (Active Sessions, Security Alerts, OTP Verification Logs, AI Token Usage).
- **`/admin-portal/users`**: Quản lý tài khoản Học sinh & Giáo viên, khóa/mở khóa tài khoản (`isLocked`), kiểm tra thiết bị đang đăng nhập (`activeDeviceFingerprint`, `activeSessionId`) và thu hồi phiên đăng nhập cưỡng bức.
- **`/admin-portal/security-logs`**: Nhật ký kiểm toán bảo mật (`SessionLog`), theo dõi lịch sử đá văng thiết bị cũ (`REVOKED_BY_NEW_DEVICE`) và trạng thái gửi cảnh báo Gmail (`alertSent`).

---

## 3. HỆ MÀU & NGÔN NGỮ THIẾT KẾ "MOLECULAR LAB UI"

Giao diện của **ChemVerse VN** mang đậm bản sắc phòng thí nghiệm phân tử hiện đại, tối ưu sự tập trung và kích thích thị giác khoa học:

### 3.1. Bảng màu Hóa học Đặc trưng (Chemical Color Palette)
| Tên màu | Mã Hex | Ý nghĩa Hóa học & Ứng dụng UI |
| :--- | :--- | :--- |
| **Deep Carbon Slate** | `#0A0F1D` | Nền tối phòng thí nghiệm chủ đạo, giảm mỏi mắt khi đọc phương trình và làm đề thi dài. |
| **Test-Tube Frosted Glass** | `rgba(15, 23, 42, 0.72)` | Bề mặt thẻ kính mờ ống nghiệm kết hợp `backdrop-filter: blur(16px)` và viền phản quang nhẹ. |
| **Copper(II) Sulfate Cyan** | `#00F5D4` | **Xanh đồng sunfat ($\ce{CuSO4.5H2O}$)**: Màu nhấn chính (Primary Accent), nút hành động, trạng thái hoàn thành, liên kết nguyên tử. |
| **Phenolphthalein Pink** | `#FF2A85` | **Hồng Phenolphthalein trong môi trường kiềm**: Cảnh báo bảo mật, thông báo đá thiết bị, nhấn mạnh bẫy câu hỏi Đúng/Sai. |
| **Potassium Permanganate Purple** | `#8B5CF6` | **Tím thuốc tím ($\ce{KMnO4}$)**: Biểu trưng cho AI Socratic Tutor, phân tích chuyên sâu và huy hiệu Hóa hữu cơ. |
| **Sodium Flame Amber** | `#F59E0B` | **Vàng ngọn lửa Sodium ($\ce{Na^+}$)**: Cảnh báo thời gian làm bài, gợi ý phương pháp Bảo toàn, điểm nhấn câu hỏi Vận dụng cao. |

### 3.2. Hình học & Thành phần UI Đặc trưng (Signature Chemical Geometry)
1. **Lưới lục giác vòng Benzen (`Hexagonal Benzene Grid`)**:
   - Họa tiết nền SVG vòng thơm liên hợp ($\ce{C6H6}$) mờ ảo phía sau không gian làm việc, tạo chiều sâu cấu trúc phân tử hữu cơ.
2. **Thẻ chương học dạng Ô nguyên tố Bảng tuần hoàn (`Periodic Element Card`)**:
   - Mỗi chuyên đề/chương học được thiết kế chuẩn bố cục một ô nguyên tố: Góc trên trái là **Số thứ tự chuyên đề (Atomic Number)**, góc trên phải là **Khối lượng kiến thức / Số bài học (Atomic Mass)**, chính giữa là **Ký hiệu Hóa học nổi bật** (VD: `Es` cho Ester - Lipid, `Fe` cho Đại cương Kim loại, `Th` cho Nhiệt hóa học), bên dưới là tên danh pháp IUPAC và cấu hình tiến độ.
3. **Thanh tiến độ làm bài dạng Ống chuẩn độ nhỏ giọt (`Titration Burette Progress Bar`)**:
   - Thay thế thanh progress ngang truyền thống bằng mô phỏng **Ống chuẩn độ Burette & Bình tam giác Erlenmeyer**: Khi học sinh hoàn thành từng câu hỏi, dung dịch chuẩn độ nhỏ giọt làm mực chất lỏng dâng lên và chuyển màu dần từ trong suốt sang Xanh đồng sunfat `#00F5D4` đến Hồng Phenolphthalein `#FF2A85` tại điểm tương đương (100% bài thi).

---

## 4. QUY TẮC BẢO MẬT 4 LỚP BẮT BUỘC (4-LAYER SECURITY PROTOCOL)

Hệ thống thực thi nghiêm ngặt 4 lớp bảo mật danh tính và phiên hoạt động:

### Lớp 1: Đăng ký bắt buộc xác thực Gmail qua mã OTP 6 số (`REGISTER_VERIFY`)
- Chỉ chấp nhận địa chỉ email có đuôi `@gmail.com` hợp lệ (kiểm tra bằng Regex `^[a-zA-Z0-9._%+-]+@gmail\.com$` ở cả Client và Server).
- Khi đăng ký, tài khoản ở trạng thái `isEmailVerified = false`. Hệ thống sinh mã OTP 6 chữ số ngẫu nhiên, băm (`otpCodeHash`) lưu vào bảng `VerificationToken` với thời hạn 10 phút và giới hạn tối đa 5 lần nhập sai (`attempts`).
- Email chứa mã OTP được gửi qua **Nodemailer SMTP** đồng thời đẩy thẳng vào **Hộp thư Gmail Giả lập In-App** để người dùng/tester lấy mã xác thực ngay lập tức.

### Lớp 2: Quên mật khẩu gửi mã khôi phục 6 số về Gmail (`PASSWORD_RESET`)
- Khi yêu cầu đặt lại mật khẩu, hệ thống kiểm tra tài khoản `@gmail.com`, vô hiệu hóa các token khôi phục cũ và phát hành mã OTP 6 số mới (`type = PASSWORD_RESET`).
- Sau khi xác thực đúng mã OTP 6 số và đặt mật khẩu mới, hệ thống cập nhật `passwordHash` đồng thời xóa `activeSessionId` để buộc đăng nhập lại an toàn.

### Lớp 3: Chặn tuyệt đối 1 tài khoản hoạt động đồng thời trên nhiều thiết bị (`Single-Device Active Session Lock`)
- Mỗi lần đăng nhập thành công, hệ thống tạo một `sessionId` duy nhất (UUID v4) và ghi nhận `activeDeviceFingerprint` (kết hợp User-Agent, OS, Browser, IP).
- Giá trị `activeSessionId` trên bảng `User` được ghi đè bằng `sessionId` của thiết bị mới nhất.
- Toàn bộ các phiên đang `ACTIVE` trước đó của cùng `userId` trong bảng `SessionLog` lập tức bị chuyển trạng thái thành `REVOKED_BY_NEW_DEVICE` và ghi nhận thời điểm `logoutAt`.
- Mọi request API và tiến trình **Session Heartbeat / SSE** từ thiết bị cũ khi đối chiếu `cookie.sessionId !== user.activeSessionId` sẽ bị từ chối ngay lập tức (`HTTP 401 SESSION_REVOKED_CONCURRENT_LOGIN`).

### Lớp 4: Cảnh báo tức thời trên màn hình & Gửi email cảnh báo về Gmail khi có đăng nhập từ thiết bị khác
- **Trên màn hình thiết bị cũ (Real-time Screen Alert)**: Ngay khi thiết bị thứ 2 đăng nhập, luồng SSE / Heartbeat phát hiện xung đột phiên sẽ lập tức khóa màn hình thiết bị 1 bằng một Modal cảnh báo đỏ-hồng Phenolphthalein (`#FF2A85`): *"CẢNH BÁO BẢO MẬT: Tài khoản của bạn vừa được đăng nhập trên một thiết bị khác ([Tên thiết bị / Trình duyệt / IP]). Phiên làm việc hiện tại đã bị ngắt để bảo vệ dữ liệu học tập."*
- **Qua Email Gmail (Security Alert Email)**: Hệ thống tự động gửi một email cảnh báo bảo mật khẩn cấp tới địa chỉ `@gmail.com` của người dùng (và hiển thị ngay trong **Hộp thư Gmail Giả lập In-App**) ghi rõ: Thời gian đăng nhập, Thiết bị, Trình duyệt, Hệ điều hành, Địa chỉ IP và nút khóa khẩn cấp, đồng thời đánh dấu `alertSent = true` trong `SessionLog`.

---

## 5. CẤU TRÚC ĐỀ THI & CƠ CHẾ CHẤM ĐIỂM CHUẨN THPT 2025

Đề thi chuẩn Tốt nghiệp THPT môn Hóa học từ năm 2025 (thời gian 50 phút, tổng điểm 10.0) gồm 28 câu chia làm 3 phần:

1. **Phần I — Trắc nghiệm nhiều phương án lựa chọn (`MULTIPLE_CHOICE`)**:
   - Gồm **18 câu** (Câu 1 đến Câu 18), mỗi câu có 4 phương án `A`, `B`, `C`, `D` và chỉ có 1 phương án đúng.
   - Điểm số: **0.25 điểm / câu đúng** (Tổng: $18 \times 0.25 = 4.5\text{ điểm}$).
2. **Phần II — Trắc nghiệm Đúng/Sai chùm 4 mệnh đề (`TRUE_FALSE_GROUP`)**:
   - Gồm **4 câu** (Câu 1 đến Câu 4), mỗi câu có 1 ngữ cảnh thí nghiệm/bài toán kèm **4 mệnh đề `a)`, `b)`, `c)`, `d)`**, học sinh phải chọn Đúng (`true`) hoặc Sai (`false`) cho từng mệnh đề.
   - **Quy tắc chấm điểm lũy tiến phi tuyến tính chuẩn Bộ GD&ĐT**:
     + Đúng **1 ý** trong 1 câu: **0.10 điểm**
     + Đúng **2 ý** trong 1 câu: **0.25 điểm**
     + Đúng **3 ý** trong 1 câu: **0.50 điểm**
     + Đúng cả **4 ý** trong 1 câu: **1.00 điểm**
   - Tổng điểm tối đa Phần II: $4 \times 1.0 = 4.0\text{ điểm}$.
3. **Phần III — Trắc nghiệm Trả lời ngắn (`SHORT_ANSWER`)**:
   - Gồm **6 câu** (Câu 1 đến Câu 6), học sinh tính toán và điền con số kết quả (tối đa 4 ký tự bao gồm dấu âm và dấu thập phân).
   - Hệ thống chuẩn hóa chuỗi đầu vào hỗ trợ cả dấu chấm (`.`) và dấu phẩy (`,`) thập phân (ví dụ `12.5` và `12,5` đều được quy đổi chính xác thành `12.5` kèm dung sai `tolerance` cấu hình sẵn).
   - Điểm số: **0.25 điểm / câu đúng** (Tổng: $6 \times 0.25 = 1.5\text{ điểm}$).

---

## 6. CẤU TRÚC THƯ MỤC DỰ ÁN (PROJECT STRUCTURE)

```text
ChemVerseVN/
├── PROJECT_SPEC.md                  # Tài liệu kiến trúc tổng thể & đặc tả kỹ thuật
├── package.json                     # Khai báo dependencies & scripts
├── prisma/
│   ├── schema.prisma                # Lược đồ CSDL đầy đủ (User, VerificationToken, SessionLog, Topic, Lesson, Exam, Question, ExamSubmission, SimulatedEmail)
│   ├── seed.ts                      # Dữ liệu mẫu Hóa học THPT chuẩn IUPAC mới & Đề thi mẫu 2025
│   └── dev.db                       # SQLite Database chạy trực tiếp
├── src/
│   ├── app/
│   │   ├── layout.tsx               # Root Layout với Molecular Lab UI, KaTeX CSS & In-App Gmail Drawer
│   │   ├── page.tsx                 # Landing Page & Cổng đăng nhập/đăng ký xác thực OTP
│   │   ├── student/                 # Phân luồng Học sinh (/student/*)
│   │   ├── teacher/                 # Phân luồng Giáo viên (/teacher/*)
│   │   ├── admin-portal/            # Cổng trang riêng dành cho Admin (/admin-portal/*)
│   │   └── api/                     # API Routes (Auth, OTP, Session Heartbeat/SSE, Exams, AI Socratic Tutor, In-App Mail)
│   ├── components/
│   │   ├── chem/                    # ChemFormula (KaTeX+mhchem), PeriodicElementCard, TitrationBuretteProgressBar
│   │   ├── security/                # SessionGuard (Heartbeat + Kick-out Alert Modal), SimulatedGmailWidget
│   │   └── layout/                  # Navbar & Sidebar theo từng Role
│   └── lib/
│       ├── prisma.ts                # Prisma Client Singleton
│       ├── auth.ts                  # JWT, Password Hashing, Single-Device Session Lock, OTP Generator
│       ├── mailer.ts                # Nodemailer SMTP + In-App Simulated Gmail Dispatcher
│       ├── exam-grading.ts          # Bộ chấm điểm chuẩn THPT 2025 (Lũy tiến Đúng/Sai & Dung sai Trả lời ngắn)
│       └── gemini.ts                # Tích hợp @google/genai cho Gia sư Socratic & Sinh đề tự động
```
