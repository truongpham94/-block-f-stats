import { ChevronRight, MapPin, Shirt } from "lucide-react";
import Link from "next/link";
import type { MatchSummary } from "@/features/statistics/public-data";
import { showDate, teamNames } from "@/features/statistics/presentation";

export function MatchScore({ left, right }: { left?: number; right?: number }) {
  const leftText = left === undefined ? "—" : String(left);
  const rightText = right === undefined ? "—" : String(right);
  const compact = leftText.length + rightText.length > 7;
  return <strong className={compact ? "score score-compact" : "score"}>{leftText} : {rightText}</strong>;
}

export function MatchScoreCard({ match, href, variant = "featured" }: {
  match: MatchSummary;
  href?: string;
  variant?: "featured" | "compact" | "detail";
}) {
  const red = match.teams.find((team) => team.color === "red");
  const blue = match.teams.find((team) => team.color === "blue");
  const outcome = red && blue ? red.score === blue.score ? "draw" : red.score > blue.score ? "red" : "blue" : null;
  const className = `card match-score-card match-score-${variant}`;

  function teamSide(color: "red" | "blue", team: typeof red) {
    return (
      <div className={`score-team team ${color}`}>
        <span className="team-shirt" aria-hidden="true">{variant !== "compact" && <Shirt size={22} />}</span>
        <div className="score-team-name">
          <b>{teamNames[color]}{outcome === color && <span className="winner-label">Thắng</span>}</b>
          {team?.captain && <small>CAP {team.captain.name} {team.captain.is_guest && <span className="guest-badge">Khách mời</span>}</small>}
        </div>
      </div>
    );
  }

  const content = (
    <>
      <div className="match-meta">
        <time dateTime={match.played_on}>{showDate(match.played_on)}</time>
        <span className="status-badge">Đã kết thúc</span>
        {outcome === "draw" && <span className="pill draw">Hòa</span>}
      </div>
      <div className="match-score-main">
        {teamSide("red", red)}
        <MatchScore left={red?.score} right={blue?.score} />
        {teamSide("blue", blue)}
      </div>
    </>
  );

  return href ? (
    <Link className={className} href={href} prefetch={variant === "compact" ? false : undefined}>
      {content}<span className="match-card-link"><span className="match-link-label">Chi tiết trận đấu</span><ChevronRight size={16} aria-hidden="true" /></span>
    </Link>
  ) : (
    <div className={className}>
      {content}
      {match.venue && <p className="muted match-venue"><MapPin size={14} aria-hidden="true" /><span className="sr-only">Sân thi đấu </span><span>{match.venue}</span></p>}
    </div>
  );
}
