import { Avatar } from "@/components/shared/avatar";
import { MetricStrip } from "@/components/shared/page-elements";
import { positions } from "@/features/statistics/presentation";
import type { PlayerStats } from "@/features/statistics/public-data";

export function PlayerHero({ player, avatar, goalsRank }: { player: PlayerStats; avatar: string | null; goalsRank?: number }) {
  const details = [
    player.position ? positions[player.position] : null,
    !player.is_active || player.is_deleted ? "Ngừng thi đấu" : null,
  ].filter(Boolean).join(" · ");

  return (
    <section className="card dark player-hero" aria-label={player.name}>
      <div className="profile-identity">
        <Avatar name={player.name} src={avatar} size={160} className="profile-portrait" eager />
        <div className="grow">
          {player.jersey_number !== null && <span className="jersey-number">#{player.jersey_number}</span>}
          <h2>{player.name}</h2>
          {details && <p className="muted">{details}</p>}
          {player.is_guest && <span className="guest-badge">Khách mời</span>}
          {goalsRank !== undefined && (
            <p className="hero-rank">Hạng {goalsRank} ghi bàn trong kỳ</p>
          )}
        </div>
      </div>
      <MetricStrip metrics={[
        [player.appearances, "Trận"], [player.goals, "Bàn"], [player.assists, "Kiến tạo"], [player.captain_appearances, "Làm CAP"],
      ]} />
    </section>
  );
}
