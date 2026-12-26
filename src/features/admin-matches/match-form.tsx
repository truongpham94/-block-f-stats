"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { FormProvider, useFieldArray, useForm, useWatch } from "react-hook-form";
import styles from "@/app/admin/admin.module.css";
import { saveMatch } from "./actions";
import { MatchLineup, type RosterPlayer } from "./match-lineup";
import { MatchResultFields } from "./match-result-fields";
import { emptyAppearance, matchFormSchema, type MatchFormValues } from "./validation";

type Step = "lineup" | "result";
const teamIndices = [0, 1] as const;

export function MatchForm({ values, roster }: { values: MatchFormValues; roster: RosterPlayer[] }) {
  const router = useRouter();
  const saving = useRef(false);
  const [saved, setSaved] = useState(false);
  const [step, setStep] = useState<Step>("lineup");
  const lastStep = useRef(step);
  const lineupHeading = useRef<HTMLHeadingElement>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const form = useForm({ resolver: zodResolver(matchFormSchema), defaultValues: values, shouldFocusError: false });
  const {
    handleSubmit, control, setValue, getValues, setError, clearErrors,
    formState: { errors, isSubmitting },
  } = form;
  const red = useFieldArray({ control, name: "teams.0.players" });
  const blue = useFieldArray({ control, name: "teams.1.players" });
  const teamFields = [red, blue] as const;
  const teams = useWatch({ control, name: "teams" });
  const pending = isSubmitting || saved;

  useEffect(() => {
    if (lastStep.current === step) return;
    lastStep.current = step;
    (step === "lineup" ? lineupHeading : resultHeading).current?.focus();
  }, [step]);

  function showStep(nextStep: Step) {
    if (step === nextStep) return;
    clearErrors("root");
    setStep(nextStep);
  }

  function assignPlayer(playerId: string, color: "red" | "blue" | null) {
    const current = getValues("teams");
    const origin = teamIndices.find((index) => current[index].players.some(({ player_id }) => player_id === playerId));
    const target = teamIndices.find((index) => current[index].color === color);
    if (origin === target) return;
    clearErrors("root");

    let appearance = emptyAppearance(playerId);
    if (origin !== undefined) {
      const appearanceIndex = current[origin].players.findIndex(({ player_id }) => player_id === playerId);
      appearance = current[origin].players[appearanceIndex];
      if (current[origin].captain_id === playerId) setValue(`teams.${origin}.captain_id`, "", { shouldDirty: true });
      teamFields[origin].remove(appearanceIndex);
    }
    if (target !== undefined) teamFields[target].append(appearance, { shouldFocus: false });
  }

  function toggleCaptain(playerId: string, color: "red" | "blue") {
    const current = getValues("teams");
    const index = teamIndices.find((index) => current[index].color === color);
    if (index === undefined || !current[index].players.some(({ player_id }) => player_id === playerId)) return;

    const path = `teams.${index}.captain_id` as const;
    setValue(path, current[index].captain_id === playerId ? "" : playerId, { shouldDirty: true });
    clearErrors(path);
    clearErrors("root");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    if (step === "lineup") {
      event.preventDefault();
      return;
    }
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
      if (result.success) return;

      const lineupIssue = result.error.issues.find(({ path }) => path[0] === "teams" &&
        (path.length === 1 || path[2] === "captain_id"));
      if (lineupIssue) setStep("lineup");
      setError("root", { message: (lineupIssue ?? result.error.issues[0])?.message ?? "Kiểm tra lại dữ liệu trận đấu." });
    })(event);
  }

  const error = errors.root?.message && <p className={styles.error} role="alert">{errors.root.message}</p>;

  return (
    <FormProvider {...form}>
      <form className={styles.stack} onSubmit={submit} aria-busy={pending} noValidate>
        <div className={styles.matchNavigation} role="group" aria-label="Các bước nhập trận đấu">
          <button type="button" className={styles.secondary} disabled={pending} aria-current={step === "lineup" ? "step" : undefined}
            onClick={() => showStep("lineup")}>Chia đội</button>
          <button type="button" className={styles.secondary} disabled={pending} aria-current={step === "result" ? "step" : undefined}
            onClick={() => showStep("result")}>Nhập kết quả</button>
        </div>
        <fieldset disabled={pending} hidden={step !== "lineup"} className={styles.matchStep}>
          <h2 tabIndex={-1} ref={lineupHeading}>Chia đội</h2>
          {step === "lineup" && error}
          <div className={`${styles.card} ${styles.lineupCard}`}>
            <MatchLineup roster={roster} teams={teams} assignPlayer={assignPlayer} toggleCaptain={toggleCaptain} />
          </div>
          <div className={styles.matchFooter}>
            <Link className={styles.secondary} href="/admin/matches">Hủy</Link>
            <button type="button" className={styles.primary} onClick={() => showStep("result")}>Tiếp tục nhập kết quả</button>
          </div>
        </fieldset>
        <fieldset disabled={pending} hidden={step !== "result"} className={styles.matchStep}>
          <h2 tabIndex={-1} ref={resultHeading}>Nhập kết quả và thống kê</h2>
          <MatchResultFields roster={roster} teams={teams} appearances={[red.fields, blue.fields]} />
          {step === "result" && error}
          <div className={styles.matchFooter}>
            <button type="button" className={styles.secondary} onClick={() => showStep("lineup")}>Về chia đội</button>
            <button type="submit" className={styles.primary}>{pending ? "Đang lưu…" : "Lưu kết quả"}</button>
          </div>
        </fieldset>
      </form>
    </FormProvider>
  );
}
