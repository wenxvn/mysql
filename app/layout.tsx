import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "高校社团管理系统",
  description: "本地运行的高校社团管理后台系统",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
