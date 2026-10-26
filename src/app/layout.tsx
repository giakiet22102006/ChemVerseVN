import type { Metadata } from "next";
import "./globals.css";
import { SessionGuardProvider } from "@/components/security/SessionGuardProvider";
import { SimulatedGmailWidget } from "@/components/security/SimulatedGmailWidget";
import { TopSecurityNavbar } from "@/components/layout/TopSecurityNavbar";

export const metadata: Metadata = {
  title: "ChemVerse VN — Nền tảng Học tập, Ôn tập & Luyện thi Hóa học THPT 2025",
  description:
    "Nền tảng học tập, ôn tập và luyện thi môn Hóa học cấp 3 (Lớp 10, 11, 12) theo Chương trình GDPT 2018 và cấu trúc đề thi Tốt nghiệp THPT từ 2025.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className="dark">
      <body className="min-h-screen benzene-hex-bg text-slate-100 antialiased">
        <SessionGuardProvider>
          <TopSecurityNavbar />
          {children}
          <SimulatedGmailWidget />
        </SessionGuardProvider>
      </body>
    </html>
  );
}
