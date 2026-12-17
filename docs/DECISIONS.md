# Architectural Decision Records (ADRs) — ChemVerse VN

Tài liệu này ghi nhận **10 quyết định kiến trúc cốt lõi** của nền tảng **ChemVerse VN**, nêu rõ bối cảnh bài toán, lựa chọn đã chốt, phương án thay thế bị loại bỏ và đánh đổi kỹ thuật (trade-offs) thực tế.

---

## Mục lục ADRs

| ID | Quyết định | Trạng thái | Tệp nguồn tiêu biểu |
| --- | --- | --- | --- |
| [ADR-001](#adr-001-tách-webcrypto-edge-jwt-verifier-khỏi-nodejs-crypto--khóa-phiên-đơn-thiết-bị) | Tách WebCrypto Edge JWT Verifier + Khóa phiên đơn thiết bị (`activeSessionId`) | Accepted | `src/lib/auth-shared.ts`, `src/lib/session-guard.ts` |
| [ADR-002](#adr-002-upstash-redis-rest-zero-sdk-với-bounded-in-memory-fail-open-fallback) | Upstash Redis REST Zero-SDK + Bounded In-Memory Fail-Open Fallback | Accepted | `src/lib/redis.ts`, `src/middleware.ts` |
| [ADR-003](#adr-003-per-request-128-bit-nonce-csp-tại-edge-middleware) | Per-Request 128-bit Nonce CSP tại Edge Middleware | Accepted | `src/middleware.ts`, `next.config.ts` |
| [ADR-004](#adr-004-bộ-chấm-điểm-server-side-chuẩn-thpt-2025--cân-bằng-phản-ứng-bằng-ma-trận-phân-số) | Bộ chấm điểm Server-side chuẩn THPT 2025 & Cân bằng oxi hóa–khử bằng Ma trận phân số | Accepted | `src/lib/exam-grading.ts`, `src/lib/chem-redox/` |
| [ADR-005](#adr-005-đẩy-ảnh-giám-sát-phòng-thi-ra-vercel-blob-rest-kèm-pre-allocation-byte-cap) | Đẩy ảnh giám sát phòng thi ra Vercel Blob REST kèm Pre-Allocation Byte Cap | Accepted | `src/lib/proctor-storage.ts`, `src/app/api/classrooms/[id]/proctoring/route.ts` |
| [ADR-006](#adr-006-gia-sư-ai-socratic-tầng-34-với-xác-minh-ngữ-cảnh-server-side--phân-tách-role-tool) | Gia sư AI Socratic với Xác minh ngữ cảnh Server-side & Phân tách Role Tool | Accepted | `src/app/api/student/ai-tutor/route.ts`, `src/lib/ai-tools/` |
| [ADR-007](#adr-007-zero-dependency-sentry-http-envelope--recursive-secret-scrubbing) | Zero-Dependency Sentry HTTP Envelope & Recursive Secret Scrubbing | Accepted | `src/lib/observability.ts`, `src/instrumentation.ts` |
| [ADR-008](#adr-008-agent-readiness-mcp-json-rpc-20-openapi-31-markdown-negotiation--local-ssot-cli) | Agent Readiness: MCP JSON-RPC 2.0, OpenAPI 3.1, Markdown Negotiation & Local SSOT CLI | Accepted | `src/lib/mcp-shared.ts`, `src/lib/cli-runner.ts`, `bin/chemverse.js`, `public/llms.txt` |
| [ADR-009](#adr-009-tách-tải-gpu-giữa-brandsplash-và-threejs-hero--tối-ưu-lcp) | Tách tải GPU giữa BrandSplash và Three.js Hero Canvas | Accepted | `src/components/motion/BrandSplash.tsx`, `src/components/motion/HeroMolecule3D.tsx` |
| [ADR-010](#adr-010-design-system-vibrant-lab-studio-sáng-sủa--hệ-thống-nhận-diện-hex-flask-đồng-bộ) | Design System "Vibrant Lab Studio" & Hệ thống nhận diện Hex-Flask đồng bộ Satori | Accepted | `docs/DESIGN.md`, `src/components/BrandLogo.tsx`, `src/app/icon.tsx` |

---

## ADR-001: Tách WebCrypto Edge JWT Verifier khỏi Node.js `crypto` + Khóa phiên đơn thiết bị

- **Bối cảnh:** Next.js 15 Edge Middleware không hỗ trợ toàn bộ module `node:crypto` hoặc `PrismaClient`, nhưng lại cần chặn sớm request chưa đăng nhập/sai cổng ở tầng biên. Đồng thời, thi trực tuyến THPT đòi hỏi mỗi tài khoản chỉ giữ đúng 1 thiết bị hoạt động để chống chia sẻ tài khoản làm bài hộ.
- **Quyết định:**
  1. Tách hàm xác thực HS256 JWT bằng chuẩn WebCrypto thuần (`crypto.subtle`) vào `src/lib/auth-shared.ts` dành riêng cho Edge Middleware; tầng Node.js API sử dụng `jose` (`src/lib/auth.ts`) + đối chiếu `token.sessionId === user.activeSessionId` trực tiếp trên PostgreSQL (`src/lib/session-guard.ts`).
  2. Khi có thiết bị mới đăng nhập, phiên cũ được ghi nhận thu hồi vào `SessionLog` và Upstash Redis (`recordDistributedSessionRevocation`) để SSE (`/api/auth/session/stream`) đá phiên cũ tức thì.
- **Phương án bị loại:** JWT stateless hoàn toàn (không thể thu hồi tức thì khi bị lộ hoặc đăng nhập chéo thiết bị) hoặc gọi HTTP nội bộ từ Middleware vào API để hỏi DB (tăng độ trễ mọi request).
- **Đánh đổi:**
  - *Ưu điểm:* Edge bundle siêu nhẹ không kéo Node polyfill; phòng thi chống đăng nhập đồng thời triệt để; hỗ trợ khóa khẩn cấp 1 chạm qua link email.
  - *Nhược điểm:* Mỗi API route nhạy cảm cần 1 truy vấn nhẹ `prisma.user.findUnique` (đã có chỉ mục khóa chính `id`).

---

## ADR-002: Upstash Redis REST Zero-SDK với Bounded In-Memory Fail-Open Fallback

- **Bối cảnh:** Trên môi trường Serverless (Vercel), các instance chạy độc lập nên rate limit hoặc SSE session revocation lưu trong RAM cục bộ sẽ không đồng bộ giữa các Lambda. Tuy nhiên, nếu dùng TCP Redis truyền thống sẽ gặp giới hạn connection pool và lỗi trên Edge Runtime; còn nếu fail-closed thì sự cố mạng Redis sẽ làm gián đoạn kỳ thi của cả trường.
- **Quyết định:** Xây dựng client Upstash Redis REST thuần bằng `fetch` + `AbortSignal.timeout(2500)` trong `src/lib/redis.ts` (`/pipeline`), kết hợp cơ chế **fail-open** tự động chuyển sang `Map` cục bộ có giới hạn trần (`MAX_MEMORY_RATE_LIMIT_BUCKETS = 2000`, `MAX_MEMORY_REVOCATION_ENTRIES = 1000`, dọn FIFO + hết hạn).
- **Phương án bị loại:** `ioredis` qua TCP (không chạy được trên Edge Middleware) hoặc `@upstash/redis` SDK (tăng phụ thuộc không cần thiết cho 3 lệnh `INCR`/`TTL`/`SET`/`GET`).
- **Đánh đổi:**
  - *Ưu điểm:* Chạy đồng nhất trên cả Edge và Node.js, 0 dependency ngoài, phòng thi không bao giờ sập khi thiếu biến môi trường hoặc Redis chạm timeout.
  - *Nhược điểm:* Khi fallback về RAM cục bộ, giới hạn rate limit chỉ có hiệu lực cục bộ trên từng instance.

---

## ADR-003: Per-Request 128-bit Nonce CSP tại Edge Middleware

- **Bối cảnh:** Một nền tảng giáo dục có trình hiển thị KaTeX (`mhchem`), bài giảng Markdown và Google Identity Services rất dễ gặp rủi ro XSS nếu mở lỏng `script-src 'unsafe-inline'`.
- **Quyết định:** Trong `src/middleware.ts`, mỗi HTML page request sinh một nonce 128-bit (`crypto.getRandomValues`) gắn vào header `x-nonce` và `Content-Security-Policy` với `script-src 'self' 'nonce-...' 'strict-dynamic' https://accounts.google.com/gsi/client`; mọi API route dùng CSP đóng cứng `default-src 'none'; frame-ancestors 'none'`.
- **Phương án bị loại:** CSP tĩnh đặt trong `next.config.ts` kèm `'unsafe-inline'` (không chặn được script chèn trái phép).
- **Đánh đổi:**
  - *Ưu điểm:* Đạt chuẩn defense-in-depth chống XSS mà vẫn tương thích đầy đủ Next.js 15 App Router và Google Sign-In.
  - *Nhược điểm:* Các trang cần nonce phải render động theo từng request thay vì cache HTML tĩnh toàn phần tại CDN.

---

## ADR-004: Bộ chấm điểm Server-side chuẩn THPT 2025 & Cân bằng phản ứng bằng Ma trận phân số

- **Bối cảnh:** Cấu trúc đề thi Tốt nghiệp THPT từ 2025 có cơ chế chấm lũy tiến phi tuyến ở Phần II (4 mệnh đề Đúng/Sai) và câu trả lời ngắn có dấu phẩy/chấm ở Phần III. Ngoài ra, cân bằng phương trình oxi hóa–khử bằng dấu phẩy động (`float`) dễ sinh sai số làm tròn khi giải hệ phương trình tuyến tính.
- **Quyết định:**
  1. Cô lập toàn bộ logic chấm điểm và phát hiện lỗi nhận thức vào pure module `src/lib/exam-grading.ts` (được kiểm thử đơn vị độc lập trong `tests/exam-grading-and-security.test.ts`), tuyệt đối không tin điểm số gửi từ client.
  2. Xây dựng bộ giải hệ phương trình cân bằng phản ứng hóa học bằng **số hữu tỉ chính xác (`Fraction` / khử Gauss)** trong `src/lib/chem-redox/fraction-matrix.ts`.
- **Phương án bị loại:** Nhờ LLM cân bằng phương trình trực tiếp (tốn độ trễ, dễ ảo giác hệ số) hoặc dùng phép chia số thực IEEE 754.
- **Đánh đổi:**
  - *Ưu điểm:* Hệ số cân bằng chính xác 100% về mặt toán học trong < 1 ms; thang điểm THPT 2025 kiểm toán và kiểm thử dễ dàng.
  - *Nhược điểm:* Các phản ứng hữu cơ phức tạp cần thêm bước suy luận sản phẩm (`product-inference.ts` hoặc fallback Gemini).

---

## ADR-005: Đẩy ảnh giám sát phòng thi ra Vercel Blob REST kèm Pre-Allocation Byte Cap

- **Bối cảnh:** Chức năng giám sát phòng thi trực tiếp (`LiveProctorSession`) chụp ảnh webcam định kỳ của học sinh. Nếu lưu chuỗi Base64 lớn trực tiếp vào PostgreSQL (Neon), kích thước bảng tăng vọt và gây nghẽn I/O. Ngoài ra, attacker gửi chuỗi Base64 hàng chục MB có thể gây OOM khi gọi `Buffer.from`.
- **Quyết định:** Trong `src/lib/proctor-storage.ts`:
  1. Tính kích thước byte sau giải mã trực tiếp từ độ dài chuỗi Base64 (`computeValidatedBase64Bytes`) **trước khi** cấp phát `Buffer`, chặn cứng vượt quá `MAX_SNAPSHOT_BYTES = 200 KB`.
  2. Tải trực tiếp ảnh nhị phân lên Vercel Blob bằng `PUT` REST API (timeout `4000ms`, không cài thêm SDK); nếu chưa cấu hình `BLOB_READ_WRITE_TOKEN` ở môi trường dev thì fallback inline giới hạn `80 KB` hoặc bỏ qua ảnh để heartbeat làm bài không bao giờ lỗi.
- **Phương án bị loại:** Lưu ảnh không giới hạn vào cột `TEXT` của PostgreSQL hoặc chặn học sinh nộp bài khi dịch vụ ảnh tạm lỗi.
- **Đánh đổi:**
  - *Ưu điểm:* Bảo vệ Neon PostgreSQL khỏi phình dung lượng, chống tấn công DoS bộ nhớ, giữ trải nghiệm thi mượt mà.
  - *Nhược điểm:* Khi chạy local không có Blob token, ảnh > 80 KB sẽ bị lược bỏ (chỉ giữ nhật ký sự kiện rời tab / integrity score).

---

## ADR-006: Gia sư AI Socratic với Xác minh ngữ cảnh Server-side & Phân tách Role Tool

- **Bối cảnh:** Học sinh có thể cố gửi giả `pageContext` lên AI Tutor để trích xuất đáp án đề thi đang làm, hoặc gọi nhầm công cụ phân tích lớp học dành cho giáo viên.
- **Quyết định:**
  1. Mọi hội thoại AI (`AiConversation`) đều gắn `roleScope` (`STUDENT` vs `TEACHER`/`ADMIN`) và tách riêng bộ tool declaration (`src/lib/ai-tools/student-handlers.ts` vs `teacher-handlers.ts`).
  2. Server tự truy vấn lại `lesson`/`exam` từ DB (`resolveVerifiedStudentPageContext`) thay vì tin mù quáng vào payload client gửi lên, đồng thời áp dụng hướng dẫn sư phạm Socratic (gợi mở theo 4 định luật bảo toàn) thay vì đọc thẳng đáp án.
- **Phương án bị loại:** Dùng chung 1 endpoint AI và 1 bộ tool cho mọi vai trò, hoặc truyền nguyên JSON context từ client vào system prompt.
- **Đánh đổi:**
  - *Ưu điểm:* Chống leo thang đặc quyền qua prompt injection / tool calling và bảo toàn giá trị sư phạm.
  - *Nhược điểm:* Tăng nhẹ số lượng code bảo vệ đầu vào và kiểm thử hợp đồng (`tests/ai-tier3-tier4.test.ts`).

---

## ADR-007: Zero-Dependency Sentry HTTP Envelope & Recursive Secret Scrubbing

- **Bối cảnh:** Cài đầy đủ `@sentry/nextjs` thường kéo theo webpack plugin nặng và tăng thời gian build CI/Docker, trong khi nhu cầu cốt lõi là ghi log JSON chuẩn hóa và đẩy ngoại lệ production kèm khả năng ẩn dữ liệu nhạy cảm.
- **Quyết định:** Tự hiện thực bộ parser Sentry DSN + HTTP Envelope (`src/lib/observability.ts`) gắn vào hook `onRequestError` của Next.js 15 (`src/instrumentation.ts`), chạy bằng Web `fetch` với `AbortSignal.timeout(2500)` và hàm `scrubSensitiveData` lọc đệ quy `password`, `secret`, `token`, `otp`, `cookie`, `authorization` ở cả object lẫn query string.
- **Phương án bị loại:** Bỏ hoàn toàn error tracking hoặc tích hợp nặng toàn bộ SDK Sentry instrumentation cho webpack.
- **Đánh đổi:**
  - *Ưu điểm:* Zero dependency, tương thích cả Edge & Node.js, không làm chậm `next build`, an toàn PII mặc định.
  - *Nhược điểm:* Không có tính năng Session Replay hoặc distributed span tracing sâu như bộ SDK thương mại đầy đủ.

---

## ADR-008: Agent Readiness — MCP JSON-RPC 2.0, OpenAPI 3.1, Markdown Negotiation & Local SSOT CLI

- **Bối cảnh:** Bên cạnh học sinh và giáo viên dùng trình duyệt, hệ sinh thái lập trình hiện đại cần AI Agents (Claude, Gemini, Cursor) có thể tra cứu trực tiếp 118 nguyên tố, bảng tính tan 154 cặp, cân bằng oxi hóa–khử toán học và cấu trúc đề THPT 2025 mà không phải cào HTML hay bị lệch dữ liệu giữa CLI và web app.
- **Quyết định:**
  1. Cung cấp Streamable HTTP MCP Server chuẩn JSON-RPC 2.0 tại `/.well-known/mcp` và `/api/v1/mcp` với 4 tools (`search_chemical_element`, `check_solubility` dùng `getSolubility()` cho đủ 14×11 = 154 cặp, `get_exam_structure_2025`, `balance_redox_reaction` gọi trực tiếp bộ giải ma trận phân số `balanceRedoxReaction` + `verifyBalancedEquation`) và 4 resources.
  2. Bổ sung `public/llms.txt`, `public/llms-full.txt`, `public/openapi.json`, header `Accept: text/markdown` ngay tại Edge Middleware và bộ CLI nội bộ SSOT (`src/lib/cli-runner.ts` + wrapper mỏng `bin/chemverse.js` chạy qua `npm run cli -- <command>` / `node bin/chemverse.js <command>`, dùng chung trực tiếp `ALL_118_ELEMENTS`, `getSolubility`, `balanceRedoxReaction` và `MCP_RESOURCES`).
- **Phương án bị loại:** Chỉ xuất trang HTML SSR truyền thống hoặc nhúng cứng danh sách nhỏ 15 nguyên tố / regex `.includes()` tách rời trong `bin/chemverse.js` (dễ lệch dữ liệu và sinh dương tính giả).
- **Đánh đổi:**
  - *Ưu điểm:* Biến ChemVerse VN thành nguồn tri thức Hóa học THPT đồng nhất (Zero Drift) có thể gọi trực tiếp từ IDE, terminal và AI Agent, được kiểm chứng tự động qua `tests/agent-readiness.test.ts` và `tests/milestone2-mcp-cli.test.ts`.
  - *Nhược điểm:* Chạy CLI local yêu cầu `node_modules` (`tsx`) đã cài trong repo thay vì đóng gói publish lên npm registry công khai.

---

## ADR-009: Tách tải GPU giữa BrandSplash và Three.js Hero Canvas

- **Bối cảnh:** Khi vừa mở trang chủ, nếu vừa chạy hiệu ứng chào thương hiệu (`BrandSplash`) vừa khởi tạo đồng thời ngữ cảnh WebGL Three.js 3D ở lớp nền phía sau, trình duyệt trên laptop/điện thoại tầm trung dễ bị khựng khung hình (frame drop) ngay giây đầu tiên.
- **Quyết định:** Đồng bộ vòng đời hiển thị: `BrandSplash` phát trong `3000ms` (+ `800ms` chuyển tiếp mờ, có thể đóng tức thì bằng click hoặc `Escape`/`Enter`/`Space`, ẩn nút bỏ qua khỏi thị giác bằng `sr-only focus:not-sr-only` để giữ trọn tính điện ảnh mà vẫn chuẩn a11y) và trì hoãn phần WebGL nặng cho đến khi splash rút lui gọn gàng.
- **Phương án bị loại:** Mount đồng thời toàn bộ WebGL shader ngay lúc hydration hoặc bỏ hẳn nhận diện thương hiệu khi mở web.
- **Đánh đổi:**
  - *Ưu điểm:* Chuyển cảnh mở màn mượt mà 60fps, tôn trọng `prefers-reduced-motion` và chỉ phát một lần mỗi phiên trình duyệt.
  - *Nhược điểm:* Tăng thêm logic điều phối sự kiện giữa layout gốc và hero canvas.

---

## ADR-010: Design System "Vibrant Lab Studio" & Hệ thống nhận diện Hex-Flask đồng bộ Satori

- **Bối cảnh:** Giao diện nền tối neon kiểu cũ dễ mang cảm giác "AI template" và gây mỏi mắt khi học sinh đọc đề thi 50 phút. Ngoài ra, Next.js `ImageResponse` (Satori) dùng để sinh `/icon`, `/apple-icon`, `/opengraph-image` không hỗ trợ một số phần tử SVG phức tạp như `<linearGradient>` hay `<clipPath>` lồng sâu.
- **Quyết định:**
  1. Thiết lập hệ thống thiết kế **"Vibrant Lab Studio"** (`docs/DESIGN.md`): nền sáng phòng thí nghiệm (`#F8FAFC` / `#FFFFFF`), chữ `Be Vietnam Pro` đồng bộ tiếng Việt sắc nét + `JetBrains Mono` cho code, một màu nhấn chính `#2563EB` với nút tactile có gờ đáy và buồng quan sát tối (`#0B1220`) chỉ dành cục bộ cho 3D/Lab ảo.
  2. Thiết kế logo **Natural Hex-Flask** đồng bộ trên `BrandLogo.tsx`, `public/logo.svg`, `/icon`, `/apple-icon`, `/opengraph-image` bằng hình học phẳng Satori-safe, kèm rewrite `/favicon.ico -> /icon` để tránh lệch biểu tượng trên tab trình duyệt.
- **Phương án bị loại:** Nền tối tím/neon toàn trang và dùng file `.ico` tĩnh cũ tách rời mã nguồn SVG.
- **Đánh đổi:**
  - *Ưu điểm:* Đọc đề thi dài dễ chịu, nhận diện thương hiệu thống nhất 100% từ navbar tới favicon và thẻ chia sẻ mạng xã hội.
  - *Nhược điểm:* Mọi thành phần giao diện mới cần tuân thủ chặt các token trong `docs/DESIGN.md` (không lạm dụng gradient hay `transition-all`).
