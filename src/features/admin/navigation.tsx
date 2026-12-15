"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "@/app/admin/admin.module.css";

const links = [
  { href: "/admin", label: "Tổng quan" },
  { href: "/admin/players", label: "Cầu thủ" },
  { href: "/admin/matches", label: "Trận đấu" },
  { href: "/admin/reports", label: "Báo cáo" },
];

export function AdminNavigation() {
  const pathname = usePathname();
  return (
    <nav className={styles.nav} aria-label="Quản trị">
      {links.map(({ href, label }) => {
        const current = href === pathname || (href !== "/admin" && pathname.startsWith(`${href}/`));
        return <Link key={href} href={href} aria-current={current ? "page" : undefined}>{label}</Link>;
      })}
    </nav>
  );
}
