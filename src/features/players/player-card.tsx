import Link from "next/link";
import { Avatar } from "@/components/shared/avatar";
import { EmptyState } from "@/components/shared/page-elements";
import { positions } from "@/features/statistics/presentation";
import { rosterGroups, type RosterPlayer } from "./roster-groups";

export function PlayerCard({ player, href }: { player: RosterPlayer; href: string }) {
  const metrics = [["Trận", player.appearances], ["Bàn", player.goals], ["Kiến tạo", player.assists]] as const;
  return (
    <Link href={href} className="player-card" prefetch={false}>
      <div className="player-card-photo">
        <Avatar name={player.name} src={player.avatar} size={256} className="roster-portrait" />
        {player.jersey_number !== null && <span className="jersey-number">#{player.jersey_number}</span>}
        {player.is_guest && <span className="guest-badge">Khách mời</span>}
      </div>
      <div className="player-card-info">
        <h3>{player.name}</h3>
        {(player.position || !player.is_active) && (
          <small>{[player.position ? positions[player.position] : null, !player.is_active && "Ngừng thi đấu"].filter(Boolean).join(" · ")}</small>
        )}
        {metrics.some(([, value]) => value !== undefined) && (
          <dl className="player-card-stats">
            {metrics.map(([label, value]) => value === undefined ? null : (
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
        )}
      </div>
    </Link>
  );
}

export function GroupedRoster({ players, href }: {
  players: RosterPlayer[];
  href: (slug: string) => string;
}) {
  if (!players.length) return <EmptyState message="Không tìm thấy cầu thủ." />;

  const groups = rosterGroups(players);
  return groups.map(({ key, label, players: entries }) => (
      <section key={key} aria-labelledby={`roster-${key}`} className="roster-group">
        <div className="section">
          <h2 id={`roster-${key}`}>{label}</h2><small>{entries.length} cầu thủ</small>
        </div>
        <div className="roster-grid">
          {entries.map((player) => <PlayerCard key={player.slug} player={player} href={href(player.slug)} />)}
        </div>
      </section>
  ));
}
