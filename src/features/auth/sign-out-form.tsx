"use client";

import { useFormStatus } from "react-dom";
import { signOut } from "./actions";
import styles from "@/app/admin/admin.module.css";

function SignOutButton() {
  const { pending } = useFormStatus();
  return <button type="submit" className={styles.secondary} disabled={pending}>{pending ? "Đang đăng xuất…" : "Đăng xuất"}</button>;
}

export function SignOutForm() {
  return <form action={signOut}><SignOutButton /></form>;
}
