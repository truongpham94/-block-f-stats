import { Suspense, type ReactNode } from "react";
import { BottomNavigation } from "@/components/layout/bottom-navigation";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="public-shell">
      <a className="skip-link" href="#main-content">Chuyển đến nội dung chính</a>
      {children}
      <Suspense><BottomNavigation /></Suspense>
    </div>
  );
}
