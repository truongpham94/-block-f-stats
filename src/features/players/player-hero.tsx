import { Avatar } from "@/components/shared/avatar";
import { MetricStrip } from "@/components/shared/page-elements";
import { positions } from "@/features/statistics/presentation";
import type { PlayerStats } from "@/features/statistics/public-data";

export function PlayerHero({ player, avatar }: { player: PlayerStats; avatar: string | null }) {
  const details = [
    player.jersey_number === null ? null : `#${player.jersey_number}`,
    player.position ? positions[player.position] : null,
    !player.is_active || player.is_deleted ? "Ngừng thi đấu" : null,
  ].filter(Boolean).join(" · ");

  return (
    <section className="card dark player-hero" aria-label={player.name}>
      {player.jersey_number !== null && <span aria-hidden="true" className="hero-number">{player.jersey_number}</span>}
      <div className="row">
        <Avatar name={player.name} src={avatar} size={80} />
        <div className="grow">
          {details && <p className="eyebrow gold">{details}</p>}
          <h2>{player.name}</h2>
          {player.is_guest && <span className="guest-badge">Khách mời</span>}
          <small>BLOCK F FOOTBALL CLUB</small>
          {player.goals > 0 && player.goals_rank !== null && (
            <p className="eyebrow gold hero-rank">Hạng {player.goals_rank} ghi bàn trong kỳ</p>
          )}
        </div>
      </div>
      <MetricStrip metrics={[
        [player.appearances, "Trận"], [player.goals, "Bàn"], [player.assists, "Kiến tạo"], [player.captain_appearances, "Làm CAP"],
      ]} />
    </section>
  );
}
