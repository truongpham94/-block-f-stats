# Block F UI V2 baseline

The unchanged application was reviewed at commit `48585c9` with the existing local Supabase fixture data. The baseline uses the same production-mode Next.js build that the final review will use.

## Public routes and behavior

| Route | Current presentation and contracts |
|---|---|
| `/` | Club identity, active-member count, year and month filters, published match/goal/assist totals, latest result, scoring and assists leaders, CAP and goalkeeper highlights, and squad grouped by position. All dashboard guests remain reachable from here. |
| `/players` | Vietnamese name and shirt-number search via `q`, position links via `position`, and preserved `year`/`month`. Official players appear by position. The dedicated directory retains its existing five-guest limit. |
| `/players/[slug]` | Overview, personal, matches and CAP via `tab`. Period filters, match outcome/CAP filters, pagination and expanded history use `year`, `month`, `outcome`, `captain`, `page` and `open`. Published-history access for archived players and existing statistics and charts remain. |
| `/matches` | Most recent published matches first, with `year`, `month`, pagination and full-scoreboard links. |
| `/matches/[id]` | Scoreboard, venue when available, captain names, both lineups, goals, assists and cards. Date context and back links use the existing period. Draft matches are private. |
| `/leaderboards` | Public player and CAP views via `tab`, available player measures via `metric`, and both period filters. Current public positions are consecutive after the existing equal-stat ordering. Statistical ties in the underlying data stay intact. Guest exclusion and the CAP list tail are unchanged. |

The public route group owns the shared shell and presentation. Club headers, navigation, player cards, scoreboards, podium and table markup are reused across public pages. `src/features/statistics/public-data.ts`, `src/lib/period.ts`, the Supabase clients and SQL are the data boundary. Server Components fetch public data. Client code is limited to interactions such as filters, navigation, charts and avatar error handling. Admin pages and auth have their own layout and CSS module. The public design moves into a public-only stylesheet, preserving the existing global resets and admin styling.

The existing Be Vietnam Pro covers Vietnamese UI text and Playfair Display supplies the wordmark. Reuse both and apply tabular numerals and a local condensed-font fallback to scores. The club logo and existing avatar URLs remain the image sources. The synthetic fixture roster does not include a complete photo library, so review screenshots show the actual fallback initials wherever the fixture has no photo.

## Baseline verification

| Command | Result |
|---|---|
| `pnpm lint` | Passed |
| `pnpm typecheck` | Passed |
| `pnpm test` | 16 passed |
| `pnpm test:db` | 114 assertions passed on local Supabase |
| `pnpm build` | Passed |
| `PLAYWRIGHT_PRODUCTION=1 pnpm test:e2e` | 18 passed, including admin workflows and existing mobile accessibility cases |

Captured 21 viewport screenshots for seven public views at 390 × 844, 768 × 1024 and 1440 × 900, plus six full-page captures. The baseline screenshots and browser measurements are in `/tmp/blockf-ui-v2/before/`. The 760 px shell and fixed bottom navigation at desktop widths, long home roster and large dark highlights are visible in the baseline. Browser timings are local Chromium samples with a fresh context per page, rather than production or physical-device measurements.

## Implementation checklist

- [x] Phase 0. Audit routes, code and local baseline.
- [x] Phase 1. Public design tokens, responsive shell and navigation. Build and nine focused browser cases passed, covering the six target widths, keyboard navigation and axe checks. Updated the synthetic podium selector for the scoped stylesheet and corrected contrast found by the browser checks.
- [x] Phase 2. Season overview, latest result, highlights and squad summary. Nine focused cases passed across the six target widths, followed by four desktop/mobile checks after final alignment. The compact guest disclosure keeps all dashboard guest links, including guests beyond the directory limit.
- [x] Phase 3. Player cards, roster controls and player profiles. Nine focused cases passed for profile tabs, search, position links, accessibility and viewport fit. Three cases passed after the final mobile numeric layout adjustment. Portraits keep the existing Storage URLs, defer offscreen images and reserve their image area.
- [x] Phase 4. Match history, scoreboards and standings. Ten focused Playwright cases passed, covering a drawn fixture, match and lineup links, available sort options, CAP and all six target widths. Reviewed match and standings screenshots at 390, 768 and 1440 pixels.
- [x] Phase 5. Responsive, accessibility, loading and performance polish. The 16-case public Playwright suite passed, including viewport fit from 360 to 1440 pixels, keyboard and axe checks, and explicit long-name and large-score coverage. Route-shaped loading states retain the existing retry and empty behavior.
- [x] Phase 6. Full regression checks and local review package. All 20 E2E cases passed, and the final 16 snapshots matched the baseline after accounting for temporary guest records created by Playwright. The review contains before/after screenshots, browser measurements and release evidence. [UI V2 review](ui-v2-review.md)
