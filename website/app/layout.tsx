import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SnapSQL - 빠르고 직관적인 범용 DB 클라이언트",
  description:
    "SnapSQL은 PostgreSQL, MariaDB, H2를 지원하는 Electron 기반 DB 클라이언트입니다. 빠른 데이터 조회, 직접 편집, SQL 실행에 집중했습니다.",
  icons: {
    icon: "/snapsql_logo.svg",
    shortcut: "/snapsql_logo.svg",
    apple: "/snapsql_logo.svg",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
