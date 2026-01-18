import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google"; // 기존 폰트 유지
import "./globals.css";
import Header from "@/components/Header";
import AccessLogger from "@/components/AccessLogger";
import AuthObserver from "@/components/AuthObserver"; // 새로 만든 로그인 감시자

// 기존 Geist 폰트 설정 그대로 유지
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// 사이트 메타데이터 (SCIIT 이름으로 업데이트)
export const metadata: Metadata = {
  title: "SCIIT - 과학 실험 교육 플랫폼",
  description: "과학 실험 교육의 새로운 표준, SCIIT",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased pt-16 text-black`}>
        {/* 백그라운드에서 로그인을 감시하고 대시보드로 보내주는 컴포넌트 */}
        <AuthObserver /> 
        
        {/* 기존에 있던 접근 로그 기록기 */}
        <AccessLogger />
        
        {/* 상단 헤더 영역 */}
        <Header />
        
        <main>{children}</main>
      </body>
    </html>
  );
}