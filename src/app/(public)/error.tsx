"use client";

import { ClubHeader } from "@/components/layout/club-header";
import { ErrorState } from "@/components/shared/error-state";

export default function PublicError({ reset }: { reset: () => void }) {
  return (
    <>
      <ClubHeader />
      <main id="main-content" className="public-main" tabIndex={-1}><ErrorState reset={reset} /></main>
    </>
  );
}
