/**
 * Chuẩn hóa màu nhấn chuyên đề/nhóm nguyên tố ở tầng hiển thị.
 *
 * Vì sao cần: bảng `Topic.colorAccent` trong DB (prisma/seed.ts) đang lưu mã neon cũ
 * (#00F5D4, #FF2A85, #8B5CF6...). Các mã này chói và không đạt contrast trên nền sáng.
 * Map tại đây giữ API/DB/MCP nguyên vẹn (không cần migration), chỉ đổi cách vẽ.
 *
 * Mỗi accent gồm 3 vai: `fill` (ô màu, chấm), `ink` (chữ đạt AA >= 4.5:1 trên trắng), `soft` (nền nhạt).
 */
export interface ThemeAccent {
  fill: string;
  ink: string;
  soft: string;
}

export const ACCENT_COBALT: ThemeAccent = { fill: "#2563EB", ink: "#1D4ED8", soft: "#EFF6FF" };
export const ACCENT_COPPER: ThemeAccent = { fill: "#0D9488", ink: "#0F766E", soft: "#F0FDFA" };
export const ACCENT_SODIUM: ThemeAccent = { fill: "#F97316", ink: "#C2410C", soft: "#FFF7ED" };
export const ACCENT_PHENOL: ThemeAccent = { fill: "#E11D48", ink: "#BE123C", soft: "#FFF1F2" };
export const ACCENT_VIOLET: ThemeAccent = { fill: "#7C3AED", ink: "#6D28D9", soft: "#F5F3FF" };
export const ACCENT_GREEN: ThemeAccent = { fill: "#16A34A", ink: "#15803D", soft: "#F0FDF4" };
export const ACCENT_AMBER: ThemeAccent = { fill: "#D97706", ink: "#B45309", soft: "#FFFBEB" };
export const ACCENT_SKY: ThemeAccent = { fill: "#0284C7", ink: "#0369A1", soft: "#F0F9FF" };

/** Map mã màu legacy (viết hoa, có #) → accent học thuật mới. */
const LEGACY_ACCENT_MAP: Record<string, ThemeAccent> = {
  "#00F5D4": ACCENT_COPPER, // cyan sunfat đồng neon
  "#14B8A6": ACCENT_COPPER,
  "#10B981": ACCENT_GREEN,
  "#22C55E": ACCENT_GREEN,
  "#FF2A85": ACCENT_PHENOL, // hồng phenolphthalein neon
  "#EC4899": ACCENT_PHENOL,
  "#F43F5E": ACCENT_PHENOL,
  "#EF4444": ACCENT_PHENOL,
  "#8B5CF6": ACCENT_VIOLET, // tím KMnO4 neon
  "#A855F7": ACCENT_VIOLET,
  "#D946EF": ACCENT_VIOLET,
  "#6366F1": ACCENT_COBALT,
  "#38BDF8": ACCENT_SKY,
  "#F59E0B": ACCENT_AMBER, // vàng natri
  "#EAB308": ACCENT_AMBER,
  "#F97316": ACCENT_SODIUM,
};

/**
 * Trả về accent an toàn cho nền sáng. Mã lạ (không có trong map) rơi về Cobalt
 * thay vì dùng thẳng — tránh dữ liệu DB tùy ý phá contrast.
 */
export function resolveThemeAccent(raw?: string | null): ThemeAccent {
  if (!raw) return ACCENT_COBALT;
  const key = raw.trim().toUpperCase();
  return LEGACY_ACCENT_MAP[key] ?? ACCENT_COBALT;
}
