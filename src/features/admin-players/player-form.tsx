"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { useForm } from "react-hook-form";
import { positions } from "@/features/admin/labels";
import styles from "@/app/admin/admin.module.css";
import { savePlayer } from "./actions";
import { avatarMaxBytes, isAvatarType, playerFormSchema, type PlayerFormValues } from "./validation";

export function PlayerForm({ values, hasAvatar }: { values: PlayerFormValues; hasAvatar: boolean }) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const saving = useRef(false);
  const [saved, setSaved] = useState(false);
  const { register, handleSubmit, setError, clearErrors, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(playerFormSchema),
    defaultValues: values,
  });

  async function submit(event: FormEvent<HTMLFormElement>) {
    await handleSubmit(async (fields) => {
      if (saving.current) return;
      saving.current = true;
      clearErrors("root");

      try {
        const request = new FormData();
        const file = fileInput.current?.files?.[0];

        if (file) {
          if (file.size > avatarMaxBytes || !isAvatarType(file.type)) {
            setError("root", { message: "Chọn ảnh JPG, PNG hoặc WebP, tối đa 2 MB." });
            fileInput.current?.focus();
            return;
          }
          request.set("avatar", file);
        }

        const result = await savePlayer(fields, request);
        if (!result.ok) {
          setError("root", { message: result.message });
          return;
        }

        setSaved(true);
        router.replace("/admin/players?status=saved", { scroll: true });
        router.refresh();
      } catch {
        setError("root", { message: "Tạm thời không thể lưu cầu thủ. Vui lòng thử lại." });
      } finally {
        saving.current = false;
      }
    })(event);
  }

  const pending = isSubmitting || saved;

  return (
    <form className={`${styles.card} ${styles.stack}`} onSubmit={submit} noValidate aria-busy={pending}>
      <h2>{values.version ? "Sửa cầu thủ" : "Thêm cầu thủ"}</h2>
      <label className={styles.field}>
        Tên cầu thủ
        <input {...register("name")} maxLength={100} required aria-invalid={!!errors.name} aria-describedby={errors.name ? "player-name-error" : undefined} />
      </label>
      {errors.name && <p id="player-name-error" className={styles.error} role="alert">{errors.name.message}</p>}
      <div className={styles.grid}>
        <label className={styles.field}>
          Số áo
          <input {...register("jerseyNumber")} inputMode="numeric" maxLength={10} aria-invalid={!!errors.jerseyNumber} aria-describedby={errors.jerseyNumber ? "player-number-error" : undefined} />
        </label>
        <label className={styles.field}>
          Vị trí
          <select {...register("position")}>
            <option value="">Chưa chọn</option>
            {Object.entries(positions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>
      {errors.jerseyNumber && <p id="player-number-error" className={styles.error} role="alert">{errors.jerseyNumber.message}</p>}
      <label className={styles.field}>
        Ảnh đại diện
        <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="avatar-form-hint" />
        <span className={styles.hint} id="avatar-form-hint">JPG, PNG hoặc WebP, tối đa 2 MB.</span>
      </label>
      {hasAvatar && (
        <label className={styles.toggle}>
          <input {...register("removeAvatar")} type="checkbox" />
          Gỡ ảnh hiện tại
        </label>
      )}
      <label className={styles.toggle}>
        <input {...register("active")} type="checkbox" />
        Đang hoạt động
      </label>
      <label className={styles.toggle}>
        <input {...register("guest")} type="checkbox" />
        Cầu thủ vãng lai
      </label>
      <p className={styles.hint}>Đánh dấu khách mời thi đấu, không thuộc đội hình chính thức của CLB.</p>
      {errors.root?.message && <p className={styles.error} role="alert">{errors.root.message}</p>}
      <div className={styles.row}>
        <button type="submit" className={styles.primary} disabled={pending}>{pending ? "Đang lưu…" : "Lưu cầu thủ"}</button>
        <Link className={styles.secondary} href="/admin/players">Hủy</Link>
      </div>
    </form>
  );
}
