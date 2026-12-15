import styles from "./admin.module.css";

export default function AdminLoading() {
  return <div className={styles.card} role="status">Đang tải trang quản trị…</div>;
}
