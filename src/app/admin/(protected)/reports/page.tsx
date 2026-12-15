import { Download } from "lucide-react";
import { SeasonFilter } from "@/components/shared/season-filter";
import { AdminEmpty, AdminHeading } from "@/features/admin/heading";
import { requireAdmin } from "@/features/auth/access";
import { getReportData } from "@/features/reports/data";
import { getPeriod, periodParams, type SearchParams } from "@/lib/period";
import styles from "../../admin.module.css";

export const metadata = { title: "Xuất báo cáo" };

export default async function AdminReportPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [{ client }, query] = await Promise.all([requireAdmin(), searchParams]);
  const period = await getPeriod(client, query);
  const data = await getReportData(client, period);
  const download = new URLSearchParams(periodParams(period));

  return (
    <>
      <AdminHeading>Xuất báo cáo</AdminHeading>
      <SeasonFilter period={period} path="/admin/reports" />
      <section className={`${styles.card} ${styles.stack}`} aria-labelledby="report-summary">
        <h2 id="report-summary">Tổng kết thành tích</h2>
        <p className={styles.muted}>{data.matches.length} trận đã công bố · {data.players.length} hồ sơ cầu thủ</p>
        <a className={styles.primary} href={`/admin/reports/download?${download}`}>
          <Download aria-hidden="true" size={18} /> Tải Excel (.xlsx)
        </a>
      </section>
      {data.matches.length ? (
        <div className={styles.card}>
          <table className={styles.table}>
            <caption className={styles.tableCaption}>Thống kê cầu thủ trong kỳ</caption>
            <thead>
              <tr><th scope="col">Cầu thủ</th><th scope="col">Trận</th><th scope="col">Bàn</th><th scope="col">KT</th><th scope="col">CAP</th></tr>
            </thead>
            <tbody>
              {data.players.filter(({ appearances }) => appearances > 0)
                .sort((a, b) => b.goals - a.goals || b.assists - a.assists)
                .map((player) => (
                  <tr key={player.player_id}>
                    <th scope="row">{player.name}</th><td>{player.appearances}</td><td>{player.goals}</td><td>{player.assists}</td><td>{player.captain_appearances}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      ) : <AdminEmpty>Chưa có trận đã công bố trong kỳ này.</AdminEmpty>}
    </>
  );
}
