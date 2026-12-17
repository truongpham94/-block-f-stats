import Link from "next/link";
import { Avatar } from "@/components/shared/avatar";
import { EmptyState } from "@/components/shared/page-elements";
import { positions, type Position } from "@/features/statistics/presentation";

type RosterPlayer = {
  slug: string;
  name: string;
  jersey_number: number | null;
  position: Position | null;
  is_active: boolean;
  is_guest: boolean;
  avatar: string | null;
  goals?: number;
};

export function PlayerCard({ player, href }: { player: RosterPlayer; href: string }) {
  const detail = [
    player.jersey_number === null ? null : `#${player.jersey_number}`,
    player.goals === undefined ? null : `${player.goals} bàn`,
    player.is_active ? null : "Ngừng thi đấu",
  ].filter(Boolean).join(" · ");
  return (
    <Link href={href} className="tile player-card">
      <Avatar name={player.name} src={player.avatar} size={52} />
      <b>{player.name}</b>
      {player.is_guest && <span className="guest-badge">Vãng lai</span>}
      {detail && <small>{detail}</small>}
    </Link>
  );
}

export function GroupedRoster({ players, href }: { players: RosterPlayer[]; href: (slug: string) => string }) {
  if (!players.length) return <EmptyState message="Không tìm thấy cầu thủ." />;

  const groups = [...Object.entries(positions), [null, "Chưa xếp vị trí"]] as const;
  return groups.map(([position, label]) => {
    const entries = players.filter((player) => player.position === position);
    return entries.length > 0 && (
      <section key={label} aria-label={label}>
        <div className="section">
          <p className="section-label">{label}</p><small>{entries.length} cầu thủ</small>
        </div>
        <div className="tiles">
          {entries.map((player) => <PlayerCard key={player.slug} player={player} href={href(player.slug)} />)}
        </div>
      </section>
    );
  });
}
