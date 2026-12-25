import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { AdminHeading } from "@/features/admin/heading";
import { MatchForm } from "@/features/admin-matches/match-form";
import { emptyTeam, type MatchFormValues } from "@/features/admin-matches/validation";
import { requireAdmin } from "@/features/auth/access";
import styles from "../../../../admin.module.css";

export const metadata = { title: "Sửa kết quả" };

export default async function EditMatchPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, { client }] = await Promise.all([params, requireAdmin()]);
  if (!z.uuid().safeParse(id).success) notFound();

  const [match, roster] = await Promise.all([
    client.from("matches")
      .select("id,played_on,venue,status,version,match_notes(notes),match_teams(color,score,own_goals_received,captain_id,match_players(player_id,goals,assists,yellow_cards,red_cards,minutes_played,goals_conceded))")
      .eq("id", id).maybeSingle(),
    client.from("players").select("id,name,jersey_number,position,is_active,is_guest,is_deleted").order("name").order("id"),
  ]);

  if (match.error || roster.error) throw new Error("Match editing data could not be loaded");
  if (!match.data) notFound();

  const { played_on, venue, status, version, match_notes, match_teams } = match.data;
  function getTeam(color: "red" | "blue") {
    const team = match_teams.find((team) => team.color === color);
    if (!team) return emptyTeam(color);
    const { score, own_goals_received, captain_id, match_players } = team;
    return { color, score, own_goals_received, captain_id: captain_id ?? "", players: match_players };
  }

  const values: MatchFormValues = {
    id,
    played_on,
    version,
    status,
    venue: venue ?? "",
    notes: match_notes?.notes ?? "",
    teams: [getTeam("red"), getTeam("blue")],
  };
  const assignedIds = new Set(values.teams.flatMap(({ players }) => players.map(({ player_id }) => player_id)));

  return (
    <>
      <AdminHeading action={<Link className={styles.textLink} href="/admin/matches">Quay lại</Link>}>Sửa kết quả</AdminHeading>
      <MatchForm key={`${id}-${version}`} values={values} roster={roster.data.filter(({ id, is_active, is_deleted }) => (is_active && !is_deleted) || assignedIds.has(id))} />
    </>
  );
}
