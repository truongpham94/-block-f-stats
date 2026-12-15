import Link from "next/link";
import { ClubHeader } from "@/components/layout/club-header";
import { PageHeading } from "@/components/shared/page-elements";

export default function PublicNotFound() {
  return (
    <>
      <ClubHeader />
      <main id="main-content" className="public-main" tabIndex={-1}>
        <PageHeading title="Không tìm thấy trang" />
        <div className="card empty-state">
          <p>Nội dung này không còn khả dụng.</p>
          <Link href="/" className="button primary wide">Về trang chủ</Link>
        </div>
      </main>
    </>
  );
}
