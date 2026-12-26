import Link from "next/link";
import { useRef, useState } from "react";
import styles from "@/app/admin/admin.module.css";
import { colors, positions } from "@/features/admin/labels";
import { normalizeName } from "@/features/statistics/presentation";
import type { MatchFormValues } from "./validation";

export type RosterPlayer = {
  id: string;
  name: string;
  jersey_number: number | null;
  position: keyof typeof positions | null;
  is_active: boolean;
  is_guest: boolean;
  is_deleted: boolean;
};

type TeamColor = "red" | "blue";
type RosterFilter = "all" | "unassigned" | TeamColor | "both";
const teamColors = ["red", "blue"] as const;
const teamLabels = { red: "Đỏ", blue: "Xanh" } as const;

function LineupPlayer({ player, team, captain, assign, toggleCaptain }: {
  player: RosterPlayer;
  team: TeamColor | undefined;
  captain: boolean;
  assign: (id: string, color: TeamColor | null) => void;
  toggleCaptain: (id: string, color: TeamColor) => void;
}) {
  const { id, name, jersey_number, position, is_active, is_guest, is_deleted } = player;
  const redButton = useRef<HTMLButtonElement>(null);
  const details = [jersey_number === null ? "" : `#${jersey_number}`, position ? positions[position] : "",
    is_guest && "Khách mời", is_deleted ? "Đã xóa" : !is_active && "Đã ngừng hoạt động"].filter(Boolean).join(" · ");

  return (
    <li className={`${styles.listItem} ${styles.lineupPlayer}`}>
      <div className={styles.lineupPlayerMain}>
        <div className={styles.grow}>
          <strong>{name}</strong>
          {details && <p className={styles.muted}>{details}</p>}
        </div>
        <div className={styles.lineupButtons}>
          {teamColors.map((color) => (
            <button
              key={color}
              ref={color === "red" ? redButton : undefined}
              type="button"
              className={styles.teamChoice}
              data-team={color}
              aria-label={`${teamLabels[color]} – ${name}`}
              aria-pressed={team === color}
              onClick={() => assign(id, color)}
            >{teamLabels[color]}</button>
          ))}
        </div>
      </div>
      {team && (
        <div className={styles.lineupPlayerActions}>
          <button
            type="button"
            className={styles.lineupAction}
            aria-label={`${captain ? "Bỏ CAP" : "Chọn CAP"} – ${name}`}
            onClick={() => toggleCaptain(id, team)}
          >{captain ? "Bỏ CAP" : "Chọn CAP"}</button>
          {captain && <span className={`${styles.badge} ${styles[team]}`}>Đội trưởng</span>}
          <button
            type="button"
            className={styles.lineupAction}
            aria-label={`Bỏ khỏi đội – ${name}`}
            onClick={() => {
              redButton.current?.focus({ preventScroll: true });
              assign(id, null);
            }}
          >Bỏ khỏi đội</button>
        </div>
      )}
    </li>
  );
}

export function MatchLineup({ roster, teams, assignPlayer, toggleCaptain }: {
  roster: RosterPlayer[];
  teams: MatchFormValues["teams"];
  assignPlayer: (id: string, color: TeamColor | null) => void;
  toggleCaptain: (id: string, color: TeamColor) => void;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<RosterFilter>("all");
  const activeFilter = useRef<HTMLButtonElement>(null);
  const [red, blue] = teams;
  const assignments = new Map(teams.flatMap((team) => team.players.map(({ player_id }) => [player_id, team.color] as const)));
  const captains = { red: red.captain_id, blue: blue.captain_id };
  const redCount = red.players.length;
  const blueCount = blue.players.length;
  const unassignedCount = roster.length - assignments.size;
  const filters: [RosterFilter, string][] = [
    ["all", "Tất cả"], ["unassigned", `Chưa chia ${unassignedCount}`], ["red", `Đỏ ${redCount}`],
    ["blue", `Xanh ${blueCount}`], ["both", "Hai đội"],
  ];
  const keyword = normalizeName(search.trim().replace(/^#/, ""));
  const matchingPlayers = roster.filter(({ name, jersey_number }) =>
    !keyword || normalizeName(name).includes(keyword) || jersey_number?.toString().includes(keyword),
  );

  function changeAssignment(id: string, color: TeamColor | null) {
    if ((filter === "unassigned" && color) || (filter === "both" && !color) ||
      ((filter === "red" || filter === "blue") && color !== filter)) {
      activeFilter.current?.focus({ preventScroll: true });
    }
    assignPlayer(id, color);
  }

  function renderPlayers(players: RosterPlayer[]) {
    if (!players.length) return <p className={styles.empty}>{keyword ? "Không tìm thấy cầu thủ phù hợp." : "Chưa có cầu thủ trong danh sách này."}</p>;

    return (
      <ul className={styles.list}>
        {players.map((player) => {
          const team = assignments.get(player.id);
          return <LineupPlayer key={player.id} player={player} team={team} captain={!!team && captains[team] === player.id}
            assign={changeAssignment} toggleCaptain={toggleCaptain} />;
        })}
      </ul>
    );
  }

  if (!roster.length) return <p className={styles.empty}>Chưa có cầu thủ hoạt động. <Link href="/admin/players?edit=new">Thêm cầu thủ</Link></p>;

  return (
    <>
      <div className={styles.lineupToolbar}>
        <label className={styles.field}>
          Tìm cầu thủ
          <input type="search" placeholder="Tên hoặc số áo" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <div className={styles.lineupFilters} role="group" aria-label="Lọc cầu thủ theo đội">
          {filters.map(([key, label]) => (
            <button
              key={key}
              ref={key === filter ? activeFilter : undefined}
              type="button"
              className={`${styles.lineupFilter} ${key === "both" ? styles.bothTeamsFilter : ""}`}
              data-team={key === "red" || key === "blue" ? key : undefined}
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
            >{label}</button>
          ))}
        </div>
        <p className="sr-only" aria-live="polite">Đội đỏ {redCount}, đội xanh {blueCount}, chưa chia {unassignedCount}.</p>
      </div>
      {filter === "both" ? (
        <div className={styles.lineupTeams}>
          {teamColors.map((color) => (
            <section key={color} className={styles.lineupTeam} aria-label={`Đội ${colors[color]}`}>
              <h3 className={styles[color]}>Đội {colors[color]}</h3>
              {renderPlayers(matchingPlayers.filter(({ id }) => assignments.get(id) === color))}
            </section>
          ))}
        </div>
      ) : renderPlayers(matchingPlayers.filter(({ id }) => filter === "all" ||
        (filter === "unassigned" ? !assignments.has(id) : assignments.get(id) === filter)))}
    </>
  );
}
