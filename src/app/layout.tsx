import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, Playfair_Display } from "next/font/google";
import "./globals.css";

const bodyFont = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-body",
});

const displayFont = Playfair_Display({
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700"],
  display: "swap",
  variable: "--font-display",
});

export const metadata: Metadata = {
  applicationName: "BLOCK F FOOTBALL CLUB",
  title: { default: "BLOCK F FOOTBALL CLUB", template: "%s · BLOCK F FOOTBALL CLUB" },
  description: "Thống kê cầu thủ, kết quả trận đấu và bảng xếp hạng Block F Football Club.",
  icons: { icon: "/block-f-logo.png" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#093d2d" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="vi" className={`${bodyFont.variable} ${displayFont.variable}`}><body>{children}</body></html>;
}
