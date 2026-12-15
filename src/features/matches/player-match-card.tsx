import Link from "next/link";
import type { Appearance, MatchDetail } from "@/features/statistics/public-data";
import { outcomes, showDate, showPercent, teamNames } from "@/features/statistics/presentation";
import { MatchScore } from "./match-score-card";

export function PlayerMatchCard({ appearance, match, href, open = false }: {
  appearance: Appearance;
  match?: MatchDetail;
  href: string;
  open?: boolean;
}) {
  const own = match?.teams.find((team) => team.color === appearance.team_color);
  const opponent = match?.teams.find((team) => team.color !== appearance.team_color);

  return (
    <article className="card player-match-card" id={`appearance-${appearance.match_id}`}>
      <div className="row between">
        <small><time dateTime={appearance.played_on}>{showDate(appearance.played_on)}</time>{appearance.is_captain && " · CAP"}</small>
        <span className={`pill ${appearance.outcome}`}>{outcomes[appearance.outcome]}</span>
      </div>
      <div className="row between player-match-heading">
        <b className={`team ${appearance.team_color}`}>{teamNames[appearance.team_color]}</b>
        <MatchScore left={appearance.team_score} right={appearance.opponent_score} />
        <b className="team">Đối thủ</b>
      </div>
      <details className="appearance-details" open={open || undefined}>
        <summary>
          <small>
            {appearance.goals} bàn · {appearance.assists} KT ·{" "}
            <span className="discipline-mark yellow" aria-hidden="true" /><span className="sr-only">Thẻ vàng </span> {appearance.yellow_cards} ·{" "}
            <span className="discipline-mark red" aria-hidden="true" /><span className="sr-only">Thẻ đỏ </span> {appearance.red_cards}
          </small>
          <span className="detail-open">Chi tiết</span><span className="detail-close">Thu gọn</span>
        </summary>
        <div className="divider" />
        <p>Vai trò: <b>{appearance.is_captain ? "Đội trưởng" : "Cầu thủ"}</b></p>
        <p>Đóng góp bàn thắng: <b>{showPercent(appearance.contribution_rate)}</b></p>
        {own?.captain && <p>CAP đội mình: {own.captain.name}</p>}
        {opponent?.captain && <p>CAP đối thủ: {opponent.captain.name}</p>}
        {match?.teams.toSorted((a, b) => (a.color === b.color ? 0 : a.color === "red" ? -1 : 1)).map((team) => (
          <p key={team.id}>
            <b className={`team ${team.color}`}>{teamNames[team.color]}</b><br />
            <small>{team.lineup.map((row) => row.player?.name).filter(Boolean).join(" · ")}</small>
          </p>
        ))}
        <Link className="button wide" href={href}>Xem trận đấu</Link>
      </details>
    </article>
  );
}
