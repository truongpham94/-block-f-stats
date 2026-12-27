# Block F UI V2 review

All seven phases of the implementation plan are complete on the local `feat/ui-v2` branch. The review build uses the existing local Supabase fixtures. The production release is pending owner approval.

## What changed

- The public header uses the existing logo and wordmark with horizontal navigation from 768 px and safe-area bottom navigation on phones.
- The home page puts the latest result and scoring leaders side by side on desktop. Mobile follows the same reading order. Light CAP and goalkeeper cards retain existing statistics and denominators. The squad summary links to the full directory and every dashboard guest profile.
- The directory uses two columns on mobile, four on tablet and five on desktop where space permits. Picture areas reserve their size, and existing Storage URLs supply real shots where available. The profile keeps all four tabs, its chart, statistics and match-history features.
- Matches use a featured result and compact dated rows in month groups. Match detail uses a scoreboard and two lineup panels. Standings highlight the active metric and preserve the existing consecutive displayed ranks and equal-stat ordering.
- Public loading states follow their destination layout. The existing empty, not-found and retry states remain available.

## Regression checks

| Command | Result |
|---|---|
| `pnpm lint` | Passed |
| `pnpm typecheck` | Passed |
| `pnpm test` | 16 unit tests passed |
| `pnpm test:db` | 114 pgTAP assertions passed |
| `node --env-file=.env.local --test supabase/tests-integration/concurrency.test.mjs` | Two tests passed |
| `pnpm build` | Passed |
| `PLAYWRIGHT_PRODUCTION=1 pnpm test:e2e` | 20 passed, including four admin journeys |

The automated browser checks covered 360, 390, 430, 768, 1024 and 1440 px. Cases include keyboard navigation, axe WCAG A/AA rules, long Vietnamese names, large scores, zero stats, empty periods, a drawn fixture and a period with one published match. The admin avatar test loaded the actual uploaded local photo on the public roster and verified the initials fallback when the browser request was interrupted. The database check needed an authorized retry because the Supabase CLI attempted to write its user-local telemetry cache outside the sandbox.

Sixteen route-and-period snapshots compared season and profile totals, published scores and lineups, standings rows and links. Fourteen matched byte for byte in the final capture. The two directory snapshots matched after excluding temporary guest records added by the local Playwright runs. All other links and values were identical. The data query layer, date filters, ranking implementation, Supabase migrations, generated types, admin implementation and deployment workflows match the baseline.

## Local browser performance

These are decoded bytes observed by Chromium at 390 × 844 using a fresh context and a production-mode build on the existing fixture database. Individual paint timings are affected by local scheduling and cache state.

| Screen | JS before → after (KiB) | CSS before → after (KiB) | HTML before → after (KiB) |
|---|---:|---:|---:|
| Home | 514.6 → 538.3 | 40.2 → 38.8 | 73.5 → 59.5 |
| Directory | 513.8 → 531.7 | 40.2 → 50.9 | 42.2 → 86.4 |
| Player profile | 932.6 → 950.3 | 40.2 → 50.9 | 38.6 → 46.9 |
| Match list | 513.8 → 530.6 | 40.2 → 38.8 | 56.7 → 90.8 |
| Match detail | 513.0 → 531.2 | 40.2 → 50.9 | 33.3 → 44.8 |
| Player standings | 514.6 → 531.7 | 40.2 → 50.9 | 49.7 → 61.7 |

The initial V2 capture showed that lists prefetched a roughly 422 KiB chart chunk. Disabling automatic prefetch for dense player links removed that chunk from list-page measurements. Using CSS for the compact match jersey reduced the match-list HTML relative to the first V2 capture. The final directory and match-list HTML is larger than the baseline because cards include more of the existing statistics and score context. Initial paint samples vary across views. The median across the 21 captures was 32 ms before and 28 ms after. The largest observed cumulative layout shift was 0.050 before and 0.000 after reserving the loading viewport.

The captures use synthetic fixture data and show initials where fixtures lack photos. They provide local Chromium evidence, with production-photo transfer sizes and physical-device measurements outside this review.

## Review artifacts

- The local app is available at `http://localhost:3000/`.
- Open `/tmp/blockf-ui-v2/review.html` for the paired screenshots. Each of the seven screen variants has before and after images at 390 × 844, 768 × 1024 and 1440 × 900.
- Raw browser measurements and rendered-data comparisons are under `/tmp/blockf-ui-v2/before/` and `/tmp/blockf-ui-v2/after/`.

## Changed files and rollback

- Public shell, tokens and state layouts under `src/app/(public)/`, `src/app/globals.css`, `src/components/layout/` and `src/components/shared/`.
- Public route views for home, directory, profile, matches, match detail and standings under `src/app/(public)/`.
- Public presentation components under `src/features/players/`, `src/features/matches/`, `src/features/leaderboards/` and `src/features/captains/`.
- Regression coverage in `tests/e2e/public.spec.ts` and `tests/e2e/admin.spec.ts`, with audit and implementation notes in `docs/`.

The baseline release is `48585c9`. The dedicated branch and its phase commits provide the review and rollback boundary. After any approved release, the existing production rollback workflow can restore the prior application deployment. The UI upgrade requires no database rollback.
