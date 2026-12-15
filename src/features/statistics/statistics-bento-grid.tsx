import { showAverage, showPercent } from "./presentation";
import type { PlayerStats } from "./public-data";

export function StatisticsBentoGrid({ player }: { player: PlayerStats }) {
  return (
    <div className="bento">
      <div className="feature dark">
        <p className="eyebrow gold">Tổng đóng góp</p>
        <strong>{player.goal_contribution}</strong>
        <small>Bàn thắng + kiến tạo</small>
      </div>
      <div className="tile">
        <small>Bàn mỗi trận</small><strong>{showAverage(player.goals_per_match)}</strong>
      </div>
      <div className="tile">
        <small>Tỷ lệ thắng</small><strong>{showPercent(player.win_rate)}</strong>
      </div>
    </div>
  );
}
