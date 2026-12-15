/** Logo dạng ô nguyên tố Carbon (Z = 6) — chữ ký thị giác của ChemVerse (docs/DESIGN.md §1). */
export function BrandTile({ size = "md" }: { size?: "sm" | "md" }) {
  const box = size === "sm" ? "w-8 h-8 rounded-lg" : "w-9 h-9 rounded-[10px]";
  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex items-center justify-center shrink-0 bg-accent text-white ${box}`}
    >
      <span className="absolute left-1 top-0.5 text-[9px] leading-none font-medium tabular-nums opacity-80">
        6
      </span>
      <span className="font-display font-semibold text-base leading-none">C</span>
    </span>
  );
}
