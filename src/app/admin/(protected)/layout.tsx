import Link from "next/link";
import type { ReactNode } from "react";
import { AdminNavigation } from "@/features/admin/navigation";
import { requireAdmin } from "@/features/auth/access";
import { SignOutForm } from "@/features/auth/sign-out-form";
import styles from "../admin.module.css";

export default async function ProtectedAdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();

  return (
    <>
      <AdminNavigation />
      {children}
      <footer className={styles.footer}>
        <Link href="/" className={styles.textLink}>Về trang chủ</Link>
        <SignOutForm />
      </footer>
    </>
  );
}
