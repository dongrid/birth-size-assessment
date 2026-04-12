import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "体格指数判定",
  description: "新生児の体格指数（SD値・パーセンタイル・SGA/AGA/LFD/HFD分類）を在胎週数・性別・出生順位から判定します",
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
