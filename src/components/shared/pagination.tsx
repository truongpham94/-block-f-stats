import Link from "next/link";
import { queryHref } from "@/features/statistics/presentation";

export function Pagination({ path, query, page, hasNext }: {
  path: string;
  query: Record<string, string>;
  page: number;
  hasNext: boolean;
}) {
  if (page === 1 && !hasNext) return null;
  return (
    <nav aria-label="Phân trang" className="row between section">
      {page > 1 ? <Link className="button" href={queryHref(path, { ...query, page: page > 2 ? String(page - 1) : null })}>Trang trước</Link> : <span />}
      <span className="muted">Trang {page}</span>
      {hasNext ? <Link className="button" href={queryHref(path, { ...query, page: String(page + 1) })}>Trang sau</Link> : <span />}
    </nav>
  );
}
