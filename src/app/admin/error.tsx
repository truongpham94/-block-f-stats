"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition } from "react";
import styles from "./admin.module.css";

export default function AdminError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const router = useRouter();

  function retry() {
    startTransition(() => {
      router.refresh();
      reset();
    });
  }

  return (
    <section className={`${styles.card} ${styles.stack}`} role="alert">
      <h1>Chưa thể tải trang quản trị</h1>
      <p>Vui lòng thử lại sau.</p>
      <div className={styles.row}>
        <button className={styles.primary} type="button" onClick={retry}>Thử lại</button>
        <Link href="/" className={styles.textLink}>Về trang chủ</Link>
      </div>
    </section>
  );
}
