import { LoadingSkeleton, type LoadingView } from "@/components/shared/page-elements";
import { ClubHeader } from "./club-header";

export function PublicLoading({ view }: { view: LoadingView }) {
  return (
    <>
      <ClubHeader />
      <main id="main-content" className="public-main public-loading" tabIndex={-1}><LoadingSkeleton view={view} /></main>
    </>
  );
}
