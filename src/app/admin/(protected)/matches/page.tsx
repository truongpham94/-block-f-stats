import Link from "next/link";
import { AdminEmpty, AdminHeading } from "@/features/admin/heading";
import { formatLocalDate, statuses } from "@/features/admin/labels";
import { DeleteMatchButton } from "@/features/admin-matches/delete-button";
import { requireAdmin } from "@/features/auth/access";
import { firstParam, type SearchParams } from "@/lib/period";
import styles from "../../admin.module.css";

export const metadata = { title: "Quản lý trận đấu" };

export default async function AdminMatchesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [{ client }, query] = await Promise.all([requireAdmin(), searchParams]);
  const { data: matches, error } = await client.from("matches")
    .select("id,played_on,status,venue,version,match_teams(color,score)")
    .order("played_on", { ascending: false }).order("created_at", { ascending: false }).order("id");

  if (error) throw new Error("Admin matches could not be loaded");

  const status = firstParam(query.status);
  const notice = status === "saved" ? "Đã lưu kết quả và cập nhật thống kê." : status === "deleted" ? "Đã xóa trận đấu và cập nhật thống kê." : "";

  return (
    <>
      <AdminHeading action={<Link href="/admin/matches/new" className={styles.primary}>Nhập kết quả</Link>}>Quản lý trận đấu</AdminHeading>
      {notice && <p role="status" className={styles.notice}>{notice}</p>}
      {matches.length ? (
        <ul className={styles.list}>
          {matches.map(({ id, played_on, venue, version, status, match_teams }) => {
            const date = formatLocalDate(played_on);
            const red = match_teams.find(({ color }) => color === "red");
            const blue = match_teams.find(({ color }) => color === "blue");

            return (
              <li key={id} className={`${styles.card} ${styles.stack}`}>
                <div className={`${styles.row} ${styles.between}`}>
                  <div>
                    <strong>{date}</strong>
                    <p className={styles.muted}>{venue}</p>
                    <span className={`${styles.badge} ${status === "published" ? styles.published : ""}`}>{statuses[status]}</span>
                  </div>
                  <span className={styles.score} aria-label={red && blue ? `Đội đỏ ${red.score}, đội xanh ${blue.score}` : "Chưa có tỷ số"}>
                    {red && blue ? `${red.score} : ${blue.score}` : "—"}
                  </span>
                </div>
                <div className={styles.row}>
                  <Link aria-label={`Sửa trận ngày ${date}`} href={`/admin/matches/${id}/edit`} className={styles.secondary}>Sửa</Link>
                  <DeleteMatchButton id={id} version={version} date={date} />
                </div>
              </li>
            );
          })}
        </ul>
      ) : <AdminEmpty>Chưa có trận đấu.</AdminEmpty>}
    </>
  );
}
