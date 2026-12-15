import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Block F FC", template: "%s · Block F FC" },
  description: "Thống kê cầu thủ, kết quả trận đấu và bảng xếp hạng Block F Football Club.",
  icons: { icon: "/block-f-logo.png" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#093d2d" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="vi"><body>{children}</body></html>;
}
