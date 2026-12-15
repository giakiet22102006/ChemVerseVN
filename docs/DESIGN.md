# ChemVerse VN — Design System "Vibrant Lab Studio"

> Nguồn chuẩn duy nhất (single source of truth) cho mọi thay đổi giao diện.
> Mọi Wave / Worker phải đọc file này trước khi sửa UI. Token nằm ở `src/app/globals.css`.

## 1. Direction

- **Product:** Nền tảng học lý thuyết, làm thí nghiệm ảo 3D và luyện thi Hóa học THPT (GDPT 2018, cấu trúc đề 2025) cho học sinh 15–18 tuổi và giáo viên Việt Nam.
- **Character:** trẻ trung, tò mò, chính xác (*curious, energetic, exact*). Năng lượng đến từ màu tươi, chữ có cá tính và nút bấm có độ nảy — **không** đến từ nền tối, neon, glow hay gradient.
- **World:** Studio thí nghiệm sáng sủa của một trường THPT hiện đại: bàn thí nghiệm trắng, sứ mát, dung dịch màu thật (đồng sunfat xanh, phenolphthalein hồng, ngọn lửa natri cam). Buồng quan sát tối (*optical chamber*) chỉ dùng cục bộ cho canvas 3D, lab ảo và khối code.
- **Moments:** (1) Sân khấu thực hành tương tác ngay dưới hero trang chủ, (2) Bảng tuần hoàn 118 nguyên tố và xưởng lắp phân tử 3D. Phần chrome xung quanh giữ yên tĩnh.
- **Signature:** Ô nguyên tố kiểu bảng tuần hoàn (`Z` nhỏ góc trên, ký hiệu lớn, tên bên dưới, số dùng `tabular-nums`) xuất hiện nhất quán làm điểm nhấn: trong tiêu đề hero, thẻ chuyên đề, avatar chữ cái.

Tham chiếu gu: Brilliant.org (độ thoáng STEM), Figma (color-blocking tươi đúng chỗ), Duolingo (nút tactile có gờ đáy) — **lấy tinh thần, không sao chép**.

## 2. Color tokens

Dùng qua utility Tailwind v4 sinh từ `@theme` (ví dụ `bg-canvas`, `text-ink`, `border-line`, `bg-accent`).

| Token (utility) | Giá trị | Dùng cho |
| :--- | :--- | :--- |
| `canvas` | `#F8FAFC` | Nền trang |
| `surface` | `#FFFFFF` | Thẻ, form, tờ đề thi, dropdown |
| `subtle` | `#F1F5F9` | Hover, input well, header bảng, nền nhóm |
| `line` | `#E2E8F0` | Đường kẻ 1px yên tĩnh |
| `line-strong` | `#CBD5E1` | Viền input, nút phụ, bảng dữ liệu |
| `ink` | `#0F172A` | Chữ chính (16.1:1 trên trắng) |
| `ink-secondary` | `#475569` | Chữ phụ (7.6:1) |
| `ink-muted` | `#64748B` | Metadata (4.8:1 — chỉ dùng trên `surface`/`canvas`) |
| `accent` | `#2563EB` | **Accent duy nhất**: nút chính, link, trạng thái active (chữ trắng 5.2:1) |
| `accent-hover` | `#1D4ED8` | Hover nút chính, chữ link khi hover |
| `accent-lip` | `#1E40AF` | Gờ đáy nút tactile |
| `accent-soft` | `#EFF6FF` | Nền item active, highlight |
| `accent-ink` | `#1D4ED8` | Chữ accent trên `accent-soft` |
| `optical` | `#0B1220` | Buồng tối cục bộ (3D, lab ảo, code) |
| `optical-ink` | `#E2E8F0` | Chữ trong buồng tối |

### Màu phản ứng (reaction colors) — chỉ dùng có nghĩa

Không dùng làm màu trang trí cho nút/thẻ tĩnh. Mỗi màu gắn với một ý nghĩa cố định:

| Token | Fill | Chữ (AA) | Soft | Ý nghĩa |
| :--- | :--- | :--- | :--- | :--- |
| `sodium` | `#F97316` | `#C2410C` | `#FFF7ED` | Streak, XP, ChemBattle, năng lượng |
| `phenol` | `#E11D48` | `#BE123C` | `#FFF1F2` | Điểm tương đương chuẩn độ, câu sai, nguy hiểm |
| `copper` | `#0D9488` | `#0F766E` | `#F0FDFA` | Thí nghiệm, dung dịch, lab |
| `success` | `#16A34A` | `#15803D` | `#F0FDF4` | Câu đúng, hoàn thành |
| `warning` | `#D97706` | `#B45309` | `#FFFBEB` | Cảnh báo, đánh dấu xem lại |

Utility: `bg-sodium`, `text-sodium-ink`, `bg-sodium-soft` (tương tự cho các màu còn lại).

## 3. Typography

- **Display:** `Be Vietnam Pro` (600, 700, 800) → utility `font-display`. Dùng đồng bộ với UI/body để dấu kép tiếng Việt sắc nét tuyệt đối ở cỡ lớn và giảm 1 họ webfont tải ban đầu.
- **UI / body / đề thi:** `Be Vietnam Pro` (400, 500, 600) → `font-sans` (mặc định).
- **Code thật:** `JetBrains Mono` → `font-code`. Chỉ cho khối code, JSON/CLI ở `/docs`, `/developer`, mã OTP.
- Cả ba font đều tải subset `vietnamese` qua `next/font`.
- **Thang cỡ chữ thân trang:** `text-sm` (14px, metadata/bảng), `text-base` (16px, body, câu hỏi đề thi), `text-xl` (20px, tiêu đề mục). Tiêu đề hero và wordmark được phép lớn hơn.
- Không dùng chữ nhỏ hơn 13px ở màn hình đầu tiên. `text-xs` (12px) chỉ cho metadata phụ bên dưới.
- **Sentence case** cho mọi nhãn, nút, tiêu đề (`Lộ trình học`, không viết `Lộ Trình Học`). Không dùng nhãn `UPPERCASE tracking-wider`, không dùng eyebrow phía trên tiêu đề.
- Trọng lượng: body 400, nhãn/nút 500–600, display 600–700. Không dùng `font-black` / `font-extrabold`.
- Mọi con số (điểm, đồng hồ, `Z`, nguyên tử khối, thống kê) dùng `tabular-nums`.
- Không dùng gradient text, không tô đậm/nghiêng 1 từ trong tiêu đề.

## 4. Shape, spacing, elevation

- Lưới khoảng cách 4px. Không dùng giá trị lẻ kiểu `py-[11px]`.
- Bo góc: nút/input `rounded-xl` (12px), thẻ `rounded-2xl` (16px), panel lớn `rounded-3xl` (24px). Bo lồng nhau: `r_trong = r_ngoài − padding`, tối thiểu 4px.
- Phân tách bằng khoảng trắng, đường kẻ `line` 1px hoặc nền `subtle`. **Không lồng thẻ trong thẻ.**
- Bóng đổ: chỉ `shadow-sm` trung tính cho dropdown/popover nổi. Không có bóng màu, glow hay `backdrop-blur` trang trí.

## 5. Components

### Nút
- **Primary (tactile):** `.btn-primary` — nền `accent`, chữ trắng, gờ đáy 3px `accent-lip`; khi nhấn dịch xuống 2px và gờ thu lại. Mỗi section tối đa 1 nút primary.
- **Secondary:** `.btn-secondary` — nền `surface`, viền `line-strong`, gờ đáy 3px `line-strong`, chữ `ink`.
- **Ghost / link:** chữ `accent`, không viền, gạch chân khi hover.
- Chọn chế độ/bộ lọc/tab: dùng segmented control hoặc tab (`role="tablist"`), **không** dùng cụm nhiều nút rời có viền.

### Bề mặt
- `.surface-card`: `bg-surface border border-line rounded-2xl`.
- `.surface-optical`: buồng tối cục bộ. Tự đặt `color-scheme: only dark` và khai báo lại `background-color`, `color`, `accent-color` trên chính phần tử.

### Điều hướng
- Navbar 1 dòng, cao 64px, nền `surface` + đường kẻ đáy. Link active có `aria-current="page"` và chỉ báo **không chỉ dựa vào màu** (gạch dưới 2px + đậm chữ).
- Tổng các thanh sticky < 12% chiều cao viewport.

### Icon
- Chỉ dùng `lucide-react`, 16–18px, stroke mặc định, kế thừa màu chữ. Không dùng emoji làm icon.
- Icon trong menu không tô 7 màu cầu vồng: mặc định `ink-muted`, active `accent`.

### Form
- Nhãn sentence case luôn hiển thị phía trên input. Báo lỗi dùng `:user-invalid` (chỉ sau khi người dùng tương tác).
- Input: `bg-surface border-line-strong rounded-xl`, focus ring 2px `accent`.

## 6. Motion

- Chỉ transition `color`, `background-color`, `border-color`, `opacity`, `transform`. **Cấm `transition-all`.**
- Thời lượng 150–220ms, easing `cubic-bezier(0.22, 1, 0.36, 1)`.
- Không `animate-pulse` / `animate-ping` / `animate-spin` trên phần tử tĩnh. Chỉ dùng cho trạng thái thật (đang tải, đang kết nối realtime).
- Không `hover:scale` trên thẻ lớn. Nút tactile dùng `translate-y` khi nhấn.
- Tôn trọng `prefers-reduced-motion: reduce`.
- Mọi control tương tác có `:focus-visible` ring rõ ràng (đã đặt toàn cục).

## 7. Copy

- Viết trực diện về lợi ích cho học sinh/giáo viên. Không hype (`đột phá`, `100% chân thực`, `thông minh vượt trội`), không dấu chấm than, không emoji.
- **Không bịa số liệu.** Chỉ hiển thị số thật lấy từ DB/dữ liệu (số chuyên đề, số câu hỏi, 118 nguyên tố, cấu trúc đề 18–4–6 câu của Bộ GD&ĐT).

## 8. Chế độ đặc biệt

- **Phòng thi (`/student/exam/[id]`):** hạ nhịp tối đa — nền `surface`, không màu trang trí, chỉ `accent` cho câu đang chọn và màu phản ứng cho trạng thái đúng/sai sau khi nộp.
- **In đề A4 (`@media print`):** giữ nguyên stylesheet in hiện có (đen trắng, Times New Roman).
- **Buồng tối:** canvas WebGL 3D, bể phản ứng lab ảo, khối code `/docs` dùng `.surface-optical`.

## 9. Chuyển đổi cuốn chiếu (tạm thời)

- `src/components/layout/SurfaceScope.tsx` bọc nội dung các route **chưa** chuyển đổi trong `data-surface="legacy-dark"` để giữ contrast cũ.
- Khi một nhóm route chuyển xong, gỡ prefix của nhóm đó khỏi `LEGACY_DARK_PREFIXES`.
- Các class legacy trong khối `LEGACY` của `globals.css` (`.lab-glass-card*`, `.glass-reflection`, `.solid-surface*`) bị xóa khi danh sách prefix rỗng.
- Bảng màu chuyên đề lưu trong DB (`Topic.colorAccent` với mã neon cũ) được chuẩn hóa ở tầng hiển thị qua `src/lib/theme-accents.ts` — không sửa DB.
