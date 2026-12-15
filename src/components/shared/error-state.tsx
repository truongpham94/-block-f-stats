"use client";

import { useRouter } from "next/navigation";
import { startTransition } from "react";

export function ErrorState({ reset }: { reset: () => void }) {
  const router = useRouter();

  function retry() {
    startTransition(() => {
      router.refresh();
      reset();
    });
  }

  return (
    <div className="card error-state" role="alert">
      <h1>Không thể tải dữ liệu</h1>
      <p>Vui lòng thử lại sau ít phút.</p>
      <button className="button primary wide" type="button" onClick={retry}>Thử lại</button>
    </div>
  );
}
