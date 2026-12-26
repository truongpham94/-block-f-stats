import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export function PageHeading({ title, back }: { title: string; back?: string }) {
  return (
    <div className="page-heading">
      <h1>{title}</h1>
      {back && (
        <Link className="button link" href={back}>
          <ChevronLeft size={13} aria-hidden="true" /> Quay lại
        </Link>
      )}
    </div>
  );
}

export function SectionHeading({ title, href }: { title: string; href?: string }) {
  return (
    <div className="section">
      <h2>{title}</h2>
      {href && (
        <Link className="button link" href={href} aria-label={`Xem tất cả ${title.toLowerCase()}`}>
          Xem tất cả <ChevronRight size={13} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

export function MetricStrip({ metrics }: { metrics: [ReactNode, string][] }) {
  return (
    <div className="stats-metrics">
      {metrics.map(([value, label]) => (
        <div key={label}><strong>{value}</strong><small>{label}</small></div>
      ))}
    </div>
  );
}

export function MetricTiles({ metrics }: { metrics: [ReactNode, string][] }) {
  return (
    <div className="tiles">
      {metrics.map(([value, label]) => (
        <div className="tile" key={label}><strong>{value}</strong><small>{label}</small></div>
      ))}
    </div>
  );
}

export function Tabs({ label, links }: {
  label: string;
  links: { href: string; label: string; title?: string; active: boolean }[];
}) {
  return (
    <nav className="tabs" aria-label={label}>
      {links.map((link) => (
        <Link key={link.href} href={link.href} className="button" scroll={false} title={link.title}
          aria-current={link.active ? "page" : undefined}>
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

export function EmptyState({ message }: { message: string }) {
  return <div className="card empty-state"><p>{message}</p></div>;
}

const skeletonPanels = {
  home: 3,
  roster: 6,
  profile: 3,
  matches: 4,
  match: 3,
  standings: 2,
} as const;

export type LoadingView = keyof typeof skeletonPanels;

export function LoadingSkeleton({ view }: { view: LoadingView }) {
  return (
    <div aria-busy="true" role="status">
      <span className="sr-only">Đang tải dữ liệu</span>
      <div className={`loading-layout loading-${view}`} aria-hidden="true">
        {view !== "home" && <span className="skeleton-fill skeleton-heading" />}
        {Array.from({ length: skeletonPanels[view] }, (_, index) => (
          <div className="card skeleton-panel" key={index}>
            <span className="skeleton-fill skeleton-short" />
            <span className="skeleton-fill" />
            <span className="skeleton-fill skeleton-short" />
          </div>
        ))}
      </div>
    </div>
  );
}
