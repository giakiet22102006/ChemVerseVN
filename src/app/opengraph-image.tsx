import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "ChemVerse VN — Nền Tảng Học Tập & Luyện Thi Hóa Học THPT 2025";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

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
          background: "linear-gradient(135deg, #070B14 0%, #0F172A 100%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
          padding: "40px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "20px",
            marginBottom: "28px",
          }}
        >
          <div
            style={{
              fontSize: "64px",
              fontWeight: 900,
              letterSpacing: "-1px",
              display: "flex",
              alignItems: "center",
            }}
          >
            <span>ChemVerse</span>
            <span style={{ color: "#00F5D4", marginLeft: "12px" }}>VN</span>
          </div>
        </div>
        <div
          style={{
            fontSize: "36px",
            fontWeight: 800,
            color: "#F8FAFC",
            textAlign: "center",
            maxWidth: "960px",
            lineHeight: 1.3,
            marginBottom: "20px",
          }}
        >
          Chinh Phục Hóa Học THPT &amp; Kỳ Thi Tốt Nghiệp 2025+
        </div>
        <div
          style={{
            fontSize: "22px",
            color: "#94A3B8",
            textAlign: "center",
            maxWidth: "850px",
          }}
        >
          Chuẩn GDPT 2018 • Danh Pháp Quốc Tế IUPAC • Phòng Lab Ảo 3D • Gia Sư AI Socratic
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
