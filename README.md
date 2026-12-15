<div align="center">
  <img src="./public/logo.svg" alt="Logo ChemVerse VN" width="72" height="72" />

  <h1>ChemVerse VN</h1>

  <p>
    <strong>Nền tảng Phòng thí nghiệm Hóa học 3D, Lộ trình GDPT 2018 &amp; Luyện thi THPT 2025</strong><br />
    Hệ thống EdTech Full-stack xây dựng với Next.js 15, React 19, Three.js, KaTeX, Prisma 6 &amp; PostgreSQL 16 — tích hợp Khóa phiên 1 thiết bị (Single-Device Session Lock), Giám thị thi trực tuyến (Live Proctoring), Gia sư AI Socratic và chuẩn Model Context Protocol (MCP).
  </p>

  <p>
    <a href="https://chem-verse-vn.vercel.app">
      <img src="https://img.shields.io/badge/Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo" />
    </a>
    <a href="https://github.com/giakiet22102006/ChemVerseVN/actions/workflows/ci.yml">
      <img src="https://img.shields.io/github/actions/workflow/status/giakiet22102006/ChemVerseVN/ci.yml?branch=main&style=for-the-badge&logo=githubactions&logoColor=white&label=CI%2FCD" alt="Trạng thái CI/CD" />
    </a>
    <a href="./tests">
      <img src="https://img.shields.io/badge/Automated_Tests-102%2B_Passed-16A34A?style=for-the-badge&logo=node.js&logoColor=white" alt="102+ Automated Tests" />
    </a>
    <a href="https://chem-verse-vn.vercel.app/docs">
      <img src="https://img.shields.io/badge/MCP_%26_OpenAPI-3.1_Ready-2563EB?style=for-the-badge&logo=openapiinitiative&logoColor=white" alt="MCP và OpenAPI 3.1" />
    </a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Next.js-15.5-000000?style=flat-square&logo=next.js&logoColor=white" alt="Next.js 15" />
    <img src="https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.8" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/Prisma-6.6-2D3748?style=flat-square&logo=prisma&logoColor=white" alt="Prisma 6" />
    <img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL 16" />
    <img src="https://img.shields.io/badge/Three.js-WebGL_3D-000000?style=flat-square&logo=threedotjs&logoColor=white" alt="Three.js" />
    <img src="https://img.shields.io/badge/Gemini_AI-Socratic_Tutor-8E75B2?style=flat-square&logo=googlegemini&logoColor=white" alt="Gemini AI" />
    <img src="https://img.shields.io/badge/Docker-Standalone-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker" />
    <a href="./LICENSE">
      <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="Giấy phép MIT" />
    </a>
  </p>

  <p>
    <a href="#giao-diện-thực-tế">Giao diện</a> •
    <a href="#tính-năng-cốt-lõi">Tính năng</a> •
    <a href="#kiến-trúc-hệ-thống">Kiến trúc</a> •
    <a href="#điểm-nhấn-kỹ-thuật--bảo-mật">Bảo mật &amp; SRE</a> •
    <a href="#sẵn-sàng-cho-ai-agent-mcp-rest-v1--cli">MCP &amp; CLI</a> •
    <a href="#hướng-dẫn-chạy-dự-án">Cài đặt</a> •
    <a href="#cấu-trúc-thư-mục">Cấu trúc</a>
  </p>
</div>

---

> [!IMPORTANT]
> **Dành cho Hội đồng đánh giá & Nhà tuyển dụng (Technical Reviewers):**
> Bắt đầu với [**Hướng dẫn Review nhanh 10 phút (`docs/REVIEWER_GUIDE.md`)**](./docs/REVIEWER_GUIDE.md) để xem tổng quan kiến trúc 3 cổng riêng biệt, luồng Single-Device Session Lock + SSE Kick-out và cơ chế chấm thi THPT 2025.
> Tài liệu kỹ thuật chuyên sâu: [**Quyết định Kiến trúc (10 ADRs)**](./docs/DECISIONS.md) · [**Đặc tả Hệ thống (16 Models / 58 APIs)**](./docs/SPECIFICATIONS.md) · [**Hệ thống Thiết kế (`Vibrant Lab Studio`)**](./docs/DESIGN.md) · [**Chính sách Bảo mật**](./SECURITY.md) · [**Đặc tả AI Agent (`/llms.txt`)**](./public/llms.txt).

---

## Giao diện thực tế

Chụp trực tiếp từ bản triển khai production tại [`https://chem-verse-vn.vercel.app`](https://chem-verse-vn.vercel.app) (khung hình desktop `1440×900`):

<table>
  <tr>
    <td width="50%">
      <a href="https://chem-verse-vn.vercel.app">
        <img src="./docs/screenshots/01-homepage.png" alt="Trang chủ ChemVerse VN & Mô hình Benzene 3D" />
      </a>
      <br />
      <sub><strong>Trang chủ &amp; Sân khấu 3D Hero</strong> — Hệ thống thiết kế <em>Vibrant Lab Studio</em>, mô hình phân tử Benzene (C₆H₆) WebGL tương tác và bảng chuyển đổi phòng thí nghiệm trực tiếp.</sub>
    </td>
    <td width="50%">
      <a href="https://chem-verse-vn.vercel.app/student/molecular-3d">
        <img src="./docs/screenshots/02-molecular-3d.png" alt="Phòng thí nghiệm Phân tử 3D & VSEPR" />
      </a>
      <br />
      <sub><strong>Phòng thí nghiệm Phân tử 3D (Mở cho khách)</strong> — 58 hợp chất Hóa THPT với chế độ Ball-and-Stick / Space-Filling và phân tích hình học VSEPR, góc liên kết, độ phân cực.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <a href="https://chem-verse-vn.vercel.app/tools/periodic-table">
        <img src="./docs/screenshots/03-periodic-table.png" alt="Bảng Tuần Hoàn 118 Nguyên tố chuẩn IUPAC" />
      </a>
      <br />
      <sub><strong>Bảng Tuần Hoàn 118 Nguyên tố chuẩn IUPAC</strong> — Nguyên tử khối, độ âm điện, cấu hình electron, bộ lọc trạng thái vật lý và phát âm tiếng Anh chuẩn IUPAC qua Web Speech API.</sub>
    </td>
    <td width="50%">
      <a href="https://chem-verse-vn.vercel.app/tools/chem-reference">
        <img src="./docs/screenshots/04-chem-reference.png" alt="Bảng Tính Tan, Màu Kết Tủa & Pin Điện Hóa" />
      </a>
      <br />
      <sub><strong>Tra cứu Tính tan &amp; Điện hóa</strong> — Ma trận cation–anion kết tủa kèm phương trình ion rút gọn hiển thị bằng KaTeX và mô phỏng sức điện động Pin Galvani.</sub>
    </td>
  </tr>
</table>

---

## Tính năng cốt lõi

### 1. Bám sát Chương trình GDPT 2018 & Cấu trúc Đề thi THPT 2025
- **Động cơ chấm thi THPT 2025 đủ 3 phần (`src/lib/exam-grading.ts`):**
  - **Phần I (`MULTIPLE_CHOICE`):** 18 câu trắc nghiệm × `0.25` điểm (tối đa `4.5` điểm).
  - **Phần II (`TRUE_FALSE_GROUP`):** 4 câu Đúng/Sai (`a, b, c, d`) chấm lũy tiến đúng quy chế Bộ GD&ĐT (`1 ý → 0.1`, `2 ý → 0.25`, `3 ý → 0.5`, `4 ý → 1.0` điểm; tối đa `4.0` điểm) kèm bộ **Phát hiện Bẫy từ khóa (Trap Detector)**.
  - **Phần III (`SHORT_ANSWER`):** 6 câu trả lời ngắn dạng số (`1.5` điểm), tự động chấp nhận cả dấu phẩy (`,`) và dấu chấm (`.`) theo quy ước làm tròn.
- **Danh pháp IUPAC & KaTeX (`mhchem`):** Chuẩn hóa 100% từ danh pháp cũ (*Natri → Sodium, Sắt → Iron, Axit → Acid*) trên cả 3 bộ sách giáo khoa (`KNTT`, `CTST`, `CD`) từ lớp 10 đến lớp 12.
- **Cân bằng Oxi hóa – Khử chính xác bằng Số hữu tỉ (`src/lib/chem-redox/`):** Khử Gauss sử dụng phân số chính xác `Fraction` (triệt tiêu sai số dấu phẩy động IEEE-754).

### 2. Kiến trúc 3 Cổng độc lập + Bộ Công cụ Hóa học mở (41 Trang, 53 API Routes)
- **Cổng Học sinh (`/student/*`):** Lộ trình học theo SGK, phòng thi THPT 2025 bấm giờ 50 phút, Phòng thí nghiệm Chuẩn độ ảo (Virtual Titration Lab), Mô hình Phân tử 3D, Chuỗi phản ứng, Đấu trường ChemBattle, Lớp học trực tuyến và Gia sư AI Socratic.
- **Cổng Giáo viên (`/teacher/*`):** Đăng ký kiểm soát qua mã mời (`TEACHER_INVITE_CODE`) hoặc do Quản trị viên cấp quyền; quản lý lớp học, nhập danh sách học sinh hàng loạt bằng CSV, Trình phân tích đề thông minh `.docx`/`.pdf` (`mammoth` + `pdf-parse`), Tạo đề bằng AI, Phân tích lỗ hổng kiến thức & lỗi sai điển hình, và bảng điều khiển **Giám thị thi trực tuyến (Live Proctoring)**.
- **Cổng Quản trị (`/admin-portal/*`):** Quản trị người dùng, **chỉnh sửa giáo trình & bài học GDPT 2018 dành riêng cho `ADMIN`**, kiểm duyệt ngân hàng đề thi, giám sát lớp học và nhật ký bảo mật / đăng nhập đồng thời theo thời gian thực.

### 3. Gia sư AI Socratic & Giám thị Thi trực tuyến
- **Phương pháp Socratic (`@google/genai` — `gemini-2.5-flash` / `gemini-2.5-flash-lite`):** Dẫn dắt học sinh tự tư duy qua 4 Định luật Bảo toàn cốt lõi (*Khối lượng, Mol/Nguyên tố, Điện tích, Electron*) kèm ngữ cảnh trang học xác thực từ server và tool calling cô lập chặt theo quyền (`STUDENT` vs `TEACHER`).
- **Giám thị trực tiếp (`LiveProctorSession`):** Theo dõi chuyển tab, điểm liêm chính (`0–100`), trạng thái camera và lệnh can thiệp tức thì của giáo viên (`WARNING` / `FORCE_SUBMIT`), tự động đẩy ảnh chụp giám sát lên Vercel Blob Storage.

---

## Kiến trúc hệ thống

```mermaid
flowchart LR
  Client["Trình duyệt (Desktop / Mobile)<br/>Next.js 15 RSC + Three.js + KaTeX"]
  Agent["AI Agents & CLI Chính thức<br/>npx chemverse-vn / MCP Client"]

  subgraph Edge["Edge Middleware (src/middleware.ts)"]
    CSP["Nonce CSP 128-bit mỗi request"]
    RateLimit["Rate Limiter phân tán<br/>Upstash Redis REST / Memory Fallback"]
    EdgeAuth["WebCrypto HS256 JWT +<br/>Cô lập 3 Cổng theo Role"]
    Negotiation["Markdown Negotiation &<br/>Rewrite /.well-known/mcp"]
  end

  subgraph App["Next.js 15 App Router (41 Trang · 58 API Routes)"]
    Portals["Học sinh · Giáo viên · Quản trị · Công cụ mở"]
    Engines["Chấm thi THPT · Cân bằng Redox · Smart Parser · AI Socratic"]
    Session["Khóa phiên 1 thiết bị + SSE Kick-out Stream"]
  end

  DB[("PostgreSQL 16 + Prisma 6<br/>16 Models · 6 Enums")]
  Redis[("Upstash Redis REST<br/>Rate Limit & Thu hồi phiên")]
  Blob[("Vercel Blob Storage<br/>Ảnh chụp Giám thị")]
  Obs["Sentry HTTP Envelope<br/>(Zero-SDK + Ẩn bí mật tự động)"]

  Client --> Edge
  Agent --> Edge
  Edge --> App
  App --> DB
  Session --> Redis
  Engines --> Blob
  App --> Obs
```

---

## Điểm nhấn Kỹ thuật & Bảo mật

| Lĩnh vực | Giải pháp triển khai | File mã nguồn tiêu biểu |
| --- | --- | --- |
| **Khóa phiên 1 thiết bị (Single-Device Lock)** | Xác thực WebCrypto HS256 tại Edge + đối chiếu `activeSessionId` trong DB + phát tín hiệu đẩy phiên cũ đa instance qua SSE & Upstash Redis REST + link **Khóa khẩn cấp tài khoản** 1 chạm. | [`src/lib/auth-shared.ts`](./src/lib/auth-shared.ts), [`src/lib/session-guard.ts`](./src/lib/session-guard.ts), [`src/lib/redis.ts`](./src/lib/redis.ts) |
| **Bảo vệ OTP, RBAC & Mã mời Giáo viên** | Mã OTP 6 số sinh ngẫu nhiên mật mã (`crypto.randomInt`), lưu hash SHA-256, so sánh chống timing attack (`crypto.timingSafeEqual`), TTL 5 phút, giới hạn 5 lần thử, băm mật khẩu bằng `bcryptjs`, mã mời `TEACHER_INVITE_CODE` và phân quyền sửa giáo trình chỉ dành cho `ADMIN`. | [`src/lib/auth.ts`](./src/lib/auth.ts), [`src/app/api/auth/`](./src/app/api/auth) |
| **Per-Request Nonce CSP & Security Headers** | Sinh Nonce 128-bit mới cho từng HTML request (`script-src 'self' 'nonce-...' 'strict-dynamic'`), API CSP siêu chặt (`default-src 'none'`), HSTS, `Permissions-Policy`. | [`src/middleware.ts`](./src/middleware.ts), [`next.config.ts`](./next.config.ts) |
| **Cloud Primitives Không phụ thuộc SDK nặng** | Dùng `fetch` thuần + `AbortSignal.timeout` gọi Upstash Redis `/pipeline` (fail-open với bounded `Map`), Vercel Blob REST `PUT` (chặn dung lượng 200 KB trước khi cấp phát buffer), và Sentry HTTP Envelope tự lọc đệ quy thông tin nhạy cảm. | [`src/lib/redis.ts`](./src/lib/redis.ts), [`src/lib/proctor-storage.ts`](./src/lib/proctor-storage.ts), [`src/lib/observability.ts`](./src/lib/observability.ts) |
| **Kiểm thử Tự động & CI/CD** | Pipeline GitHub Actions chạy đủ `prisma generate`, `tsc --noEmit`, `eslint`, **102+ test case qua 25+ bộ kiểm thử** (mock hoàn toàn DB), và `next build` bản production. | [`.github/workflows/ci.yml`](./.github/workflows/ci.yml), [`tests/`](./tests) |

---

## Sẵn sàng cho AI Agent (MCP, REST v1 & CLI)

ChemVerse VN cung cấp tri thức Hóa học chuẩn máy đọc trực tiếp cho các coding agent (Claude, Gemini, Cursor) và công cụ dòng lệnh:

- **CLI chính thức (`bin/chemverse.js`):**
  ```bash
  npx chemverse-vn element Fe
  npx chemverse-vn solubility Ba2+ SO42-
  npx chemverse-vn exam-2025
  npx chemverse-vn mcp
  ```
- **Model Context Protocol (Streamable HTTP / JSON-RPC 2.0):**
  - Endpoint: `https://chem-verse-vn.vercel.app/.well-known/mcp` (hoặc `/api/v1/mcp`)
  - **Tools:** `search_chemical_element`, `check_solubility`, `get_exam_structure_2025`, `balance_redox_reaction`
  - **Resources:** `chemverse://elements/periodic-table`, `chemverse://data/solubility-rules`, `chemverse://curriculum/exam-matrix-2025`, `chemverse://guides/when-to-use`
- **Versioned REST API v1 & Chuẩn Web hiện đại:**
  - `GET /api/v1/elements?query=Fe` · `GET /api/v1/solubility?cation=Ag%2B&anion=Cl-` · `GET /api/v1/exam-structure`
  - Đặc tả OpenAPI 3.1: [`/openapi.json`](./public/openapi.json) · Hướng dẫn Agent: [`/llms.txt`](./public/llms.txt) · Đàm phán Markdown qua `Accept: text/markdown` · Lỗi chuẩn RFC 9457 `application/problem+json`.

---

## Hướng dẫn chạy dự án

### Cách 1: Docker Compose (Khuyên dùng để đánh giá nhanh tại máy)

Yêu cầu cài sẵn Docker Desktop / Docker Engine kèm Compose v2:

```bash
git clone https://github.com/giakiet22102006/ChemVerseVN.git
cd ChemVerseVN
cp .env.example .env
docker compose up -d --build
```

Container Next.js standalone sẽ chạy tại `http://localhost:3000` (endpoint kiểm tra sức khỏe `GET /api/health`) kết nối tới `postgres:16-alpine`.

Để áp dụng Prisma migrations và nạp dữ liệu mẫu trên **CSDL Docker cục bộ mới tạo** (*tuyệt đối không chạy `db:seed` trên CSDL production vì script sẽ xóa dữ liệu các bảng*):

```bash
docker compose exec app npx prisma migrate deploy
docker compose exec app npm run db:seed
```

### Cách 2: Chạy phát triển bằng Node.js cục bộ

Yêu cầu **Node.js 20+** (khuyến nghị **22 LTS**) và PostgreSQL 16 đang chạy:

```bash
git clone https://github.com/giakiet22102006/ChemVerseVN.git
cd ChemVerseVN
npm ci
cp .env.example .env
# Điền DATABASE_URL cục bộ, JWT_SECRET (tối thiểu 32 ký tự) và tùy chọn TEACHER_INVITE_CODE vào .env
npx prisma generate
npx prisma migrate deploy
npm run dev
```

### Các lệnh kiểm tra chất lượng mã nguồn

```bash
npx tsc --noEmit     # Kiểm tra kiểu TypeScript nghiêm ngặt
npm run lint         # Kiểm tra ESLint trên src/ và tests/
npm run test         # Chạy 102+ test tự động qua 25+ bộ kiểm thử
npm run build        # Sinh Prisma Client + build Next.js standalone production
```

---

## Cấu trúc thư mục

```text
ChemVerseVN/
├── .github/
│   ├── ISSUE_TEMPLATE/        # Biểu mẫu báo lỗi & đề xuất tính năng
│   ├── workflows/ci.yml       # Pipeline CI: Typecheck, Lint, Test & Build
│   ├── dependabot.yml         # Tự động cập nhật dependencies & Docker hàng tháng
│   └── pull_request_template.md
├── bin/
│   └── chemverse.js           # Công cụ CLI chính thức (`npx chemverse-vn`)
├── docs/
│   ├── screenshots/           # Ảnh chụp giao diện production thực tế (1440x900)
│   ├── DECISIONS.md           # 10 Quyết định Kiến trúc (ADRs)
│   ├── DESIGN.md              # Hệ thống thiết kế "Vibrant Lab Studio"
│   ├── REVIEWER_GUIDE.md      # Hướng dẫn review nhanh 10 phút & sơ đồ luồng
│   └── SPECIFICATIONS.md      # Đặc tả 16 Prisma models, 58 APIs, MCP & biến môi trường
├── prisma/
│   ├── migrations/            # Lịch sử migration SQL cho PostgreSQL
│   ├── schema.prisma          # 16 models & 6 enums (GDPT 2018 + Giám thị + AI)
│   └── seed.ts                # Script nạp dữ liệu mẫu cho môi trường cục bộ
├── public/
│   ├── llms.txt & llms-full.txt
│   ├── logo.svg & robots.txt
│   └── openapi.json           # Đặc tả OpenAPI 3.1 chuẩn máy đọc
├── scripts/
│   └── create-admin.ts        # Script CLI khởi tạo tài khoản Quản trị viên
├── src/
│   ├── app/                   # 41 trang & 58 API route handlers (Student/Teacher/Admin/v1)
│   ├── components/            # BrandLogo, BrandSplash, 3D viewers, Exam UI, Proctoring UI
│   ├── lib/                   # Auth, Redis, Proctoring Blob, Grading, Redox, AI Tools, Observability
│   ├── instrumentation.ts     # Hook bắt lỗi server Next.js 15 gửi Sentry Envelope
│   └── middleware.ts          # Edge Nonce CSP, rate limit phân tán, RBAC, Markdown negotiation
├── tests/                     # 13+ file kiểm thử (25+ suites, 102+ test cases)
├── Dockerfile                 # Multi-stage node:22-alpine non-root standalone build
├── docker-compose.yml         # Stack PostgreSQL 16 + Next.js production
├── LICENSE                    # Giấy phép MIT
└── SECURITY.md                # Tổng quan phòng thủ chiều sâu & quy trình báo cáo lỗ hổng
```

---

## Lộ trình phát triển

- [x] **Giai đoạn 1 — Nền tảng EdTech & Bảo mật cốt lõi:** Phân quyền 3 cổng RBAC, động cơ chấm thi THPT 2025 đủ 3 phần, Phòng phân tử 3D, Phòng thí nghiệm ảo, Bảng tuần hoàn 118 nguyên tố, Khóa phiên 1 thiết bị + SSE Kick-out, Agent Readiness (MCP/OpenAPI/CLI).
- [x] **Giai đoạn 2 — Gia cố Production & Giao diện Vibrant Lab Studio:** Prisma migrations có kiểm soát phiên bản, Rate Limit & Thu hồi phiên phân tán bằng Upstash Redis REST, Lưu ảnh giám thị lên Vercel Blob, Nhập học sinh bằng CSV, Giám sát lỗi Sentry Zero-SDK, Cấu hình tên miền email trường học, Bộ nhận diện Hex-Flask thống nhất & tối ưu GPU cho BrandSplash.
- [ ] **Giai đoạn 3 — Mở rộng Quy mô Trường học & Mô phỏng Chuyên sâu:** Bộ test hồi quy E2E bằng Playwright trong CI, Tự động lưu bài thi chống mất mạng (PWA Offline Autosave), Mô phỏng cơ chế phản ứng hữu cơ 3D mở rộng, và Xuất bảng điểm/chứng nhận PDF & Excel.

---

## Giấy phép

Phát hành theo [Giấy phép MIT](./LICENSE) — Bản quyền © 2026 Nguyễn Gia Kiệt.
