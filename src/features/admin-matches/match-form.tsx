"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { colors, positions, statuses } from "@/features/admin/labels";
import styles from "@/app/admin/admin.module.css";
import { saveMatch } from "./actions";
import { emptyAppearance, matchFormSchema, type MatchFormValues } from "./validation";

export type RosterPlayer = {
  id: string;
  name: string;
  jersey_number: number | null;
  position: keyof typeof positions | null;
  is_active: boolean;
  is_guest: boolean;
  is_deleted: boolean;
};

const teamColors = ["red", "blue"] as const;
const teamIndices = [0, 1] as const;
const statLabels = { yellow_cards: "Thẻ vàng", red_cards: "Thẻ đỏ" } as const;
const optionalStats = { goals_conceded: "Thủng lưới", minutes_played: "Phút thi đấu" } as const;
const attackStats = { goals: "Bàn thắng", assists: "Kiến tạo" } as const;

function optionalNumber(value: string | number | null | undefined) {
  return value === "" || value == null ? null : Number(value);
}

export function MatchForm({ values, roster }: { values: MatchFormValues; roster: RosterPlayer[] }) {
  const router = useRouter();
  const saving = useRef(false);
  const [saved, setSaved] = useState(false);
  const {
    register, handleSubmit, control, setValue, getValues, setError, clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(matchFormSchema), defaultValues: values });
  const red = useFieldArray({ control, name: "teams.0.players" });
  const blue = useFieldArray({ control, name: "teams.1.players" });
  const teamFields = [red, blue] as const;

  const teams = useWatch({ control, name: "teams" });
  const status = useWatch({ control, name: "status" });
  const names = new Map(roster.map(({ id, name }) => [id, name]));
  const assignments = new Map(teams.flatMap((team) => team.players.map(({ player_id }) => [player_id, team.color] as const)));
  const pending = isSubmitting || saved;

  function assignPlayer(playerId: string, color: string) {
    const current = getValues("teams");
    const origin = teamIndices.find((index) => current[index].players.some(({ player_id }) => player_id === playerId));
    const target = teamIndices.find((index) => teamColors[index] === color);
    if (origin === target) return;

    let appearance = emptyAppearance(playerId);
    if (origin !== undefined) {
      const appearanceIndex = current[origin].players.findIndex(({ player_id }) => player_id === playerId);
      appearance = current[origin].players[appearanceIndex];
      if (current[origin].captain_id === playerId) setValue(`teams.${origin}.captain_id`, "", { shouldDirty: true });
      teamFields[origin].remove(appearanceIndex);
    }
    if (target !== undefined) teamFields[target].append(appearance, { shouldFocus: false });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    await handleSubmit(async (fields) => {
      if (saving.current) return;
      saving.current = true;
      clearErrors("root");

      try {
        const result = await saveMatch(fields);

        if (!result.ok) {
          setError("root", { message: result.message });
          return;
        }

        setSaved(true);
        router.replace("/admin/matches?status=saved", { scroll: true });
        router.refresh();
      } catch {
        setError("root", { message: "Tạm thời không thể lưu trận đấu. Vui lòng thử lại." });
      } finally {
        saving.current = false;
      }
    }, () => {
      const result = matchFormSchema.safeParse(getValues());
      if (!result.success) setError("root", { message: result.error.issues[0]?.message ?? "Kiểm tra lại dữ liệu trận đấu." });
    })(event);
  }

  return (
    <form className={styles.stack} onSubmit={submit} aria-busy={pending} noValidate>
      <fieldset disabled={pending} className={`${styles.card} ${styles.stack}`}>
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
          <input {...register("venue")} maxLength={200} />
        </label>
        <label className={styles.field}>
          Ghi chú nội bộ
          <textarea {...register("notes")} rows={3} maxLength={2000} />
        </label>
      </fieldset>
      <fieldset disabled={pending} className={styles.card}>
        <legend>Chia đội</legend>
        {roster.length ? (
          <ul className={styles.list}>
            {roster.map(({ id, name, jersey_number, position, is_active, is_guest, is_deleted }) => (
              <li key={id} className={`${styles.listItem} ${styles.assignment}`}>
                <div className={styles.grow}>
                  <label className={styles.field} htmlFor={`team-assignment-${id}`}>{name}</label>
                  <div className={styles.muted}>{[jersey_number === null ? "" : `#${jersey_number}`, position ? positions[position] : "", is_guest && "Khách mời", is_deleted ? "Đã xóa" : !is_active && "Đã ngừng hoạt động"].filter(Boolean).join(" · ")}</div>
                </div>
                <select id={`team-assignment-${id}`} value={assignments.get(id) ?? ""} onChange={(event) => assignPlayer(id, event.target.value)}>
                  <option value="">Không đá</option>
                  <option value="red">Đội đỏ</option>
                  <option value="blue">Đội xanh</option>
                </select>
              </li>
            ))}
          </ul>
        ) : <p className={styles.empty}>Chưa có cầu thủ hoạt động. <Link href="/admin/players?edit=new">Thêm cầu thủ</Link></p>}
      </fieldset>
      {teamIndices.map((index) => {
        const team = teams[index];
        const color = colors[team.color];
        const teamErrors = errors.teams?.[index];

        return (
          <fieldset key={team.color} disabled={pending} className={`${styles.card} ${styles.stack}`}>
            <legend className={styles[team.color]}>Đội {color}</legend>
            <label className={styles.field}>
              CAP đội {color}
              <select {...register(`teams.${index}.captain_id`)} required={status === "published"} aria-invalid={!!teamErrors?.captain_id}>
                <option value="">Chưa chọn</option>
                {team.players.map(({ player_id }) => <option key={player_id} value={player_id}>{names.get(player_id)}</option>)}
              </select>
            </label>
            <div className={styles.grid}>
              <label className={styles.field}>
                Tỷ số đội {color}
                <input type="number" min={0} step={1} {...register(`teams.${index}.score`, { valueAsNumber: true })} required aria-invalid={!!teamErrors?.score} />
              </label>
              <label className={styles.field}>
                Bàn phản lưới nhận được
                <input type="number" min={0} step={1} {...register(`teams.${index}.own_goals_received`, { valueAsNumber: true })} required aria-invalid={!!teamErrors?.own_goals_received} />
              </label>
            </div>
            <h2>Thống kê đội {color}</h2>
            {teamFields[index].fields.map((player, playerIndex) => (
              <fieldset className={styles.playerStats} key={player.id}>
                <legend>{names.get(player.player_id)}</legend>
                <div className={styles.statFields}>
                  {(Object.keys(optionalStats) as (keyof typeof optionalStats)[]).map((stat) => (
                    <label className={styles.field} key={stat}>
                      {optionalStats[stat]}
                      <input type="number" min={0} step={1} placeholder="—"
                        {...register(`teams.${index}.players.${playerIndex}.${stat}`, { setValueAs: optionalNumber })}
                        aria-label={`${optionalStats[stat]} của ${names.get(player.player_id)}`}
                        aria-invalid={!!teamErrors?.players?.[playerIndex]?.[stat]} />
                    </label>
                  ))}
                  {Object.entries(statLabels).map(([rawStat, label]) => {
                    const stat = rawStat as keyof typeof statLabels;
                    return (
                      <label className={styles.field} key={stat}>
                        {label}
                        <input
                          type="number"
                          min={0}
                          step={1}
                          required
                          {...register(`teams.${index}.players.${playerIndex}.${stat}`, { valueAsNumber: true })}
                          aria-label={`${label} của ${names.get(player.player_id)}`}
                          aria-invalid={!!teamErrors?.players?.[playerIndex]?.[stat]}
                        />
                      </label>
                    );
                  })}
                </div>
                <details className={styles.attackStats} open={teamErrors?.players?.[playerIndex]?.goals || teamErrors?.players?.[playerIndex]?.assists ? true : undefined}>
                  <summary className={styles.textLink}>Bàn thắng và kiến tạo</summary>
                  <div className={styles.grid}>
                    {(Object.keys(attackStats) as (keyof typeof attackStats)[]).map((stat) => (
                      <label className={styles.field} key={stat}>
                        {attackStats[stat]}
                        <input type="number" min={0} step={1} required
                          {...register(`teams.${index}.players.${playerIndex}.${stat}`, { valueAsNumber: true })}
                          aria-label={`${attackStats[stat]} của ${names.get(player.player_id)}`}
                          aria-invalid={!!teamErrors?.players?.[playerIndex]?.[stat]} />
                      </label>
                    ))}
                  </div>
                </details>
              </fieldset>
            ))}
            {!team.players.length && <p className={styles.muted}>Chưa chọn cầu thủ.</p>}
          </fieldset>
        );
      })}
      {errors.root?.message && <p className={styles.error} role="alert">{errors.root.message}</p>}
      <div className={styles.row}>
        <button type="submit" className={styles.primary} disabled={pending}>{pending ? "Đang lưu…" : "Lưu kết quả"}</button>
        <Link className={styles.secondary} href="/admin/matches">Hủy</Link>
      </div>
    </form>
  );
}
