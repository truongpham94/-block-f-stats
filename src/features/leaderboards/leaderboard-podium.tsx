import { Crown } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/shared/avatar";
import { EmptyState } from "@/components/shared/page-elements";

type Entry = { slug: string; name: string; value: number; rank: number; avatar: string | null; is_guest: boolean };
const podiumPlaces = [
  { rowIndex: 1, size: 49 },
  { rowIndex: 0, size: 68 },
  { rowIndex: 2, size: 49 },
];

export function LeaderboardPodium({ players, unit, href }: {
  players: Entry[];
  unit: string;
  href: (slug: string) => string;
}) {
  if (players.length === 0) return <EmptyState message="Chưa có thành tích trong kỳ." />;

  return (
    <div className="card">
      <div className="podium">
        {podiumPlaces.map(({ rowIndex, size }) => {
          const player = players[rowIndex];
          if (!player) return <span key={rowIndex} aria-hidden="true" />;
          return (
            <Link key={player.slug} href={href(player.slug)}>
              {player.rank === 1 && <Crown className="podium-crown" aria-hidden="true" size={15} />}
              <Avatar name={player.name} src={player.avatar} size={size} />
              <p className="podium-name">{player.name}</p>
              {player.is_guest && <span className="guest-badge">Khách mời</span>}
              <strong className="podium-value">{player.value}</strong>
              <small>{unit}</small>
              <span className="sr-only">Hạng {player.rank}</span>
              <span className={`podium-step rank-${Math.min(player.rank, 4)}`} aria-hidden="true">{player.rank}</span>
            </Link>
          );
        })}
      </div>
      {players.slice(3, 5).map((player) => (
        <Link className="line rank-line" key={player.slug} href={href(player.slug)}>
          <small><span className="sr-only">Hạng </span>{String(player.rank).padStart(2, "0")}</small>
          <Avatar name={player.name} src={player.avatar} size={34} />
          <b className="grow">{player.name} {player.is_guest && <span className="guest-badge">Khách mời</span>}</b>
          <b>{player.value}<span className="sr-only"> {unit}</span></b>
        </Link>
      ))}
    </div>
  );
}
