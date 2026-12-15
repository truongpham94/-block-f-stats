"use client";

import { CalendarDays, House, Trophy, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

const links = [
  { href: "/", label: "Trang chủ", Icon: House },
  { href: "/players", label: "Cầu thủ", Icon: UserRound },
  { href: "/matches", label: "Trận đấu", Icon: CalendarDays },
  { href: "/leaderboards", label: "Xếp hạng", Icon: Trophy },
];

export function BottomNavigation() {
  const pathname = usePathname();
  const current = useSearchParams();
  const query = new URLSearchParams();

  for (const key of ["year", "month"]) {
    const value = current.get(key);
    if (value) query.set(key, value);
  }

  return (
    <nav aria-label="Điều hướng chính" className="bottom-nav">
      {links.map(({ href, label, Icon }) => {
        const active = pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
        return (
          <Link href={query.size ? `${href}?${query}` : href} aria-current={active ? "page" : undefined} key={href}>
            <Icon aria-hidden="true" size={19} strokeWidth={2} />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
