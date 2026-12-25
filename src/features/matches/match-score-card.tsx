import Link from "next/link";
import type { MatchSummary } from "@/features/statistics/public-data";
import { showDate, teamNames } from "@/features/statistics/presentation";

export function MatchScore({ left, right }: { left?: number; right?: number }) {
  const leftText = left === undefined ? "—" : String(left);
  const rightText = right === undefined ? "—" : String(right);
  const compact = leftText.length + rightText.length > 7;
  return <strong className={compact ? "score score-compact" : "score"}>{leftText} : {rightText}</strong>;
}

export function MatchScoreCard({ match, href }: { match: MatchSummary; href?: string }) {
  const [red, blue] = (["red", "blue"] as const).map((color) => match.teams.find((team) => team.color === color));

  const content = (
    <>
      <small><time dateTime={match.played_on}>{showDate(match.played_on)}</time> · Đã kết thúc</small>
      <div className="match-score-main">
        <div className="team red">
          <span className="team-marker" aria-hidden="true" />
          <b>{teamNames.red}</b>
          {red?.captain && <><br /><small>CAP {red.captain.name} {red.captain.is_guest && <span className="guest-badge">Khách mời</span>}</small></>}
        </div>
        <MatchScore left={red?.score} right={blue?.score} />
        <div className="team blue">
          <span className="team-marker" aria-hidden="true" />
          <b>{teamNames.blue}</b>
          {blue?.captain && <><br /><small>CAP {blue.captain.name} {blue.captain.is_guest && <span className="guest-badge">Khách mời</span>}</small></>}
        </div>
      </div>
    </>
  );

  return href ? (
    <Link className="card match-score-card" href={href}>
      {content}<small className="match-card-link">Chi tiết trận đấu ›</small>
    </Link>
  ) : (
    <div className="card match-score-card">
      {content}
      {match.venue && <p className="muted overflow-name">Sân {match.venue}</p>}
    </div>
  );
}
