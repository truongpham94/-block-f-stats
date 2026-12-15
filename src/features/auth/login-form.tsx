"use client";

import { useActionState } from "react";
import { signIn } from "./actions";
import styles from "@/app/admin/admin.module.css";

export function LoginForm({ message }: { message?: string }) {
  const [error, submit, pending] = useActionState(signIn, "");

  return (
    <form action={submit} className={styles.stack} aria-busy={pending}>
      <label className={styles.field}>
        Email
        <input name="email" type="email" autoComplete="username" required maxLength={254} />
      </label>
      <label className={styles.field}>
        Mật khẩu
        <input name="password" type="password" autoComplete="current-password" required maxLength={1024} />
      </label>
      {(error || message) && <p className={styles.error} role="alert">{error || message}</p>}
      <button className={styles.primary} disabled={pending} type="submit">
        {pending ? "Đang đăng nhập…" : "Đăng nhập"}
      </button>
    </form>
  );
}
