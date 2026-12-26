"use client";

import Image from "next/image";
import type { CSSProperties } from "react";

export function Avatar({ name, src, size = 44, className, eager }: {
  name: string; src?: string | null; size?: number; className?: string; eager?: boolean;
}) {
  const initials = name.trim().split(/\s+/).slice(-2).map((word) => Array.from(word)[0]).join("").toLocaleUpperCase("vi");

  return (
    <span className={className ? `avatar ${className}` : "avatar"} aria-hidden="true" style={{ "--avatar-size": `${size}px` } as CSSProperties}>
      <span>{initials}</span>
      {src && (
        <Image
          key={src}
          src={src}
          width={size}
          height={size}
          loading={eager ? "eager" : "lazy"}
          unoptimized
          alt=""
          onError={(event) => { event.currentTarget.hidden = true; }}
        />
      )}
    </span>
  );
}
