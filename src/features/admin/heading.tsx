import type { ReactNode } from "react";
import styles from "@/app/admin/admin.module.css";

export function AdminHeading({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className={styles.heading}>
      <h1>{children}</h1>
      {action}
    </div>
  );
}

export function AdminEmpty({ children }: { children: ReactNode }) {
  return <p className={`${styles.card} ${styles.empty}`}>{children}</p>;
}
