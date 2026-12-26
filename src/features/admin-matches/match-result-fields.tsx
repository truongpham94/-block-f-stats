import { useFormContext } from "react-hook-form";
import styles from "@/app/admin/admin.module.css";
import { colors, statuses } from "@/features/admin/labels";
import type { RosterPlayer } from "./match-lineup";
import type { MatchFormValues } from "./validation";

const teamIndices = [0, 1] as const;
const attackStats = [
  ["goals", "Bàn thắng"], ["assists", "Kiến tạo"],
] as const;
const otherStats = [
  ["yellow_cards", "Thẻ vàng"], ["red_cards", "Thẻ đỏ"],
  ["minutes_played", "Phút thi đấu"], ["goals_conceded", "Thủng lưới"],
] as const;
type AppearanceField = { id: string; player_id: string };

function optionalNumber(value: string | number | null | undefined) {
  return value === "" || value == null ? null : Number(value);
}

function isStatistic(value: number) {
  return Number.isSafeInteger(value) && value >= 0;
}

export function MatchResultFields({ roster, teams, appearances }: {
  roster: RosterPlayer[];
  teams: MatchFormValues["teams"];
  appearances: readonly [readonly AppearanceField[], readonly AppearanceField[]];
}) {
  const { register, formState: { errors } } = useFormContext<MatchFormValues>();
  const names = new Map(roster.map(({ id, name }) => [id, name]));

  return (
    <>
      <fieldset className={`${styles.card} ${styles.stack}`}>
        <legend>Thông tin trận đấu</legend>
        <div className={styles.grid}>
          <label className={styles.field}>
            Ngày thi đấu
            <input type="date" min="1900-01-01" max="9999-12-31" {...register("played_on")} required aria-invalid={!!errors.played_on} />
          </label>
          <label className={styles.field}>
            Trạng thái
            <select {...register("status")}>
              <option value="draft">{statuses.draft}</option>
              <option value="published">{statuses.published}</option>
            </select>
          </label>
        </div>
        <label className={styles.field}>
          Sân thi đấu
          <input {...register("venue")} maxLength={200} aria-invalid={!!errors.venue} />
        </label>
        <label className={styles.field}>
          Ghi chú nội bộ
          <textarea {...register("notes")} rows={2} maxLength={2000} aria-invalid={!!errors.notes} />
        </label>
      </fieldset>
      <fieldset className={`${styles.card} ${styles.stack}`}>
        <legend>Tỷ số</legend>
        <div className={styles.grid}>
          {teamIndices.map((index) => {
            const team = teams[index];
            const color = colors[team.color];
            const playersGoals = team.players.reduce((total, player) => total + player.goals, 0);
            const recordedGoals = playersGoals + team.own_goals_received;
            const comparable = isStatistic(team.score) && isStatistic(team.own_goals_received) && team.players.every(({ goals }) => isStatistic(goals));
            const difference = team.score - recordedGoals;
            const feedbackId = `match-score-feedback-${team.color}`;

            return (
              <div className={`${styles.stack} ${styles.teamScore}`} key={team.color} data-team={team.color}>
                <label className={`${styles.field} ${styles[team.color]}`}>
                  Tỷ số đội {color}
                  <input type="number" min={0} step={1} required inputMode="numeric"
                    {...register(`teams.${index}.score`, { valueAsNumber: true })}
                    aria-invalid={!!errors.teams?.[index]?.score}
                    aria-describedby={feedbackId} />
                </label>
                <label className={styles.field}>
                  Bàn phản lưới nhận được
                  <input type="number" min={0} step={1} required inputMode="numeric"
                    {...register(`teams.${index}.own_goals_received`, { valueAsNumber: true })}
                    aria-label={`Bàn phản lưới nhận được của đội ${color}`}
                    aria-invalid={!!errors.teams?.[index]?.own_goals_received} />
                </label>
                <p id={feedbackId} aria-live="polite" className={comparable && difference !== 0 ? styles.scoreMismatch : styles.hint}>
                  {comparable && (difference > 0 ? `Mới ghi nhận ${recordedGoals} bàn. Còn thiếu ${difference} bàn.`
                    : `Đã ghi nhận ${recordedGoals} bàn.${difference < 0 ? ` Đang dư ${-difference} bàn.` : ""}`)}
                </p>
              </div>
            );
          })}
        </div>
      </fieldset>
      <div className={styles.matchStatTeams}>
        {teamIndices.map((index) => {
          const team = teams[index];
          const captain = names.get(team.captain_id);
          const teamErrors = errors.teams?.[index];

          return (
            <fieldset key={team.color} className={`${styles.card} ${styles.stack}`}>
              <legend className={styles[team.color]}>Thống kê đội {colors[team.color]}</legend>
              <p className={styles.muted}>{team.players.length} cầu thủ · {captain ? `CAP ${captain}` : "Chưa chọn CAP"}</p>
              {appearances[index].map(({ id, player_id }, playerIndex) => {
                const name = names.get(player_id);
                const playerErrors = teamErrors?.players?.[playerIndex];

                return (
                  <fieldset className={styles.playerStats} key={id}>
                    <legend>{name}</legend>
                    <div className={styles.grid}>
                      {attackStats.map(([stat, label]) => (
                        <label className={styles.field} key={stat}>
                          {label}
                          <input type="number" min={0} step={1} required inputMode="numeric"
                            {...register(`teams.${index}.players.${playerIndex}.${stat}`, { valueAsNumber: true })}
                            aria-label={`${label} của ${name}`}
                            aria-invalid={!!playerErrors?.[stat]} />
                        </label>
                      ))}
                    </div>
                    <details className={styles.statDetails} open={otherStats.some(([stat]) => playerErrors?.[stat]) ? true : undefined}>
                      <summary className={styles.textLink}>Thẻ, phút và thủng lưới</summary>
                      <div className={styles.grid}>
                        {otherStats.map(([stat, label]) => {
                          const optional = stat === "minutes_played" || stat === "goals_conceded";
                          return (
                            <label className={styles.field} key={stat}>
                              {label}
                              <input type="number" min={0} step={1} inputMode="numeric" required={!optional} placeholder={optional ? "—" : undefined}
                                {...register(`teams.${index}.players.${playerIndex}.${stat}`, optional ? { setValueAs: optionalNumber } : { valueAsNumber: true })}
                                aria-label={`${label} của ${name}`}
                                aria-invalid={!!playerErrors?.[stat]} />
                            </label>
                          );
                        })}
                      </div>
                    </details>
                  </fieldset>
                );
              })}
              {!team.players.length && <p className={styles.muted}>Chưa chọn cầu thủ.</p>}
            </fieldset>
          );
        })}
      </div>
    </>
  );
}
