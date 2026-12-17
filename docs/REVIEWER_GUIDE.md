# Hướng Dẫn Đánh Giá Dự Án (Reviewer Guide) — ChemVerse VN

Tài liệu này giúp nhà tuyển dụng, Tech Lead hoặc kỹ sư kiểm duyệt nắm trọn kiến trúc, các điểm nhấn kỹ thuật (giáo dục THPT 2025, 3D WebGL, bảo mật phiên đơn thiết bị, AI Socratic, MCP/OpenAPI) và chạy thử **ChemVerse VN** trong chưa đầy 10 phút.

---

## 1. Trải Nghiệm Nhanh Trong 1 Phút

### Cách A — Xem bản Live Production (Không cần cài đặt)
- **Landing & Hero 3D:** [https://chem-verse-vn.vercel.app](https://chem-verse-vn.vercel.app)
- **Xưởng Phân tử 3D (Mở công khai cho khách):** [https://chem-verse-vn.vercel.app/student/molecular-3d](https://chem-verse-vn.vercel.app/student/molecular-3d)
- **Bảng Tuần Hoàn 118 Nguyên Tố:** [https://chem-verse-vn.vercel.app/tools/periodic-table](https://chem-verse-vn.vercel.app/tools/periodic-table)
- **Bảng Tính Tan & Dãy Điện Hóa:** [https://chem-verse-vn.vercel.app/tools/chem-reference](https://chem-verse-vn.vercel.app/tools/chem-reference)
- **Developer Portal, OpenAPI 3.1 & MCP:** [https://chem-verse-vn.vercel.app/docs](https://chem-verse-vn.vercel.app/docs)

### Cách B — Chạy Local bằng Docker Compose (PostgreSQL 16 + Migrate + Next.js Standalone)
```bash
git clone https://github.com/giakietdev/ChemVerseVN.git
cd ChemVerseVN
cp .env.example .env
# Khởi chạy PostgreSQL 16, tự động chạy dịch vụ `migrate` (`prisma migrate deploy`), sau đó bật `app`:
docker compose up -d --build
```
- Ứng dụng chạy tại `http://localhost:3000`, healthcheck tại `http://localhost:3000/api/health`.
- Chạy lại migration thủ công (khi cần) hoặc seed dữ liệu mẫu qua profile opt-in (chỉ trên DB local mới tạo — **không chạy trên DB production**):
  ```bash
  docker compose exec app npx prisma migrate deploy
  docker compose --profile seed run --rm seed
  ```

---

## 2. Kiến Trúc 3 Cổng & 64 API Route Handlers

```mermaid
flowchart TB
  Browser["Trình duyệt (Desktop / Mobile)<br/>Vibrant Lab Studio UI + Three.js + KaTeX"]
  Agent["AI Agents & Local SSOT CLI<br/>npm run cli / Claude / Cursor"]

  subgraph Edge["Next.js 15 Edge Middleware (src/middleware.ts)"]
    CSP["Per-Request 128-bit Nonce CSP"]
    RL["Distributed Rate Limiter<br/>Upstash Redis REST / Memory Fallback"]
    RBAC["WebCrypto HS256 JWT &<br/>3-Portal Route Isolation"]
    MD["Markdown Content Negotiation<br/>(Accept: text/markdown) + MCP Rewrite"]
  end

  subgraph Portals["3 Cổng Nghiệp Vụ & Công Cụ Công Khai (43+ Pages)"]
    Public["Public Tools<br/>/, /student/molecular-3d, /tools/*, /docs"]
    Student["Student Portal (/student/*)<br/>13 Topics, 4 THPT 2025 Exams, DB Gamification, Virtual Lab, AI Tutor"]
    Teacher["Teacher Portal (/teacher/*)<br/>Classrooms, Exam Upload/AI Gen, Live Proctoring, Analytics"]
    Admin["Admin Portal (/admin-portal/*)<br/>Users, Curriculum CMS, Contact Inbox, Exams, Security Logs"]
  end

  subgraph Core["64 API Route Handlers & Domain Engines"]
    Auth["Auth + Single-Device Lock + SSE Stream"]
    Grading["THPT 2025 3-Part Grading, DB Gamification & Misconception Engine"]
    Proctor["Live Proctor Storage (Vercel Blob / 80KB Fallback)"]
    AI["Gemini Socratic Tutor & Smart DOCX/PDF Exam Parser"]
    MCP["Public REST API v1 + Real MCP JSON-RPC 2.0 (154-pair & Redox)"]
  end

  DB[("PostgreSQL 16 + Prisma 6<br/>19 Models / 7 Enums")]
  Redis[("Upstash Redis REST<br/>Rate Limit & Revocation")]
  Blob[("Vercel Blob Storage<br/>Proctor Snapshots")]

  Browser --> Edge
  Agent --> Edge
  Edge --> Portals
  Portals --> Core
  Auth --> DB
  Auth --> Redis
  Grading --> DB
  Proctor --> DB
  Proctor --> Blob
  AI --> DB
  MCP --> Core
```

---

## 3. Luồng Trọng Tâm: Khóa Phiên Đơn Thiết Bị & Giám Sát Phòng Thi

### 3.1. Single-Device Session Lock + Cross-Lambda SSE Kick-out
Mỗi tài khoản chỉ duy trì **1 phiên hoạt động duy nhất** (`User.activeSessionId`). Khi thiết bị B đăng nhập, thiết bị A bị đá ngay lập tức mà không chờ JWT hết hạn:

```mermaid
sequenceDiagram
  autonumber
  participant DevA as Thiết bị A (Đang mở bài thi)
  participant SSE as /api/auth/session/stream (SSE)
  participant API as /api/auth/login
  participant DB as PostgreSQL (User & SessionLog)
  participant Redis as Upstash Redis REST
  participant DevB as Thiết bị B (Đăng nhập mới)

  DevA->>SSE: Mở kết nối SSE kèm cookie chemverse_session (sessionId = S1)
  DevB->>API: POST /api/auth/login (email + password)
  API->>DB: Kiểm tra mật khẩu (bcrypt) + tạo sessionId = S2
  API->>DB: Cập nhật User.activeSessionId = S2, đánh dấu S1 = REVOKED_BY_NEW_DEVICE
  API->>Redis: recordDistributedSessionRevocation(userId, exceptSessionId=S2)
  API-->>DevB: Set-Cookie chemverse_session (S2) + gửi Email cảnh báo + link /auth/emergency-lock
  SSE->>Redis: checkDistributedSessionRevocation(userId, S1)
  SSE-->>DevA: Event session_revoked (kèm tên thiết bị B, trình duyệt, IP, thời gian)
  DevA->>DevA: Hiển thị modal cảnh báo bảo mật & tự động đăng xuất
```

### 3.2. Ma Trận Chấm Điểm Chuẩn Đề Thi THPT 2025 (`src/lib/exam-grading.ts`)
- **Phần I (18 câu trắc nghiệm 4 lựa chọn):** `0.25đ / câu` → tối đa `4.5đ`.
- **Phần II (4 câu Đúng/Sai chùm 4 mệnh đề a/b/c/d):** chấm lũy tiến chính xác theo quy chế Bộ GD&ĐT (`1 ý = 0.1đ`, `2 ý = 0.25đ`, `3 ý = 0.5đ`, `4 ý = 1.0đ`) → tối đa `4.0đ`, kèm bộ phát hiện từ khóa bẫy (`TrapDetector`).
- **Phần III (6 câu trả lời ngắn điền số):** `0.25đ / câu` → tối đa `1.5đ`, tự chuẩn hóa cả dấu chấm (`.`) và dấu phẩy (`,`) thập phân Việt Nam theo `shortAnswerTolerance`.

---

## 4. Checklist Đọc Mã Nguồn Trong 10 Phút

| Thứ tự | Mục tiêu kiểm duyệt | File cần mở | Điểm cần chú ý |
| :---: | --- | --- | --- |
| 1 | **Edge Security, Nonce CSP & Agent Readiness** | [`src/middleware.ts`](../src/middleware.ts) | Per-request 128-bit nonce CSP, rate limit phân tán, `Accept: text/markdown`, rewrite `/.well-known/mcp`. |
| 2 | **WebCrypto Auth & Single-Device Guard** | [`src/lib/auth-shared.ts`](../src/lib/auth-shared.ts), [`src/lib/session-guard.ts`](../src/lib/session-guard.ts) | Tách riêng WebCrypto Edge verifier không kéo Node `crypto`, đối chiếu `sessionId === activeSessionId`. |
| 3 | **Distributed Redis Fail-Open** | [`src/lib/redis.ts`](../src/lib/redis.ts) | Zero-SDK Upstash REST `/pipeline`, timeout `2500ms`, bounded in-memory Map fallback chống OOM. |
| 4 | **THPT 2025 Grading Engine** | [`src/lib/exam-grading.ts`](../src/lib/exam-grading.ts) | Chấm lũy tiến Phần II, tolerance Phần III, phân tích lỗ hổng kiến thức (`misconceptionAnalysis`). |
| 5 | **Proctoring Offload & Pre-Allocation Cap** | [`src/lib/proctor-storage.ts`](../src/lib/proctor-storage.ts) | Tính kích thước decoded Base64 trước khi cấp phát `Buffer`, trần `200 KB`, đẩy Vercel Blob REST PUT. |
| 6 | **Observability & Secret Scrubbing** | [`src/lib/observability.ts`](../src/lib/observability.ts), [`src/instrumentation.ts`](../src/instrumentation.ts) | Sentry HTTP Envelope không cần SDK nặng, lọc nhạy cảm đệ quy tối đa độ sâu 8. |
| 7 | **Design System & 3D Motion** | [`docs/DESIGN.md`](./DESIGN.md), [`src/components/motion/BrandSplash.tsx`](../src/components/motion/BrandSplash.tsx) | Hệ thống token "Vibrant Lab Studio", tách tải GPU giữa BrandSplash và Three.js Hero. |
| 8 | **Automated Test Suite (150+ Tests)** | [`tests/`](../tests/) | Chạy `npm test` kiểm chứng auth, grading, redox matrix, CSV import, proctoring, Redis, MCP & local SSOT CLI (`npm run cli -- element Au`). |

---

## 5. Tài Liệu Liên Quan

- [Quyết định Kiến trúc (ADRs)](./DECISIONS.md) — Giải thích *tại sao* chọn từng giải pháp kỹ thuật và các đánh đổi.
- [Đặc tả Kỹ thuật Hệ thống](./SPECIFICATIONS.md) — Chi tiết 19 Prisma Models, 64 API Routes, MCP Tools, Local SSOT CLI và biến môi trường.
- [Hệ thống Thiết kế Vibrant Lab Studio](./DESIGN.md) — Bảng màu, typography `Be Vietnam Pro` + `JetBrains Mono`, motion tokens.
- [Chính sách Bảo mật](../SECURITY.md) — Mô hình phòng thủ nhiều tầng và quy trình báo cáo lỗ hổng.
