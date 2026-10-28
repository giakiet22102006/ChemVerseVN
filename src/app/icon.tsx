import { ImageResponse } from "next/og";

export const size = {
  width: 32,
  height: 32,
};
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0A0F1D",
          borderRadius: "8px",
          border: "1.5px solid rgba(0, 245, 212, 0.7)",
        }}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Orbital ellipse 1 (Neon Mint #00F5D4) */}
          <ellipse
            cx="12"
            cy="12"
            rx="9.5"
            ry="4.2"
            transform="rotate(-30 12 12)"
            stroke="#00F5D4"
            strokeWidth="1.6"
          />
          {/* Orbital ellipse 2 (Electric Purple #A855F7) */}
          <ellipse
            cx="12"
            cy="12"
            rx="9.5"
            ry="4.2"
            transform="rotate(30 12 12)"
            stroke="#A855F7"
            strokeWidth="1.6"
          />
          {/* Orbital ellipse 3 (Vertical Axis) */}
          <ellipse
            cx="12"
            cy="12"
            rx="4.2"
            ry="9.5"
            stroke="#38BDF8"
            strokeWidth="1.4"
          />
          {/* Glowing Chemistry Nucleus Center */}
          <circle cx="12" cy="12" r="2.8" fill="#00F5D4" />
          <circle cx="12" cy="12" r="1.3" fill="#FFFFFF" />
        </svg>
      </div>
    ),
    {
      ...size,
    }
  );
}
