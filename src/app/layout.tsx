import type { Metadata } from "next";
import { headers } from "next/headers";
import { Be_Vietnam_Pro, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { SessionGuardProvider } from "@/components/security/SessionGuardProvider";
import { isSimulatedInboxAllowed } from "@/lib/mailer";
import { TopSecurityNavbar } from "@/components/layout/TopSecurityNavbar";
import { Footer } from "@/components/layout/Footer";
import { FloatingChemCopilot } from "@/components/ai/FloatingChemCopilot";
import { SimulatedGmailWidget } from "@/components/security/SimulatedGmailWidget";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { RouteProgressBar } from "@/components/motion/RouteProgressBar";
import { BrandSplash } from "@/components/motion/BrandSplash";

// Font đồng bộ cho cả UI lẫn tiêu đề: thiết kế riêng cho dấu tiếng Việt nên dấu kép (ằ, ự, ệ) cân đối ở mọi cỡ chữ,
// đồng thời giảm tải 1 họ webfont giúp cải thiện LCP.
const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-be-vietnam",
  display: "swap",
});

// Chỉ dùng cho khối code / OTP thật nên không preload.
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL("https://chem-verse-vn.vercel.app"),
  title: {
    default: "ChemVerse VN — Học & Luyện Thi Hóa Học THPT 2025",
    template: "%s | ChemVerse VN",
  },
  description:
    "Học Hóa học THPT (10, 11, 12) chuẩn GDPT 2018: phòng lab ảo 3D, bảng tuần hoàn IUPAC, luyện đề 2025 & Gia sư AI.",
  keywords: [
    "ChemVerse VN",
    "ChemVerse Vietnam",
    "Hóa học THPT",
    "Luyện thi Hóa 2025",
    "Đề thi Hóa 2025",
    "Bảng tuần hoàn",
    "GDPT 2018",
    "Phòng thí nghiệm ảo",
    "Gia sư AI Hóa học",
    "Model Context Protocol",
    "MCP",
  ],
  alternates: {
    canonical: "https://chem-verse-vn.vercel.app",
  },
  openGraph: {
    title: "ChemVerse VN — Học & Luyện Thi Hóa Học THPT 2025",
    description:
      "Học Hóa học THPT (10, 11, 12) chuẩn GDPT 2018: phòng lab ảo 3D, bảng tuần hoàn IUPAC, luyện đề 2025 & Gia sư AI.",
    url: "https://chem-verse-vn.vercel.app",
    siteName: "ChemVerse VN",
    locale: "vi_VN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "ChemVerse VN — Học & Luyện Thi Hóa Học THPT 2025",
    description:
      "Học Hóa học THPT (10, 11, 12) chuẩn GDPT 2018: phòng lab ảo 3D, bảng tuần hoàn IUPAC, luyện đề 2025 & Gia sư AI.",
  },
  icons: {
    icon: [
      { url: "/logo.svg?v=2", type: "image/svg+xml" },
      { url: "/icon?v=2", type: "image/png", sizes: "64x64" },
    ],
    shortcut: "/icon?v=2",
    apple: "/apple-icon?v=2",
  },
};

const jsonLdData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://chem-verse-vn.vercel.app/#organization",
      name: "ChemVerse VN",
      alternateName: "ChemVerse Vietnam",
      url: "https://chem-verse-vn.vercel.app",
      logo: "https://chem-verse-vn.vercel.app/logo.svg",
      sameAs: ["https://github.com/giakietdev/ChemVerseVN"],
      contactPoint: [
        {
          "@type": "ContactPoint",
          telephone: "+84-24-3869-2025",
          email: "support@chemverse.vn",
          contactType: "customer support",
          areaServed: "VN",
          availableLanguage: ["vi", "en"],
        },
      ],
      address: {
        "@type": "PostalAddress",
        streetAddress: "Số 1 Đại Cồ Việt, Phường Bách Khoa",
        addressLocality: "Hai Bà Trưng",
        addressRegion: "Hà Nội",
        postalCode: "100000",
        addressCountry: "VN",
      },
    },
    {
      "@type": "WebSite",
      "@id": "https://chem-verse-vn.vercel.app/#website",
      url: "https://chem-verse-vn.vercel.app",
      name: "ChemVerse VN",
      description: "Nền tảng Học tập, Ôn tập & Luyện thi Hóa học THPT 2025 (GDPT 2018)",
      publisher: {
        "@id": "https://chem-verse-vn.vercel.app/#organization",
      },
      inLanguage: "vi-VN",
    },
    {
      "@type": "SoftwareApplication",
      "@id": "https://chem-verse-vn.vercel.app/#software",
      name: "ChemVerse VN",
      alternateName: "ChemVerse Vietnam",
      applicationCategory: "EducationalApplication",
      operatingSystem: "All modern web browsers",
      url: "https://chem-verse-vn.vercel.app",
      description:
        "Nền tảng học tập, ôn tập và luyện thi môn Hóa học cấp 3 (Lớp 10, 11, 12) theo Chương trình GDPT 2018 và cấu trúc đề thi Tốt nghiệp THPT từ 2025.",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "VND",
        availability: "https://schema.org/InStock",
      },
      author: {
        "@id": "https://chem-verse-vn.vercel.app/#organization",
      },
      publisher: {
        "@id": "https://chem-verse-vn.vercel.app/#organization",
      },
    },
  ],
};

// Script khởi động siêu nhẹ (chạy đồng bộ trong <head> trước first paint) để chống nháy FOUC
// cho màn chào thương hiệu trên Trang chủ `/`. Có CSP nonce + tự gỡ sau 2.2s để không bao giờ kẹt màn.
const BRAND_SPLASH_BOOTSTRAP = `(function(){try{if(location.pathname==="/"&&!sessionStorage.getItem("chemverse:splash:v1")&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.dataset.brandSplash="pending";setTimeout(function(){if(document.documentElement.dataset.brandSplash==="pending"){delete document.documentElement.dataset.brandSplash;}},2200);}}catch(e){}})();`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Đọc nonce CSP do middleware gắn per-request; đồng thời kích hoạt dynamic rendering
  // để Next.js 15 tự động gán thuộc tính nonce cho các thẻ <script> hydration nội bộ.
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html lang="vi" className={`${beVietnamPro.variable} ${jetbrainsMono.variable}`} suppressHydrationWarning>
      <head>
        {/* Trình duyệt ẩn giá trị nonce khỏi DOM sau khi áp CSP (chống rò nonce qua CSS/attr selector),
            nên client luôn thấy nonce="" khác với HTML server → React báo hydration mismatch.
            suppressHydrationWarning chỉ bỏ qua đúng thuộc tính của thẻ này, không ảnh hưởng con khác. */}
        <script
          type="application/ld+json"
          nonce={nonce}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdData) }}
        />
        <script
          nonce={nonce}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: BRAND_SPLASH_BOOTSTRAP }}
        />
      </head>
      <body className="min-h-screen bg-canvas text-ink antialiased font-sans flex flex-col">
        <SessionGuardProvider simulatedInboxEnabled={isSimulatedInboxAllowed()}>
          <MotionProvider>
            <BrandSplash />
            <RouteProgressBar />
            <TopSecurityNavbar />
            <div className="flex-1">{children}</div>
            <Footer />
            <FloatingChemCopilot />
            <SimulatedGmailWidget />
          </MotionProvider>
        </SessionGuardProvider>
      </body>
    </html>
  );
}
