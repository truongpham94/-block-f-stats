import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./admin.module.css";

export const metadata: Metadata = {
  title: { default: "Quản trị Block F", template: "%s · Quản trị Block F" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className={styles.shell}>
      <a className={styles.skip} href="#admin-content">Đến nội dung</a>
      <header className={styles.header}>
        <Link href="/" className={styles.brand}>
          <Image src="/block-f-logo.png" alt="" width={58} height={66} priority />
          <span>
            <span className={styles.eyebrow}>Football · Friends · Family</span>
            <span className={styles.brandName}>BLOCK F FC</span>
            <span className={styles.brandSubtitle}>Quản trị câu lạc bộ</span>
          </span>
        </Link>
      </header>
      <main id="admin-content" className={styles.main} tabIndex={-1}>{children}</main>
    </div>
  );
}
