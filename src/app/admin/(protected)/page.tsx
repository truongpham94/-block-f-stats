import { ClipboardList, Download, Plus, UsersRound } from "lucide-react";
import Link from "next/link";
import { AdminHeading } from "@/features/admin/heading";
import { requireAdmin } from "@/features/auth/access";
import styles from "../admin.module.css";

const actions = [
  { href: "/admin/matches/new", label: "Nhập kết quả", Icon: Plus },
  { href: "/admin/players", label: "Quản lý cầu thủ", Icon: UsersRound },
  { href: "/admin/matches", label: "Quản lý trận đấu", Icon: ClipboardList },
  { href: "/admin/reports", label: "Xuất báo cáo", Icon: Download },
];

export default async function AdminPage() {
  const { client } = await requireAdmin();
  const [players, matches, drafts] = await Promise.all([
    client.from("players").select("id", { head: true, count: "exact" }).eq("is_deleted", false),
    client.from("matches").select("id", { head: true, count: "exact" }),
    client.from("matches").select("id", { head: true, count: "exact" }).eq("status", "draft"),
  ]);

  if (players.error || matches.error || drafts.error) throw new Error("Admin totals could not be loaded");

  return (
    <>
      <AdminHeading>Bảng điều khiển</AdminHeading>
      <div className={styles.stats}>
        {[[players.count, "Cầu thủ"], [matches.count, "Trận đấu"], [drafts.count, "Bản nháp"]].map(([count, label]) => (
          <div key={label} className={styles.stat}><strong>{count}</strong><span>{label}</span></div>
        ))}
      </div>
      <div className={`${styles.card} ${styles.shortcuts}`}>
        {actions.map(({ href, label, Icon }) => (
          <Link key={href} className={styles.shortcut} href={href}><Icon aria-hidden="true" size={20} />{label}</Link>
        ))}
      </div>
    </>
  );
}
