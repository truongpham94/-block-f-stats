import { ClubHeader } from "@/components/layout/club-header";
import { LoadingSkeleton } from "@/components/shared/page-elements";

export default function Loading() {
  return (
    <>
      <ClubHeader />
      <main id="main-content" className="public-main" tabIndex={-1}><LoadingSkeleton /></main>
    </>
  );
}
