import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { PublicNavigation } from "./public-navigation";

export function ClubHeader({ members, homeHref = "/" }: { members?: number; homeHref?: string }) {
  return (
    <header className="club-header">
      <div className="public-container club-brand">
        <Link className="club-identity" href={homeHref}>
          <Image className="club-logo" src="/block-f-logo.png" alt="" width={50} height={56} preload />
          <div className="grow">
            <p className="eyebrow gold">Football · Friends · Family</p>
            <span className="brand-name">BLOCK F FC</span>
            {members !== undefined && <p className="club-members muted">{members} thành viên</p>}
          </div>
        </Link>
        <Suspense><PublicNavigation /></Suspense>
      </div>
    </header>
  );
}
