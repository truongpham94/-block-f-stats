"use client";

import { useActionState, useId, useRef } from "react";
import styles from "@/app/admin/admin.module.css";
import { setPlayerDeleted } from "./actions";

export function PlayerDeletionButton({ id, version, name, deleted }: { id: string; version: number; name: string; deleted: boolean }) {
  const labelId = useId();
  const descriptionId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [error, action, pending] = useActionState(() => setPlayerDeleted({ id, version, deleted: !deleted }), "");
  const label = deleted ? "Khôi phục" : "Xóa";
  const buttonClass = deleted ? styles.secondary : styles.danger;

  return (
    <>
      <button
        type="button"
        ref={trigger}
        className={buttonClass}
        aria-label={`${label} ${name}`}
        onClick={() => dialog.current?.showModal()}
      >
        {label}
      </button>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby={labelId}
        aria-describedby={descriptionId}
        onCancel={(event) => { if (pending) event.preventDefault(); }}
        onClose={() => trigger.current?.focus()}
      >
        <form action={action} className={styles.stack} aria-busy={pending}>
          <h2 id={labelId}>{label} cầu thủ?</h2>
          <p id={descriptionId}>{deleted
            ? <>Đưa <strong>{name}</strong> trở lại danh sách cầu thủ.</>
            : <>Ẩn <strong>{name}</strong> khỏi danh bạ và danh sách chọn cho trận mới. Lịch sử thi đấu được giữ lại.</>}</p>
          {error && !pending && <p className={styles.error} role="alert">{error}</p>}
          <div className={styles.row}>
            <button className={styles.secondary} type="button" disabled={pending} onClick={() => dialog.current?.close()}>Hủy</button>
            <button className={buttonClass} type="submit" disabled={pending}>
              {pending ? (deleted ? "Đang khôi phục…" : "Đang xóa…") : `${label} cầu thủ`}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
