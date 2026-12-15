import Link from "next/link";
import styles from "./admin.module.css";

export default function AdminNotFound() {
  return (
    <section className={`${styles.card} ${styles.stack}`}>
      <h1>Không tìm thấy dữ liệu</h1>
      <Link className={styles.textLink} href="/admin">Về trang quản trị</Link>
    </section>
  );
}
