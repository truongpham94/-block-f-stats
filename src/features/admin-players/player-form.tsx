"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useForm } from "react-hook-form";
import { positions } from "@/features/admin/labels";
import styles from "@/app/admin/admin.module.css";
import { savePlayer } from "./actions";
import { AvatarCropDialog, type AvatarCrop } from "./avatar-crop-dialog";
import { avatarMaxBytes, isAvatarType, playerFormSchema, type PlayerFormValues } from "./validation";

type CropSource = { source: File; crop?: AvatarCrop };
type PendingAvatar = { source: File; crop: AvatarCrop; file: File; url: string };

export function PlayerForm({ values, hasAvatar }: { values: PlayerFormValues; hasAvatar: boolean }) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const saving = useRef(false);
  const [saved, setSaved] = useState(false);
  const [avatar, setAvatar] = useState<PendingAvatar | null>(null);
  const [cropSource, setCropSource] = useState<CropSource | null>(null);
  const [avatarError, setAvatarError] = useState("");
  const { register, handleSubmit, setValue, setError, clearErrors, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(playerFormSchema),
    defaultValues: values,
  });

  const previewUrl = avatar?.url;
  useEffect(() => {
    if (previewUrl) return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function selectAvatar(event: ChangeEvent<HTMLInputElement>) {
    const source = event.currentTarget.files?.[0];
    if (!source) return;
    event.currentTarget.value = "";
    if (!source.size || source.size > avatarMaxBytes || !isAvatarType(source.type)) {
      setAvatarError("Chọn ảnh JPG, PNG hoặc WebP hợp lệ, tối đa 2 MB.");
      return;
    }
    setAvatarError("");
    setCropSource({ source });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (cropSource) return;

    await handleSubmit(async (fields) => {
      if (saving.current) return;
      saving.current = true;
      clearErrors("root");

      try {
        const request = new FormData();
        if (avatar) request.set("avatar", avatar.file);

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
      <div className={styles.field} role="group" aria-labelledby="avatar-field-label">
        <span id="avatar-field-label">Ảnh đại diện</span>
        <input
          ref={fileInput}
          className={styles.avatarInput}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-label="Tệp ảnh đại diện"
          hidden
          disabled={pending}
          onChange={selectAvatar}
        />
        <div>
          <button
            className={styles.secondary}
            type="button"
            disabled={pending}
            aria-describedby={avatarError ? "avatar-form-hint avatar-form-error" : "avatar-form-hint"}
            onClick={() => fileInput.current?.click()}
          >{avatar ? "Chọn ảnh khác" : "Chọn ảnh"}</button>
        </div>
        <span className={styles.hint} id="avatar-form-hint">JPG, PNG hoặc WebP, tối đa 2 MB.</span>
      </div>
      {avatarError && <p id="avatar-form-error" className={styles.error} role="alert">{avatarError}</p>}
      {avatar && (
        <div className={styles.row}>
          <span className={`${styles.avatar} ${styles.cropPreview}`}>
            <Image src={avatar.url} alt="Xem trước ảnh đại diện" width={60} height={60} unoptimized />
          </span>
          <button className={styles.secondary} type="button" disabled={pending} onClick={() => setCropSource(avatar)}>Canh lại</button>
          <button className={styles.secondary} type="button" disabled={pending} onClick={() => setAvatar(null)}>Bỏ ảnh đã chọn</button>
        </div>
      )}
      {hasAvatar && !avatar && (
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
        Khách mời
      </label>
      <p className={styles.hint}>Đánh dấu khách mời thi đấu, không thuộc đội hình chính thức của CLB.</p>
      {errors.root?.message && <p className={styles.error} role="alert">{errors.root.message}</p>}
      <div className={styles.row}>
        <button type="submit" className={styles.primary} disabled={pending}>{pending ? "Đang lưu…" : "Lưu cầu thủ"}</button>
        <Link className={styles.secondary} href="/admin/players">Hủy</Link>
      </div>
      {cropSource && (
        <AvatarCropDialog
          source={cropSource.source}
          crop={cropSource.crop}
          onCancel={() => setCropSource(null)}
          onApply={(file, crop) => {
            setAvatar({ source: cropSource.source, crop, file, url: URL.createObjectURL(file) });
            setValue("removeAvatar", false);
            setCropSource(null);
          }}
        />
      )}
    </form>
  );
}
