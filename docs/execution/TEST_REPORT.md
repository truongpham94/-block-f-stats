# Test report

- Initial repository and reference inspection completed.
- Local Docker API is reachable with approval. The machine runs unrelated containers, so verification will target only the isolated Block F Supabase stack.

## Development and review evidence

| Command | Observed result |
|---|---|
| `pnpm install --frozen-lockfile` | Lockfile resolution and installation completed during the local CLI invocation. |
| `pnpm exec supabase db reset --local` | Passed on 127.0.0.1:54322. Three migrations and synthetic fixtures replayed. |
| `pnpm db:types` | Generated TypeScript from the running local schema. |
| `pnpm test:db` | Passed 77 pgTAP assertions. |
| `node --env-file=.env.local --test supabase/tests-integration/concurrency.test.mjs` | Passed two tests. Sign-up is disabled, concurrent creates are idempotent, and only one concurrent versioned edit succeeds. |
| `pnpm build` | Passed after externalizing ExcelJS. The first build with patched `unzipper` tried to statically resolve its optional S3 dependency. |
| `pnpm audit` | Initial high `unzipper` and moderate `uuid` advisories resolved with scoped overrides. One moderate `glob` advisory remains outside the in-memory XLSX path. |

One initial migration attempt failed because a SQL return column needed quoting. A subsequent fresh reset succeeded. The initial concurrency run found email password login was disabled by the local CLI configuration. The corrected local stack passed both registration-denial and password-authenticated tests.

## Final verification after remediation

| Command | Result |
|---|---|
| `pnpm install --frozen-lockfile` | Passed. |
| `pnpm lint` | Passed after the final UI edits. |
| `pnpm typecheck` | Passed after the final UI edits. |
| `pnpm test` | Passed, 11 tests across 2 files. |
| `pnpm exec supabase db reset --local` | Passed from a clean local database with all 3 migrations and local synthetic fixtures. |
| `pnpm test:db` | Passed, 77 pgTAP assertions. |
| `node --env-file=.env.local --test supabase/tests-integration/concurrency.test.mjs` | Passed, registration stays disabled and concurrent RPC writes preserve CAS and idempotency. |
| `pnpm build` | Passed on the final release candidate. |
| `PLAYWRIGHT_PRODUCTION=1 pnpm test:e2e` | Passed, 14 browser tests, including admin/auth/data-entry/XLSX, public navigation, published-only data, accessibility, keyboard, empty states, and widths 360, 390, 430, 768, and 1440. |
| `pnpm audit --prod` | Reports one moderate upstream `glob` advisory inside ExcelJS archiver dependencies. Spreadsheet output uses ExcelJS's in-memory writer and does not invoke affected filesystem glob methods. |
| Screenshot comparison | Captures saved under `docs/execution/visuals/` for both dashboard and profile at all five required widths. The exact original logo is installed under `public/`. |

The independent error-injection QA run found that the initial retry button reset its error boundary without refetching route data. Retry now calls `router.refresh()` alongside the boundary reset. This production retry path has been implemented and rebuilt. The dedicated fault-injection recovery browser check was not rerun after the fix; ordinary route and complete Playwright checks passed.

## Deployment follow-up verification

| Command or action | Result |
|---|---|
| `pnpm install --frozen-lockfile` | Passed; lockfile already satisfied. |
| `pnpm lint` | Passed with no warnings after cleanup. |
| `pnpm typecheck` | Passed. |
| `pnpm test` | Passed, 11 unit cases across 2 files. |
| `pnpm build` | Passed. |
| YAML parsing of all GitHub workflows and `vercel.json` | Passed. |
| Whitespace check for edited files | Passed. Existing generated `src/types/database.types.ts` contains trailing spaces from the type generator and was left untouched as required. |
| `SUPABASE_TELEMETRY_DISABLED=1 pnpm test:db` | Passed, 77 pgTAP assertions on local Supabase. |
| Local restore drill | Passed. A custom-format dump restored into a separate database with matching player/match/team/migration totals (14/12/24/3). |
| Storage object restore | Not exercised; no storage fixture exists in local synthetic seeds. |

## Public dashboard feedback (2026-12-18)

| Command | Result |
|---|---|
| `pnpm lint` | Passed after dashboard feedback changes. |
| `pnpm typecheck` | Passed. |
| `pnpm test` | Passed, 11 tests across 2 files. |
| `SUPABASE_TELEMETRY_DISABLED=1 pnpm test:db` | Passed, all 89 pgTAP tests. |
| `pnpm build` | Passed with Next.js 16.5.1. |
| `SUPABASE_TELEMETRY_DISABLED=1 pnpm test:e2e tests/e2e/public.spec.ts -g 'dashboard feedback styling'` | Passed. Verifies metric outlines and panel contrast, podium rank colors, and footer admin entry without requiring seeded matches. |
| `SUPABASE_TELEMETRY_DISABLED=1 pnpm test:e2e` | 10 passed and 4 failed in the local data state. One failure was the initial feedback test requiring podium rows; that check has since been made independent of seed data and passed in the focused run. The remaining pre-existing public E2E cases expect demo rows dated 26/02/2027 and named standings that are absent from the current local database. The dashboard/profile responsive and accessibility cases at 360, 390, 430, 768, and 1440px passed in that run. |

The first E2E attempt was blocked by sandbox networking (`listen EPERM` on 127.0.0.1:3210); the approved local-server run completed. The local Supabase stack was not reset, preserving existing local data.

## Additional dashboard feedback (2026-12-18)

| Command | Result |
|---|---|
| `pnpm lint` | Passed after removing the repeated player metric and header watermark. |
| `pnpm typecheck` | Passed. |
| `pnpm test` | Passed, 11 tests across 2 files. |
| `SUPABASE_TELEMETRY_DISABLED=1 pnpm test:db` | Passed, 89 pgTAP tests. |
| `pnpm build` | Passed with Next.js 16.5.1. |
| `SUPABASE_TELEMETRY_DISABLED=1 pnpm test:e2e tests/e2e/public.spec.ts -g 'dashboard feedback styling'` | Passed at 390px. Verifies 3 evenly distributed metrics, no repeated player-count label, official logo visibility, no header pseudo-element watermark, and previous feedback styles. |
