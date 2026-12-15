import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "ChemVerse VN — Nền Tảng Học Tập & Luyện Thi Hóa Học THPT 2025";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const PILLS = [
  { label: "Chuẩn GDPT 2018", bg: "#EFF6FF", color: "#1D4ED8", border: "#BFDBFE" },
  { label: "Danh pháp IUPAC", bg: "#F0FDFA", color: "#0F766E", border: "#99F6E4" },
  { label: "Phòng Lab Ảo & 3D", bg: "#FFF7ED", color: "#C2410C", border: "#FED7AA" },
  { label: "Gia sư AI Socratic", bg: "#F0FDF4", color: "#15803D", border: "#BBF7D0" },
];

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(145deg, #FFFFFF 0%, #F8FAFC 55%, #EFF6FF 100%)",
          color: "#0F172A",
          fontFamily: "sans-serif",
          padding: "56px 72px",
          position: "relative",
        }}
      >
        {/* Thanh nhấn mảnh Vibrant Lab phía trên */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: "10px",
            background: "linear-gradient(90deg, #2563EB 0%, #0D9488 68%, #F97316 100%)",
            display: "flex",
          }}
        />

        {/* Brand Lockup: Natural Hex-Flask + ChemVerse VN */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "24px",
            marginBottom: "34px",
          }}
        >
          <svg
            width="104"
            height="104"
            viewBox="0 0 64 64"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="ogHex" x1="12" y1="6" x2="54" y2="58" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#3272F6" />
                <stop offset="48%" stopColor="#2563EB" />
                <stop offset="100%" stopColor="#1B3FA8" />
              </linearGradient>
              <linearGradient id="ogLiq" x1="22" y1="35" x2="42" y2="48" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#2DD4BF" />
                <stop offset="55%" stopColor="#14B8A6" />
                <stop offset="100%" stopColor="#0D9488" />
              </linearGradient>
              <linearGradient id="ogSpark" x1="33" y1="10" x2="38" y2="16" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FBBF24" />
                <stop offset="100%" stopColor="#F97316" />
              </linearGradient>
            </defs>
            <path
              d="M26.5 5.2Q32 2 37.5 5.2L52.5 13.8Q58 17 58 23.4V40.6Q58 47 52.5 50.2L37.5 58.8Q32 62 26.5 58.8L11.5 50.2Q6 47 6 40.6V23.4Q6 17 11.5 13.8Z"
              fill="url(#ogHex)"
            />
            <rect x="24.2" y="18.2" width="15.6" height="3.6" rx="1.8" fill="#FFFFFF" />
            <path
              d="M26.8 20.8V25.4C26.8 27.3 26.1 28.9 25.0 30.8L17.2 43.4C15.4 46.4 17.2 49.4 20.7 49.4H43.3C46.8 49.4 48.6 46.4 46.8 43.4L39.0 30.8C37.9 28.9 37.2 27.3 37.2 25.4V20.8H26.8Z"
              fill="#FFFFFF"
            />
            <path
              d="M24.2 37.0C27.6 35.1 30.8 36.4 33.4 38.1C36.2 39.9 38.8 39.6 40.8 38.4L44.2 44.0C45.2 45.6 44.1 46.8 42.3 46.8H21.7C19.9 46.8 18.8 45.6 19.8 44.0L24.2 37.0Z"
              fill="url(#ogLiq)"
            />
            <path
              d="M24.8 38.4C28.0 36.8 30.8 38.0 33.4 39.6C36.0 41.2 38.4 40.9 40.4 39.8C38.5 41.9 35.7 42.2 33.0 40.6C30.4 39.0 27.9 38.0 24.8 38.4Z"
              fill="#CCFBF1"
              fillOpacity="0.52"
            />
            <circle cx="26.5" cy="42.5" r="1.65" fill="#FFFFFF" fillOpacity="0.9" />
            <circle cx="30.6" cy="33.4" r="2.0" fill="#14B8A6" />
            <circle cx="34.2" cy="29.4" r="1.35" fill="#2DD4BF" />
            <circle cx="35.6" cy="12.4" r="2.8" fill="url(#ogSpark)" />
          </svg>

          <div
            style={{
              fontSize: "68px",
              fontWeight: 800,
              letterSpacing: "-1.5px",
              display: "flex",
              alignItems: "center",
              color: "#0F172A",
            }}
          >
            <span>ChemVerse</span>
            <span style={{ color: "#2563EB", marginLeft: "14px" }}>VN</span>
          </div>
        </div>

        {/* Headline */}
        <div
          style={{
            fontSize: "38px",
            fontWeight: 700,
            color: "#0F172A",
            textAlign: "center",
            maxWidth: "960px",
            lineHeight: 1.3,
            marginBottom: "28px",
            display: "flex",
          }}
        >
          Học Hóa học THPT bằng cách tự tay làm thí nghiệm
        </div>

        {/* Feature Pills */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "14px",
          }}
        >
          {PILLS.map((pill) => (
            <div
              key={pill.label}
              style={{
                display: "flex",
                alignItems: "center",
                padding: "10px 20px",
                borderRadius: "999px",
                background: pill.bg,
                color: pill.color,
                border: `1.5px solid ${pill.border}`,
                fontSize: "20px",
                fontWeight: 600,
              }}
            >
              {pill.label}
            </div>
          ))}
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
