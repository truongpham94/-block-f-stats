import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminEmpty, AdminHeading } from "@/features/admin/heading";
import { getInitials, positions } from "@/features/admin/labels";
import { PlayerForm } from "@/features/admin-players/player-form";
import { requireAdmin } from "@/features/auth/access";
import { firstParam, type SearchParams } from "@/lib/period";
import styles from "../../admin.module.css";

export const metadata = { title: "Quản lý cầu thủ" };

export default async function AdminPlayersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [{ client }, query] = await Promise.all([requireAdmin(), searchParams]);
  const { data: players, error } = await client.from("players")
    .select("id,name,jersey_number,position,avatar_path,is_active,is_guest,version")
    .order("name").order("id");

  if (error) throw new Error("Admin players could not be loaded");

  const edit = firstParam(query.edit);
  const player = players.find(({ id }) => id === edit);
  if (edit && edit !== "new" && !player) notFound();

  return (
    <>
      <AdminHeading action={<Link className={styles.primary} href="/admin/players?edit=new">Thêm cầu thủ</Link>}>Quản lý cầu thủ</AdminHeading>
      {firstParam(query.status) === "saved" && <p className={styles.notice} role="status">Đã lưu cầu thủ.</p>}
      {(edit === "new" || player) && (
        <PlayerForm
          key={player ? `${player.id}-${player.version}` : "new"}
          values={{
            id: player?.id ?? crypto.randomUUID(),
            version: player?.version ?? null,
            name: player?.name ?? "",
            jerseyNumber: player?.jersey_number?.toString() ?? "",
            position: player?.position ?? "",
            active: player?.is_active ?? true,
            guest: player?.is_guest ?? false,
            removeAvatar: false,
          }}
          hasAvatar={!!player?.avatar_path}
        />
      )}
      {players.length ? (
        <ul className={`${styles.card} ${styles.list}`}>
          {players.map(({ id, name, jersey_number, position, is_active, is_guest, avatar_path }) => (
            <li key={id} className={styles.listItem}>
              <span className={styles.avatar} aria-hidden="true">
                {avatar_path
                  ? <Image src={client.storage.from("avatars").getPublicUrl(avatar_path).data.publicUrl} alt="" width={44} height={44} unoptimized />
                  : getInitials(name)}
              </span>
              <div className={styles.grow}>
                <strong>{name}{is_guest && <span className={`${styles.badge} ${styles.guestBadge}`}>Vãng lai</span>}</strong>
                <div className={styles.muted}>{[jersey_number === null ? "" : `#${jersey_number}`, position ? positions[position] : "", !is_active && "Đã ngừng hoạt động"].filter(Boolean).join(" · ")}</div>
              </div>
              <Link aria-label={`Sửa ${name}`} href={`/admin/players?edit=${id}`} className={styles.secondary}>Sửa</Link>
            </li>
          ))}
        </ul>
      ) : <AdminEmpty>Chưa có cầu thủ.</AdminEmpty>}
    </>
  );
}
