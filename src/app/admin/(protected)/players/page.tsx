import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminEmpty, AdminHeading } from "@/features/admin/heading";
import { getInitials, positions } from "@/features/admin/labels";
import { PlayerDeletionButton } from "@/features/admin-players/player-deletion-button";
import { PlayerForm } from "@/features/admin-players/player-form";
import { requireAdmin } from "@/features/auth/access";
import { firstParam, type SearchParams } from "@/lib/period";
import styles from "../../admin.module.css";

export const metadata = { title: "Quản lý cầu thủ" };

export default async function AdminPlayersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [{ client }, query] = await Promise.all([requireAdmin(), searchParams]);
  const deleted = firstParam(query.view) === "deleted";
  const { data: players, error } = await client.from("players")
    .select("id,name,jersey_number,position,avatar_path,is_active,is_guest,version")
    .eq("is_deleted", deleted)
    .order("name").order("id");

  if (error) throw new Error("Admin players could not be loaded");

  const edit = firstParam(query.edit);
  const status = firstParam(query.status);
  const player = players.find(({ id }) => id === edit);
  if (edit && (deleted || (edit !== "new" && !player))) notFound();

  return (
    <>
      <AdminHeading action={deleted
        ? <Link className={styles.secondary} href="/admin/players">Quay lại danh sách</Link>
        : <div className={styles.row}>
          <Link className={styles.secondary} href="/admin/players?view=deleted">Đã xóa</Link>
          <Link className={styles.primary} href="/admin/players?edit=new">Thêm cầu thủ</Link>
        </div>}
      >{deleted ? "Cầu thủ đã xóa" : "Quản lý cầu thủ"}</AdminHeading>
      {status === "saved" && <p className={styles.notice} role="status">Đã lưu cầu thủ.</p>}
      {status === "deleted" && <p className={styles.notice} role="status">Đã chuyển cầu thủ vào mục Đã xóa.</p>}
      {status === "restored" && <p className={styles.notice} role="status">Đã khôi phục cầu thủ.</p>}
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
          {players.map(({ id, name, jersey_number, position, is_active, is_guest, avatar_path, version }) => (
            <li key={id} className={styles.listItem}>
              <span className={styles.avatar} aria-hidden="true">
                {avatar_path
                  ? <Image src={client.storage.from("avatars").getPublicUrl(avatar_path).data.publicUrl} alt="" width={44} height={44} unoptimized />
                  : getInitials(name)}
              </span>
              <div className={styles.grow}>
                <strong>{name}{is_guest && <span className={`${styles.badge} ${styles.guestBadge}`}>Khách mời</span>}</strong>
                <div className={styles.muted}>{[jersey_number === null ? "" : `#${jersey_number}`, position ? positions[position] : "", !is_active && "Đã ngừng hoạt động"].filter(Boolean).join(" · ")}</div>
              </div>
              <div className={styles.row}>
                {!deleted && <Link aria-label={`Sửa ${name}`} href={`/admin/players?edit=${id}`} className={styles.secondary}>Sửa</Link>}
                <PlayerDeletionButton id={id} version={version} name={name} deleted={deleted} />
              </div>
            </li>
          ))}
        </ul>
      ) : <AdminEmpty>{deleted ? "Chưa có cầu thủ đã xóa." : "Chưa có cầu thủ."}</AdminEmpty>}
    </>
  );
}
