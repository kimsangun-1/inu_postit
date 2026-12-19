import type { Metadata, Viewport } from "next";
import { Noto_Sans_KR } from "next/font/google";
import "./globals.css";
import MobileFrame from "@/components/MobileFrame";

const notoSansKr = Noto_Sans_KR({
  variable: "--font-noto-sans-kr",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "INU 포스트잇 소개팅",
  description: "인천대학교 캠퍼스 포스트잇 소개팅 — 설레는 한 장의 포스트잇으로 시작하는 인연",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#0B2545",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className={`${notoSansKr.variable} antialiased`}>
      <body className="min-h-dvh bg-[#061A33] text-[#1C1917]">
        <MobileFrame>{children}</MobileFrame>
      </body>
    </html>
  );
}
