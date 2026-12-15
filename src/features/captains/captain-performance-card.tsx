import { showPercent } from "@/features/statistics/presentation";
import type { PlayerStats } from "@/features/statistics/public-data";

type Props = Pick<PlayerStats, "captain_appearances" | "captain_win_rate" | "captain_wins" | "captain_draws" | "captain_losses">;

export function CaptainPerformanceCard({
  captain_appearances: appearances,
  captain_win_rate: winRate,
  captain_wins: wins,
  captain_draws: draws,
  captain_losses: losses,
}: Props) {
  const parts = [
    { value: wins, className: "bar-win" },
    { value: draws, className: "bar-draw" },
    { value: losses, className: "bar-loss" },
  ];

  return (
    <div className="card dark">
      <p className="eyebrow gold">Hiệu suất đội trưởng</p>
      <div className="row between captain-heading">
        <div><strong className="gold">{showPercent(winRate)}</strong><small>Tỷ lệ thắng khi làm CAP</small></div>
        <div className="center"><b>{appearances}</b><small>Trận làm CAP</small></div>
      </div>
      <div className="bar" aria-hidden="true">
        {parts.map(({ value, className }) => (
          <span key={className} className={className} style={{ width: `${appearances ? 100 * value / appearances : 0}%` }} />
        ))}
      </div>
      <div className="row between">
        <small>{wins} thắng</small><small>{draws} hòa</small><small>{losses} thua</small>
      </div>
    </div>
  );
}
