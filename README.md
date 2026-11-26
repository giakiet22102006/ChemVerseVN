# ChemVerse VN — Nền Tảng Học Tập, Thí Nghiệm 3D & Luyện Thi Hóa Học THPT 2025

> **Hệ sinh thái giáo dục số toàn diện cho môn Hóa học THPT (Lớp 10, 11, 12)** bám sát Chương trình Giáo dục Phổ thông (GDPT) 2018, danh pháp quốc tế **IUPAC**, và cấu trúc đề thi Tốt nghiệp THPT mới từ năm 2025 của Bộ GD&ĐT Việt Nam.

[![CI](https://github.com/giakiet22102006/ChemVerseVN/actions/workflows/ci.yml/badge.svg)](https://github.com/giakiet22102006/ChemVerseVN/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-15.5-black?logo=next.js)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript)
![Prisma](https://img.shields.io/badge/Prisma-6.6-2D3748?logo=prisma)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql)

**Live Demo:** https://chem-verse-vn.vercel.app

---

## 1. Bài Toán Thực Tế

Dự án xuất phát từ nhu cầu giảng dạy thực tế của giáo viên Hóa học THPT khi chuyển đổi sang **Chương trình GDPT 2018** và **Đề thi THPT chuẩn 2025**:

- Học sinh gặp khó khăn với danh pháp IUPAC mới, cấu trúc phân tử không gian 3D, và **3 dạng câu hỏi mới** (18 câu nhiều lựa chọn, 4 câu Đúng/Sai chùm chấm điểm lũy tiến `0.1 / 0.25 / 0.5 / 1.0`, 6 câu trả lời ngắn có dung sai).
- Giáo viên tốn nhiều thời gian số hóa đề từ Word/PDF, chấm điểm lũy tiến thủ công, quản lý nhiều lớp học, và giám sát gian lận khi tổ chức kiểm tra trực tuyến.

**ChemVerse VN** giải quyết trọn vẹn quy trình này cho cả **3 vai trò** (`STUDENT`, `TEACHER`, `ADMIN`) trên một nền tảng duy nhất.

---

## 2. Kiến Trúc Hệ Thống

```mermaid
flowchart TB
    subgraph Clients["Giao Diện Người Dùng & AI Agents"]
        Web["Next.js App Router UI\n(Student / Teacher / Admin / Public)"]
        CLI["Official CLI\nnpx chemverse-vn"]
        Agents["AI Agents\n(MCP JSON-RPC 2.0 / OpenAPI 3.1)"]
    end

    subgraph Edge["Next.js Edge Middleware"]
        MW["RBAC Guard + WebCrypto HS256 JWT\nRate Limiter + Markdown Negotiation"]
    end

    subgraph App["Next.js 15 Route Handlers & Domain Engines"]
        Auth["Auth & Single-Device Guard\n(OTP Gmail + SSE Kick-out)"]
        Exam["Exam Engine 2025\n(3-Part Progressive Grading + PDF/DOCX Parser)"]
        Lab["3D Molecular Viewer (Three.js)\nVirtual Lab + Redox Balancer + ChemBattle"]
        AI["Socratic AI Tutor & Teacher Copilot\n(Gemini Function Calling + Anti-Cheat/IDOR)"]
        MCP["MCP Server & REST API v1\n(/.well-known/mcp, /api/v1/*)"]
    end

    subgraph Data["Data & External Services"]
        PG[("PostgreSQL\n12 Prisma Models")]
        Gemini["Google Gemini API"]
        SMTP["Gmail SMTP / Dev Inbox"]
    end

    Web --> MW
    CLI --> MW
    Agents --> MW
    MW --> Auth & Exam & Lab & AI & MCP
    Auth & Exam & AI --> PG
    AI & Exam --> Gemini
    Auth --> SMTP
```

---

## 3. Tính Năng Cốt Lõi Theo Vai Trò

### Cổng Học Sinh (`/student/*`)
- **Lộ trình GDPT 2018 (Lớp 10–12):** Hỗ trợ cả 3 bộ sách (`KNTT`, `CTST`, `CD`), render công thức hóa học chuẩn xác bằng `KaTeX + mhchem` (`\ce{...}`) kèm bảng tra cứu danh pháp IUPAC mới.
- **Phòng Thi Thử THPT 2025:** Chấm điểm tự động 3 phần (Phần I: `0.25đ/câu`, Phần II: lũy tiến `0.1 - 0.25 - 0.5 - 1.0đ`, Phần III: nhận diện cả dấu `.` và `,` kèm tolerance), phân tích bẫy kiến thức (`Misconception Trap`).
- **Trực Quan Hóa & Thực Hành:**
  - **Mô hình phân tử 3D** (Three.js — tương tác xoay/phóng to, chế độ khách vãng lai không cần đăng nhập).
  - **Phòng thí nghiệm ảo (Virtual Lab):** Mô phỏng chuẩn độ acid–base, chỉ thị màu, nhận biết kết tủa.
  - **Chuỗi phản ứng & Cân bằng oxi hóa – khử đại số**, **ChemBattle PvP**.
  - **Công cụ tra cứu nhanh (`/tools/*`):** Bảng tuần hoàn 118 nguyên tố, Bảng tính tan & Dãy điện hóa.
- **Gia Sư AI Socratic (`/student/ai-tutor`):** Hội thoại đa lượt lưu DB, gọi tool tra cứu hồ sơ học tập/bài giảng, có cơ chế **chống gian lận** (chặn AI tiết lộ đáp án đề học sinh chưa nộp).

### Cổng Giáo Viên (`/teacher/*`)
- **Quản Lý Lớp Học Trực Tuyến:** Tạo lớp kèm mã tham gia 6 ký tự, duyệt học sinh (`PENDING` / `APPROVED`), giao bài tập có hạn nộp/số lượt làm, bảng điểm & phân tích phổ điểm lớp.
- **Smart Exam Parser & AI Exam Generator:** Upload file `.docx` (`mammoth`) hoặc `.pdf` (`pdf-parse`) để bóc tách tự động thành đề chuẩn 3 phần 2025, hoặc sinh đề bằng Gemini AI.
- **Giám Sát Phòng Thi Trực Tiếp (Live Proctoring):** Theo dõi trạng thái làm bài, cảnh báo rời tab, camera snapshot, và gửi lệnh nhắc nhở (`WARNING`) hoặc buộc nộp bài (`FORCE_SUBMIT`).

### Cổng Quản Trị (`/admin-portal/*`)
- Quản trị người dùng, lớp học, ngân hàng đề thi, chuyên đề và **Nhật ký Bảo mật (Security Logs)** theo thời gian thực.

### Hệ Sinh Thái Mở Cho Developer & AI Agents
- **Model Context Protocol (MCP):** `/.well-known/mcp`, `/api/v1/mcp` (JSON-RPC 2.0 với 4 tools & 3 resources).
- **REST API v1 & OpenAPI 3.1:** `/api/v1/elements`, `/api/v1/solubility`, `/api/v1/exam-structure`, `/openapi.json`, `/llms.txt`.
- **Official CLI:** `npx chemverse-vn element Fe` | `npx chemverse-vn exam-2025`.

---

## 4. Điểm Nhấn Kỹ Thuật & Bảo Mật

- **WebCrypto Edge JWT + Strict Session Validation:** Tách rời `auth-shared.ts` (WebCrypto `crypto.subtle` HS256 chạy trên Edge Middleware) và đối chiếu `token.sessionId === user.activeSessionId` trong PostgreSQL ở mọi API nhạy cảm.
- **Single-Device Session Lock:** Tự động thu hồi phiên thiết bị cũ qua SSE + gửi email cảnh báo kèm liên kết **Khóa tài khoản khẩn cấp (Emergency Lock)**.
- **Chống XSS & IDOR:** Escape toàn bộ HTML trong nhánh fallback KaTeX/Markdown và template email; kiểm tra ownership lớp học/bài thi ở tầng API và AI Tool Calling.
- **Security Headers & Rate Limiting:** `Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options`, `Permissions-Policy`, cùng RFC 9457 `ProblemDetails` cho lỗi API.
- **Kiểm Thử Tự Động:** 66+ unit/integration tests (`node:test` + `tsx`) phủ bảo mật auth, XSS KaTeX, chấm điểm lũy tiến 2025, Smart Exam Parser, AI anti-cheat/anti-IDOR, MCP server và healthcheck.

---

## 5. Công Nghệ Sử Dụng

| Tầng | Công nghệ |
| :--- | :--- |
| **Framework & UI** | Next.js 15.5 (App Router), React 19, TypeScript 5.8, Tailwind CSS v4, Framer Motion, Lucide React |
| **Hóa học & 3D** | Three.js, KaTeX + `mhchem` |
| **Database & ORM** | PostgreSQL 16, Prisma 6.6 (12 models có index tối ưu) |
| **AI & Document Parsing** | Google GenAI SDK (`@google/genai`), `pdf-parse`, `mammoth` |
| **Auth & Security** | `jose`, `bcryptjs`, WebCrypto API, `nodemailer` |
| **DevOps & Quality** | Docker Multi-stage (`standalone`), Docker Compose, GitHub Actions CI, ESLint 9, `tsx --test` |

---

## 6. Hướng Dẫn Cài Đặt & Chạy Dự Án

### Cách 1: Chạy Local (Node.js 22+ & PostgreSQL)

```bash
# 1. Clone dự án và cài đặt thư viện
git clone <repo-url>
cd ChemVerseVN
npm ci

# 2. Cấu hình biến môi trường
cp .env.example .env
# Cập nhật DATABASE_URL, JWT_SECRET, và (tùy chọn) GEMINI_API_KEY, SMTP_*

# 3. Khởi tạo schema & nạp dữ liệu mẫu Hóa học THPT 10-11-12
npm run db:setup

# 4. Chạy dev server
npm run dev
```

Truy cập `http://localhost:3000` (kiểm tra healthcheck tại `http://localhost:3000/api/health`).

### Cách 2: Chạy Bằng Docker Compose (Production-like)

```bash
# Dựng đồng thời PostgreSQL 16 + ChemVerse VN (Next.js standalone)
docker compose up -d --build

# Khởi tạo dữ liệu mẫu vào container Postgres (chạy lần đầu)
docker compose exec app npx prisma db push
```

### Biến Môi Trường Chính (`.env.example`)

| Biến | Bắt buộc | Mô tả |
| :--- | :---: | :--- |
| `DATABASE_URL` | Có | Chuỗi kết nối PostgreSQL (Neon / Supabase / Local) |
| `JWT_SECRET` | Có | Chuỗi bí mật ký HS256 JWT (tối thiểu 32 ký tự trên Production) |
| `GEMINI_API_KEY` | Tùy chọn | API key cho Gia sư Socratic AI & Sinh đề tự động |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Tùy chọn | Cấu hình Gmail SMTP gửi OTP thật (nếu bỏ trống ở local sẽ dùng In-App Inbox) |

---

## 7. Lệnh Kiểm Thử & Chất Lượng Mã Nguồn

```bash
npx tsc --noEmit   # Kiểm tra kiểu TypeScript nghiêm ngặt
npm run lint       # Kiểm tra ESLint 9 (Next.js Core Web Vitals + TypeScript)
npm test           # Chạy toàn bộ bộ test tự động (tests/**/*.test.ts)
npm run build      # Sinh Prisma Client + Build production Next.js
```

---

## 8. Lộ Trình Phát Triển Tiếp Theo

- **Giai đoạn triển khai cấp trường (Pilot):** Chuyển Rate Limiter & Session Guard sang Upstash Redis, đẩy ảnh Proctoring ra Cloudflare R2/Vercel Blob, bổ sung Import danh sách học sinh CSV cho giáo viên, chuyển sang `prisma migrate deploy`, gắn Sentry & Playwright E2E.
- **Giai đoạn thương mại hóa:** Multi-tenancy theo trường/trung tâm, thanh toán PayOS/VNPay và quản trị Quota AI theo gói.
