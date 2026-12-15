import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminAccess } from "@/features/auth/access";
import { LoginForm } from "@/features/auth/login-form";
import { firstParam, type SearchParams } from "@/lib/period";
import styles from "../admin.module.css";

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = await searchParams;
  const reason = firstParam(query.reason);
  const access = await getAdminAccess();
  if (access.status === "authorized" && reason !== "signout") redirect("/admin");

  const message = reason === "signout"
    ? "Chưa thể đăng xuất. Hãy thử lại từ trang quản trị."
    : access.status === "forbidden" || reason === "forbidden"
      ? "Tài khoản này chưa có quyền quản trị Block F."
      : access.status === "unavailable"
        ? "Tạm thời không thể kiểm tra phiên đăng nhập."
        : undefined;

  return (
    <section className={`${styles.card} ${styles.login}`}>
      <Image src="/block-f-logo.png" alt="" width={92} height={110} />
      <h1>Quản trị Block F</h1>
      {access.status === "authorized" && reason === "signout"
        ? (
          <div className={styles.stack}>
            <p className={styles.error} role="alert">{message}</p>
            <Link href="/admin" className={styles.primary}>Về trang quản trị</Link>
          </div>
        )
        : <LoginForm message={message} />}
      <Link className={styles.textLink} href="/">Về trang chủ</Link>
    </section>
  );
}
