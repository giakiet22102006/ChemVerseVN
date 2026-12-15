"use client";

import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";

export const BRAND_SPLASH_STORAGE_KEY = "chemverse:splash:v1";

/**
 * Nhịp mở màn mượt 60fps:
 * 3.0s trình diễn (bình thủy tinh hiện hình → dung dịch dâng sóng + bọt khí → chữ trượt từng ký tự → ống chuẩn độ nạp đầy)
 * + 0.8s vén rèm sóng lên để lộ Hero 3D Benzen bên dưới.
 */
const SPLASH_SHOW_MS = 3000;
const SPLASH_LEAVE_MS = 800;

type SplashPhase = "idle" | "shown" | "leaving" | "gone";

const BRAND_TITLE = "ChemVerse VN";
const BRAND_SLOGAN = "Học Hóa bằng cách tự tay làm thí nghiệm";

/** Đường nét thân bình Erlenmeyer thủy tinh borosilicate bo tròn mềm mại */
const FLASK_OUTER_PATH =
  "M56 24 L56 48 C56 54 48 64 28 96 C20 109 25 118 40 118 L100 118 C115 118 120 109 112 96 C92 64 84 54 84 48 L84 24 Z";

/** Lòng bình bên trong (lùi 3.5px để hiện rõ thành thủy tinh có độ dày thật) */
const FLASK_INNER_PATH =
  "M59.5 26 L59.5 49 C59.5 55 51 65 32 96 C25 107 29 114 41 114 L99 114 C111 114 115 107 108 96 C89 65 80.5 55 80.5 49 L80.5 26 Z";

/** Hạt sáng phân tử phân bố tự nhiên với nhiều kích cỡ & độ mờ khác nhau */
const MOLECULAR_STARS: ReadonlyArray<[number, number, number, number]> = [
  [84, 128, 1.4, 0.55],
  [168, 254, 1.0, 0.35],
  [238, 152, 1.8, 0.72],
  [318, 302, 0.9, 0.3],
  [412, 108, 1.3, 0.6],
  [506, 198, 1.0, 0.35],
  [608, 86, 1.5, 0.65],
  [712, 150, 0.9, 0.4],
  [828, 92, 1.7, 0.8],
  [934, 144, 1.1, 0.5],
  [1062, 114, 1.5, 0.7],
  [1178, 184, 1.0, 0.4],
  [1284, 98, 1.6, 0.75],
  [1378, 232, 1.2, 0.55],
  [1466, 134, 1.3, 0.65],
  [1532, 286, 1.5, 0.55],
  [142, 386, 1.0, 0.35],
  [1432, 378, 1.2, 0.45],
];

/** 17 vạch chia thể tích mảnh trên ống thủy tinh chuẩn độ */
const BURETTE_TICKS = Array.from({ length: 17 }, (_, i) => i);

const LAB_STAGES = [
  { label: "Nguyên tố", delayMs: 1320, dotClass: "bg-[#67e8f9]" },
  { label: "Phản ứng", delayMs: 1880, dotClass: "bg-[#5eead4]" },
  { label: "Lab 3D", delayMs: 2450, dotClass: "bg-[#fde68a]" },
] as const;

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

function clearBootstrapAttribute() {
  if (typeof document !== "undefined") {
    delete document.documentElement.dataset.brandSplash;
  }
}

function setSplashActiveFlag(active: boolean) {
  if (typeof document === "undefined") return;
  if (active) {
    document.documentElement.dataset.brandSplashActive = "true";
  } else {
    delete document.documentElement.dataset.brandSplashActive;
  }
  window.dispatchEvent(
    new CustomEvent("chemverse:splash-state", { detail: { active } }),
  );
}

function shouldPlayBrandSplash(pathname: string | null): boolean {
  if (pathname !== "/") return false;
  if (typeof window === "undefined") return false;
  if (document.body.dataset.inActiveExam === "true") return false;

  if (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return false;
  }

  try {
    return window.sessionStorage.getItem(BRAND_SPLASH_STORAGE_KEY) !== "1";
  } catch {
    return false;
  }
}

function markSplashSeen() {
  try {
    window.sessionStorage.setItem(BRAND_SPLASH_STORAGE_KEY, "1");
  } catch {
    // Không chặn trải nghiệm nếu storage bị tắt
  }
}

function extractGivenName(fullName: string | undefined | null): string | null {
  if (!fullName) return null;
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  return parts.length > 0 ? parts[parts.length - 1] : null;
}

/**
 * Minh họa bình tam giác thủy tinh borosilicate mềm mại, tối ưu 60fps:
 * - Không dùng CSS `filter: drop-shadow` trên SVG đang animate (tránh rasterize blur mỗi frame).
 * - Thay bằng bóng mềm tĩnh phía dưới + toàn bộ chuyển động dung dịch/bọt dùng `transform: translate3d`.
 */
function NaturalLabFlask() {
  const uid = useId();
  const clipId = `${uid}-flask-inner`;
  const glassGradId = `${uid}-glass-body`;
  const liquidGradId = `${uid}-liquid-grad`;
  const sheenGradId = `${uid}-glass-sheen`;
  const rimGradId = `${uid}-rim-grad`;

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 140 140"
      className="relative w-full overflow-visible"
      fill="none"
    >
      <defs>
        <clipPath id={clipId}>
          <path d={FLASK_INNER_PATH} />
        </clipPath>

        {/* Chất thủy tinh trong mờ ánh sáng từ trên trái */}
        <linearGradient id={glassGradId} x1="25%" y1="12%" x2="82%" y2="95%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
          <stop offset="48%" stopColor="#dbeafe" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#93c5fd" stopOpacity="0.22" />
        </linearGradient>

        {/* Dung dịch phản ứng chuyển sắc tự nhiên từ ngọc lam sáng xuống cobalt sâu */}
        <linearGradient id={liquidGradId} x1="25%" y1="0%" x2="72%" y2="100%">
          <stop offset="0%" stopColor="#5eead4" />
          <stop offset="42%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#1d4ed8" />
        </linearGradient>

        {/* Vệt phản chiếu ánh sáng trên thành bình cong */}
        <linearGradient id={sheenGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.82" />
          <stop offset="65%" stopColor="#ffffff" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>

        <linearGradient id={rimGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="50%" stopColor="#e0f2fe" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#bfdbfe" stopOpacity="0.85" />
        </linearGradient>
      </defs>

      {/* Hai vòng quỹ đạo sáng cực mảnh nghiêng tự nhiên phía sau bình */}
      <g
        className="animate-splash-pop origin-center [transform-box:fill-box]"
        style={{ animationDelay: "420ms" }}
      >
        <ellipse
          cx="70"
          cy="76"
          rx="58"
          ry="21"
          transform="rotate(-24 70 76)"
          stroke="rgba(186, 230, 253, 0.24)"
          strokeWidth="1.2"
        />
        <ellipse
          cx="70"
          cy="76"
          rx="58"
          ry="21"
          transform="rotate(24 70 76)"
          stroke="rgba(147, 197, 253, 0.18)"
          strokeWidth="1.1"
        />
        <circle cx="119" cy="54" r="2.8" fill="#fde68a" opacity="0.9" />
        <circle cx="22" cy="96" r="2.3" fill="#67e8f9" opacity="0.85" />
      </g>

      {/* Thân bình thủy tinh hiện hình êm ái */}
      <g
        className="animate-splash-pop origin-center [transform-box:fill-box]"
        style={{ animationDelay: "100ms", animationDuration: "780ms" }}
      >
        <path d={FLASK_OUTER_PATH} fill={`url(#${glassGradId})`} />

        {/* Dung dịch bên trong lòng bình: dâng mượt từ đáy + sóng sánh nhẹ tự nhiên */}
        <g clipPath={`url(#${clipId})`}>
          <g className="animate-splash-fill" style={{ animationDelay: "200ms" }}>
            <g
              className="animate-splash-slosh origin-bottom [transform-box:fill-box]"
              style={{ animationDelay: "1050ms" }}
            >
              <path
                d="M12 76 Q41 82 70 75 T128 76 L128 126 L12 126 Z"
                fill="#0284c7"
                opacity="0.45"
              />
              <path
                d="M12 78 Q41 71 70 78 T128 78 L128 126 L12 126 Z"
                fill={`url(#${liquidGradId})`}
              />
              <path
                d="M22 77.5 Q46 72.5 70 77.8 T118 77.5"
                stroke="#e0f2fe"
                strokeWidth="1.8"
                strokeLinecap="round"
                opacity="0.72"
              />
              <ellipse
                cx="66"
                cy="102"
                rx="24"
                ry="11"
                fill="#5eead4"
                opacity="0.24"
              />
            </g>

            {/* Bọt khí sủi lên từ trong lòng dung dịch */}
            <circle
              cx="56"
              cy="102"
              r="3.1"
              fill="#e0f2fe"
              className="animate-splash-bubble"
              style={{ animationDelay: "650ms" }}
            />
            <circle
              cx="74"
              cy="106"
              r="2.3"
              fill="#fde68a"
              className="animate-splash-bubble"
              style={{ animationDelay: "1100ms" }}
            />
            <circle
              cx="65"
              cy="94"
              r="2.0"
              fill="#ffffff"
              className="animate-splash-bubble"
              style={{ animationDelay: "1550ms" }}
            />
            <circle
              cx="84"
              cy="100"
              r="2.6"
              fill="#a5f3fc"
              className="animate-splash-bubble"
              style={{ animationDelay: "1980ms" }}
            />
          </g>
        </g>

        {/* Viền thủy tinh mịn ôm trọn bình */}
        <path
          d={FLASK_OUTER_PATH}
          stroke="rgba(224, 242, 254, 0.72)"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />

        {/* Vệt phản chiếu sáng cong dọc thành bình trái + ánh bắt sáng đáy bình */}
        <path
          d="M57 53 C51 64 41 80 32 95"
          stroke={`url(#${sheenGradId})`}
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <path
          d="M32 103 C33 108 36 111 42 112"
          stroke="#ffffff"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.52"
        />

        {/* Vạch chia ml tinh tế khắc trên thành phải của bình */}
        <g stroke="rgba(224, 242, 254, 0.55)" strokeWidth="1.5" strokeLinecap="round">
          <line x1="82" y1="68" x2="88" y2="68" />
          <line x1="87" y1="78" x2="95" y2="78" />
          <line x1="93" y1="88" x2="100" y2="88" />
        </g>

        {/* Miệng bình loe bo tròn có ánh kính */}
        <rect
          x="50"
          y="17"
          width="40"
          height="7.5"
          rx="3.75"
          fill={`url(#${rimGradId})`}
          stroke="rgba(255, 255, 255, 0.85)"
          strokeWidth="1"
        />
      </g>

      {/* Hạt sương / bọt khí tinh khiết bay lên khỏi miệng bình */}
      <g className="animate-splash-pop" style={{ animationDelay: "760ms" }}>
        <circle
          cx="65"
          cy="14"
          r="2.8"
          fill="#fde68a"
          className="animate-splash-bubble"
          style={{ animationDelay: "800ms" }}
        />
        <circle
          cx="76"
          cy="11"
          r="2.1"
          fill="#ffffff"
          className="animate-splash-bubble"
          style={{ animationDelay: "1300ms" }}
        />
        <circle
          cx="70"
          cy="6"
          r="2.4"
          fill="#67e8f9"
          className="animate-splash-bubble"
          style={{ animationDelay: "1800ms" }}
        />
      </g>
    </svg>
  );
}

/**
 * Ống thủy tinh chuẩn độ mini (100% GPU `scaleX` + `opacity`, không repaint `stroke-dashoffset`):
 * Đồng bộ trực tiếp với ngôn ngữ bình thủy tinh borosilicate bên trên.
 */
function GlassBuretteMeter() {
  return (
    <div
      aria-hidden="true"
      className="animate-splash-rise mt-4 w-[min(19.5rem,78vw)] flex flex-col items-center"
      style={{ animationDelay: "1200ms" }}
    >
      {/* Ống mao quản thủy tinh trong mờ chứa dòng dung dịch phản ứng chảy mượt */}
      <div className="relative w-full h-2.5 rounded-full bg-white/15 ring-1 ring-white/25 p-[2px] overflow-hidden">
        <div
          className="animate-splash-bar-fill h-full w-full origin-left rounded-full will-change-transform"
          style={{
            animationDelay: "1280ms",
            background:
              "linear-gradient(90deg, #5eead4 0%, #38bdf8 52%, #fde68a 100%)",
          }}
        />
        {/* Vệt sáng kính mảnh chạy dọc mép trên ống */}
        <span className="pointer-events-none absolute inset-x-2 top-[2px] h-[1px] rounded-full bg-white/45" />
      </div>

      {/* Vạch chia độ mịn như buret phòng thí nghiệm */}
      <div className="mt-1.5 w-full px-1 flex items-start justify-between">
        {BURETTE_TICKS.map((tick) => {
          const isMajor = tick % 4 === 0;
          return (
            <span
              key={tick}
              className={`w-[1px] rounded-full ${
                isMajor ? "h-2 bg-white/55" : "h-1 bg-white/28"
              }`}
            />
          );
        })}
      </div>

      {/* 3 mốc khởi tạo sáng dần theo dòng dung dịch */}
      <div className="mt-2 w-full flex items-center justify-between text-[11px] font-medium tracking-wide text-white/90">
        {LAB_STAGES.map((stage) => (
          <span
            key={stage.label}
            className="animate-splash-stage-lit inline-flex items-center gap-1.5 opacity-45"
            style={{ animationDelay: `${stage.delayMs}ms` }}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${stage.dotClass}`} />
            <span>{stage.label}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Màn chào thương hiệu sống động, tự nhiên & khóa 60fps của ChemVerse VN:
 * - Tạm nhường tài nguyên GPU (hoãn compile WebGL 3D ở HeroMoleculeStage) trong lúc diễn splash
 *   và mở lại mượt mà ngay khi vén rèm xong → không khựng khung hình.
 * - Chỉ chạy 1 lần mỗi phiên (sessionStorage) và chỉ trên Trang chủ `/`.
 */
export function BrandSplash() {
  const pathname = usePathname();
  const { user } = useSessionGuard();
  const [phase, setPhase] = useState<SplashPhase>("idle");
  const waveUid = useId();
  // Giữ kết quả quyết định qua vòng double-effect của React StrictMode trong dev
  const startedInSessionRef = useRef(false);

  const startLeave = useCallback(() => {
    setPhase((current) => (current === "shown" ? "leaving" : current));
  }, []);

  // Chạy đồng bộ trước paint đầu tiên sau hydration để bàn giao không chớp từ CSS `::after`
  useIsomorphicLayoutEffect(() => {
    if (phase !== "idle") return;
    if (startedInSessionRef.current || shouldPlayBrandSplash(pathname)) {
      startedInSessionRef.current = true;
      markSplashSeen();
      setSplashActiveFlag(true);
      setPhase("shown");
    } else {
      clearBootstrapAttribute();
      setSplashActiveFlag(false);
      setPhase("gone");
    }
  }, [pathname, phase]);

  // Gỡ màn CSS dự phòng ngay khi overlay React đã gắn lên DOM (z-[100] > z-99)
  useEffect(() => {
    if (phase !== "idle") {
      clearBootstrapAttribute();
    }
  }, [phase]);

  // Phát tín hiệu để HeroMoleculeStage khởi chạy WebGL 3D ngay sau khi rèm vén xong hoàn toàn
  useEffect(() => {
    if (phase === "gone") {
      setSplashActiveFlag(false);
    }
  }, [phase]);

  // Tự động vén rèm sau khi diễn trọn 3.0s
  useEffect(() => {
    if (phase !== "shown") return;
    const timer = window.setTimeout(() => {
      setPhase("leaving");
    }, SPLASH_SHOW_MS);
    return () => window.clearTimeout(timer);
  }, [phase]);

  // Unmount sạch sau khi rèm sóng kéo lên hoàn tất
  useEffect(() => {
    if (phase !== "leaving") return;
    const timer = window.setTimeout(() => {
      setPhase("gone");
    }, SPLASH_LEAVE_MS + 60);
    return () => window.clearTimeout(timer);
  }, [phase]);

  // Rời `/` giữa chừng thì tắt ngay
  useEffect(() => {
    if ((phase === "shown" || phase === "leaving") && pathname !== "/") {
      clearBootstrapAttribute();
      setSplashActiveFlag(false);
      setPhase("gone");
    }
  }, [pathname, phase]);

  // Hỗ trợ Esc / Space / Enter để bỏ qua ngay lập tức
  useEffect(() => {
    if (phase !== "shown") return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" ||
        event.key === "Enter" ||
        event.key === " "
      ) {
        event.preventDefault();
        startLeave();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [phase, startLeave]);

  useEffect(() => {
    return () => {
      clearBootstrapAttribute();
      setSplashActiveFlag(false);
    };
  }, []);

  if (phase !== "shown" && phase !== "leaving") {
    return null;
  }

  const isLeaving = phase === "leaving";
  const givenName = extractGivenName(user?.fullName);

  return (
    <div
      data-brand-splash-overlay="true"
      data-no-print="true"
      aria-label={`${BRAND_TITLE} đang mở`}
      onClick={startLeave}
      style={{
        transform: isLeaving
          ? "translate3d(0, calc(-100% - 5.5rem), 0)"
          : "translate3d(0, 0, 0)",
      }}
      className={`fixed inset-0 z-[100] h-dvh w-full overflow-visible text-white select-none overscroll-contain transition-transform duration-[800ms] ease-[cubic-bezier(0.7,0,0.2,1)] will-change-transform print:hidden ${
        isLeaving ? "pointer-events-none cursor-default" : "cursor-pointer"
      }`}
    >
      {/* Phông nền bầu trời phòng lab chuyển sắc tự nhiên từ đêm sâu tới rạng sáng ấm dịu ở chân trời */}
      <div
        aria-hidden="true"
        className="absolute inset-0 isolate overflow-hidden bg-[linear-gradient(#081028,#102354_32%,#1e40af_60%,#60a5fa_84%,#bae6fd_94%,#fef3c7)]"
      >
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[42vh]"
          style={{
            background:
              "radial-gradient(ellipse 75% 55% at 50% 92%, rgba(254, 243, 199, 0.34), transparent 72%)",
          }}
        />

        {/* Hạt sáng phân tử lấp lánh dịu mắt */}
        <svg
          viewBox="0 0 1600 520"
          preserveAspectRatio="xMidYMin slice"
          fill="#ffffff"
          className="animate-splash-twinkle pointer-events-none absolute top-0 left-0 h-[56vh] w-full"
        >
          {MOLECULAR_STARS.map(([cx, cy, r, opacity]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} opacity={opacity} />
          ))}
        </svg>

        {/* Tầng sóng xa chuyển sắc mềm (50ms) */}
        <svg
          viewBox="0 0 1600 320"
          preserveAspectRatio="none"
          className="animate-splash-wave-up pointer-events-none absolute -bottom-0.5 left-0 w-full min-h-[15rem] sm:min-h-[19rem]"
          style={{ animationDelay: "50ms" }}
        >
          <defs>
            <linearGradient id={`${waveUid}-far`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0.72" />
            </linearGradient>
          </defs>
          <path
            fill={`url(#${waveUid}-far)`}
            d="M0 168C220 96 420 228 690 156C960 84 1180 218 1420 144C1510 116 1565 130 1600 142V320H0Z"
          />
        </svg>

        {/* Tầng sóng giữa chuyển sắc mượt (180ms) */}
        <svg
          viewBox="0 0 1600 260"
          preserveAspectRatio="none"
          className="animate-splash-wave-up pointer-events-none absolute -bottom-0.5 left-0 w-full min-h-[11rem] sm:min-h-[14rem]"
          style={{ animationDelay: "180ms" }}
        >
          <defs>
            <linearGradient id={`${waveUid}-mid`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1d4ed8" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#0f2356" stopOpacity="0.92" />
            </linearGradient>
          </defs>
          <path
            fill={`url(#${waveUid}-mid)`}
            d="M0 140C240 206 490 78 780 148C1070 218 1310 92 1600 154V260H0Z"
          />
        </svg>

        {/* Tầng tiền cảnh quang học hòa vào đáy rèm (320ms) */}
        <svg
          viewBox="0 0 1600 180"
          preserveAspectRatio="none"
          className="animate-splash-wave-up pointer-events-none absolute -bottom-0.5 left-0 w-full min-h-[6.5rem] sm:min-h-[8.5rem]"
          style={{ animationDelay: "320ms" }}
        >
          <defs>
            <linearGradient id={`${waveUid}-near`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#112457" />
              <stop offset="100%" stopColor="#091332" />
            </linearGradient>
          </defs>
          <path
            fill={`url(#${waveUid}-near)`}
            d="M0 84C280 26 520 132 840 76C1160 20 1380 118 1600 66V180H0Z"
          />
        </svg>
      </div>

      {/* Đường viền sóng mềm kéo theo đáy rèm khi vén lên */}
      <svg
        viewBox="0 0 1600 84"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute top-[calc(100%-1px)] left-0 h-20 w-full"
      >
        <path
          fill="#091332"
          d="M0 0H1600V24C1440 72 1260 12 1040 58C820 104 620 16 380 62C180 96 80 42 0 54Z"
        />
      </svg>

      {/* Lối thoát ẩn chuẩn A11y: tàng hình với mắt thường, chỉ hiện khi điều hướng bằng bàn phím (Tab) hoặc screen reader */}
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          startLeave();
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:right-4 focus:z-20 focus:min-h-10 focus:cursor-pointer focus:rounded-xl focus:border focus:border-white/30 focus:bg-[#0d1c47]/85 focus:px-4 focus:text-sm focus:font-semibold focus:text-white focus:outline-none focus:ring-2 focus:ring-white/70"
      >
        Bỏ qua màn chào
      </button>

      {/* Khối nội dung sân khấu trung tâm */}
      <div
        style={{
          transform: isLeaving
            ? "translate3d(0, -15vh, 0)"
            : "translate3d(0, -4vh, 0)",
        }}
        className={`relative z-10 grid h-full content-center justify-items-center px-6 text-center transition-[opacity,transform] duration-500 will-change-transform ${
          isLeaving ? "opacity-0" : "opacity-100"
        }`}
      >
        {/* Bình thủy tinh borosilicate + quầng sáng dịu + bóng tiếp xúc tĩnh (0 chi phí filter blur) */}
        <div className="relative mb-2 w-[min(11.5rem,42vw)] sm:w-[min(12.5rem,36vw)]">
          <span
            aria-hidden="true"
            className="animate-splash-pop pointer-events-none absolute inset-[-30%_-25%] bg-[radial-gradient(closest-side,rgba(125,211,252,0.34),rgba(94,234,212,0.12)_52%,transparent)]"
            style={{ animationDelay: "480ms", animationDuration: "1050ms" }}
          />
          <div
            className="animate-splash-bob will-change-transform"
            style={{ animationDelay: "1000ms" }}
          >
            <NaturalLabFlask />
          </div>
          <span
            aria-hidden="true"
            className="pointer-events-none mx-auto -mt-1 block h-3 w-24 rounded-full bg-[radial-gradient(closest-side,rgba(4,12,42,0.48),transparent)]"
          />
        </div>

        {/* Tên thương hiệu nhảy từng ký tự một */}
        <p
          aria-label={BRAND_TITLE}
          className="font-display font-extrabold flex overflow-hidden py-1 text-[clamp(2.65rem,10vw,5.1rem)] leading-[1.08] tracking-[-0.03em]"
        >
          {[...BRAND_TITLE].map((char, index) => {
            const isVnSuffix = index >= BRAND_TITLE.length - 2;
            return (
              <span
                key={`${char}-${index}`}
                aria-hidden="true"
                className={`animate-splash-letter ${
                  char === " " ? "w-[0.28em]" : ""
                } ${isVnSuffix ? "text-[#fde68a]" : "text-white"}`}
                style={{ animationDelay: `${600 + index * 42}ms` }}
              >
                {char === " " ? "\u00A0" : char}
              </span>
            );
          })}
        </p>

        {/* Slogan bay lên mượt */}
        <p
          className="animate-splash-rise mt-1 text-[clamp(0.95rem,2.5vw,1.2rem)] font-medium text-[#dbeafe]"
          style={{ animationDelay: "1120ms" }}
        >
          {BRAND_SLOGAN}
        </p>

        {/* Lời chào cá nhân hóa theo tài khoản đăng nhập */}
        <p
          className="animate-splash-rise mt-6 text-sm sm:text-base font-semibold text-white/95"
          style={{ animationDelay: "1420ms" }}
        >
          {givenName
            ? `Chào ${givenName}, đang mở phòng thí nghiệm của bạn`
            : "Đang pha chế dung dịch và dựng mô hình 3D..."}
        </p>

        {/* Ống thủy tinh chuẩn độ mini (100% GPU scaleX, khớp chất kính của bình phía trên) */}
        <GlassBuretteMeter />
      </div>
    </div>
  );
}
