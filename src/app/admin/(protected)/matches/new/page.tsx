import Link from "next/link";
import { AdminHeading } from "@/features/admin/heading";
import { clubCalendarDate } from "@/lib/period";
import { MatchForm } from "@/features/admin-matches/match-form";
import { emptyTeam } from "@/features/admin-matches/validation";
import { requireAdmin } from "@/features/auth/access";
import styles from "../../../admin.module.css";

export const metadata = { title: "Nhập kết quả" };

export default async function NewMatchPage() {
  const { client } = await requireAdmin();
  const { data: roster, error } = await client.from("players")
    .select("id,name,jersey_number,position,is_active,is_guest,is_deleted")
    .eq("is_active", true).eq("is_deleted", false).order("name").order("id");

  if (error) throw new Error("Active roster could not be loaded");

  return (
    <>
      <AdminHeading action={<Link className={styles.textLink} href="/admin/matches">Quay lại</Link>}>Nhập kết quả</AdminHeading>
      <MatchForm roster={roster} values={{
        id: crypto.randomUUID(),
        version: null,
        played_on: clubCalendarDate(),
        status: "draft",
        venue: "",
        notes: "",
        teams: [emptyTeam("red"), emptyTeam("blue")],
      }} />
    </>
  );
}
