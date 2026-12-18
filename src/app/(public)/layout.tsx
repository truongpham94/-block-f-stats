import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { BottomNavigation } from "@/components/layout/bottom-navigation";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="public-shell">
      <a className="skip-link" href="#main-content">Chuyển đến nội dung chính</a>
      {children}
      <footer className="public-footer">
        <Link href="/admin/login">Quản trị viên</Link>
      </footer>
      <Suspense><BottomNavigation /></Suspense>
    </div>
  );
}
