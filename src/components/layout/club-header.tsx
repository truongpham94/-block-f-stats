import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

export function ClubHeader({ members, children, homeHref = "/" }: { members?: number; children?: ReactNode; homeHref?: string }) {
  return (
    <header className="club-header">
      <div className="club-brand">
        <Link className="club-identity" href={homeHref}>
          <Image className="club-logo" src="/block-f-logo.png" alt="" width={58} height={66} preload />
          <div className="grow">
            <p className="eyebrow gold">Football · Friends · Family</p>
            <span className="brand-name">BLOCK F FC</span>
            <p className="muted">
              Elite Football{members !== undefined && ` · ${members} thành viên`}
            </p>
          </div>
        </Link>
        <Link className="button" href="/admin">Quản trị</Link>
      </div>
      {children}
    </header>
  );
}
