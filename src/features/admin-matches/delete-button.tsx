"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import styles from "@/app/admin/admin.module.css";
import { deleteMatch } from "./actions";

export function DeleteMatchButton({ id, version, date }: { id: string; version: number; date: string }) {
  const labelId = useId();
  const descriptionId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const saving = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function confirm() {
    if (saving.current) return;
    saving.current = true;
    setPending(true);
    setError("");

    try {
      const result = await deleteMatch({ id, version });
      if (!result.ok) {
        setError(result.message);
        return;
      }

      dialog.current?.close();
      router.replace("/admin/matches?status=deleted", { scroll: false });
      router.refresh();
    } catch {
      setError("Tạm thời không thể xóa trận đấu. Vui lòng thử lại.");
    } finally {
      setPending(false);
      saving.current = false;
    }
  }

  return (
    <>
      <button
        type="button"
        ref={trigger}
        className={styles.danger}
        aria-label={`Xóa trận ngày ${date}`}
        onClick={() => {
          setError("");
          dialog.current?.showModal();
        }}
      >
        Xóa
      </button>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby={labelId}
        aria-describedby={descriptionId}
        onCancel={(event) => { if (pending) event.preventDefault(); }}
        onClose={() => trigger.current?.focus()}
      >
        <div className={styles.stack}>
          <h2 id={labelId}>Xóa trận đấu?</h2>
          <p id={descriptionId}>Kết quả ngày {date} và thống kê của trận sẽ bị xóa.</p>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <div className={styles.row}>
            <button className={styles.secondary} type="button" disabled={pending} onClick={() => dialog.current?.close()}>Hủy</button>
            <button className={styles.danger} type="button" disabled={pending} onClick={confirm}>{pending ? "Đang xóa…" : "Xóa trận đấu"}</button>
          </div>
        </div>
      </dialog>
    </>
  );
}
