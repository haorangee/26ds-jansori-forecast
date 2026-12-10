import type { Metadata, Viewport } from "next";
import { Noto_Sans_KR } from "next/font/google";
import "@/styles/jansori.css";

// 한글 글리프는 subsets 목록에 없어서 미리 불러오기(preload)를 끄고, 필요할 때 받아 온다.
const noto = Noto_Sans_KR({
  variable: "--font-noto",
  preload: false,
  display: "swap",
});

export const metadata: Metadata = {
  title: "잔소리 예보",
  description: "혼자 살아도, 혼자 챙기지 않도록. 공공데이터로 챙겨 주는 의·식·주 생활 알림",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#EEF1F7",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={noto.variable}>
      <body>{children}</body>
    </html>
  );
}
