import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "出生時体格評価",
  description: "出生時の体格指標（SD・パーセンタイル）と分類を算出",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
