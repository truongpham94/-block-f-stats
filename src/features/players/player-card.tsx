import Link from "next/link";
import { Avatar } from "@/components/shared/avatar";
import { EmptyState } from "@/components/shared/page-elements";
import { rosterGroups, type RosterPlayer } from "./roster-groups";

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
      {player.is_guest && <span className="guest-badge">Khách mời</span>}
      {detail && <small>{detail}</small>}
    </Link>
  );
}

export function GroupedRoster({ players, href, showAllGuests }: {
  players: RosterPlayer[];
  href: (slug: string) => string;
  showAllGuests?: boolean;
}) {
  if (!players.length) return <EmptyState message="Không tìm thấy cầu thủ." />;

  const groups = rosterGroups(players, showAllGuests);
  return groups.map(({ key, label, players: entries }) => (
      <section key={key} aria-label={label}>
        <div className="section">
          <p className="section-label">{label}</p><small>{entries.length} cầu thủ</small>
        </div>
        <div className="tiles">
          {entries.map((player) => <PlayerCard key={player.slug} player={player} href={href(player.slug)} />)}
        </div>
      </section>
  ));
}
