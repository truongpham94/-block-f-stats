"use client";

import { Button } from "@/components/ui/button";
import "./globals.css";

export default function GlobalError() {
  return (
    <html lang="vi">
      <body>
        <main className="mx-auto max-w-xl p-6">
          <h1>Không thể tải trang</h1>
          <p className="my-4">Vui lòng thử lại sau ít phút.</p>
          <Button onClick={() => window.location.reload()}>Thử lại</Button>
        </main>
      </body>
    </html>
  );
}
