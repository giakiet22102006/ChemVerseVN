import type { Metadata } from "next";
import { headers } from "next/headers";
import { Be_Vietnam_Pro, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { SessionGuardProvider } from "@/components/security/SessionGuardProvider";
import { TopSecurityNavbar } from "@/components/layout/TopSecurityNavbar";
import { Footer } from "@/components/layout/Footer";
import { CosmicChemBackground } from "@/components/effects/CosmicChemBackground";
import { FloatingChemCopilot } from "@/components/ai/FloatingChemCopilot";
import { SimulatedGmailWidget } from "@/components/security/SimulatedGmailWidget";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-mono",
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
    icon: "/icon",
    apple: "/apple-icon",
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
      logo: "https://chem-verse-vn.vercel.app/icon",
      sameAs: [
        "https://github.com/chemverse-vn",
        "https://facebook.com/chemversevn",
      ],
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

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Đọc nonce CSP do middleware gắn per-request; đồng thời kích hoạt dynamic rendering
  // để Next.js 15 tự động gán thuộc tính nonce cho các thẻ <script> hydration nội bộ.
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html lang="vi" className={`dark ${beVietnamPro.variable} ${jetbrainsMono.variable}`}>
      <head>
        <script
          type="application/ld+json"
          nonce={nonce}
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdData) }}
        />
      </head>
      <body className="min-h-screen benzene-hex-bg text-slate-100 antialiased selection:bg-[#00F5D4]/30 selection:text-white font-sans flex flex-col justify-between">
        <SessionGuardProvider>
          <CosmicChemBackground />
          <TopSecurityNavbar />
          <div className="flex-1">
            {children}
          </div>
          <Footer />
          <FloatingChemCopilot />
          <SimulatedGmailWidget />
        </SessionGuardProvider>
      </body>
    </html>
  );
}
