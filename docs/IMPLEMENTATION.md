# Milestones

Work sequentially. Estimates are planning ranges for one developer, not commitments. Exactly two environments are allowed: local Docker/Supabase and production at https://blockf.vercel.app. There is no staging or preview environment.

- [x] M0 Foundation (4–6h): initialize Next.js, pnpm, TS strict, Tailwind, shadcn, Supabase CLI, environment example, CI. Gate: local app boots, lint/typecheck pass, no secrets committed.
- [x] M1 Database & security (6–10h): migrations, grants, RLS, admin auth, fixtures and generated types. Gate: fresh reset reproducible; anonymous/admin/non-admin policy tests pass.
- [x] M2 Match & player admin (10–14h): login, player CRUD/avatar, match form, save/delete RPC, stale version handling. Gate: atomic rollback, duplicate players, invalid CAP, score mismatch and unauthorized writes tested.
  - [x] Player deletion follow-up: verify administrator-only soft deletion and restoration, preserved lineups and avatars, stale versions, and exclusion from new lineups. Verified with pgTAP and the admin Playwright suite at mobile width.
  - [x] Player avatar cropping. Verify drag, keyboard positioning, zoom, circular preview, cancellation and upload during player save. Playwright verified the uploaded file matched the preview and the dialog fit at 360, 390, 430 and 1280 pixels. A 390-pixel Chromium check also verified touch dragging and recovery from an unreadable image.
  - [x] Separate lineup selection from result entry. Verify one-click team assignment, search by name or shirt number, live team counts, captain selection, and score feedback. Playwright verified draft and published saves, preservation of statistics during team moves, and keyboard interaction. Both steps fit at 360, 390, 430 and 1280 pixels in Chromium.
- [x] M3 Statistics engine (8–12h): shared projection and period-filtered RPCs. Gate: fixture assertions for W/D/L, own goals, no appearances, ties, CAP, draft exclusion, edit/delete consistency.
- [x] M4 Design system (6–10h): logo, tokens, header, nav, card/podium/score/hero components. Gate: screenshots at 360, 390, 430 and desktop; no overflow and accessible interaction.
  - [x] UI V2 follow-up. Redesign the public shell, dashboard, directory, profiles, fixtures and standings. Verified six responsive widths, existing admin journeys, and before/after data parity. [UI V2 review](ui-v2-review.md)
- [x] M5 Public pages (8–12h): dashboard, roster, matches, match detail. Gate: link navigation, filtering and empty states verified.
- [x] M6 Player profile (8–12h): all four tabs, charts, match expansion, CAP comparison. Gate: query params persist on refresh and values match SQL fixtures.
- [x] M7 Leaderboards/reports (6–10h): two ranking tabs and XLSX. Gate: stable ties, correct period, report matches public figures; admin-only export.
  - [x] Roster and standings follow-up: show all dashboard guests and include official players without captain appearances. Verified with unit and browser tests.
  - [x] Display one consecutive rank column in the player and captain standings. Verified equal-result ordering, consistent ranks in the podium, player profile and XLSX captain report, and table widths of 360, 390, 430 and 1280 pixels in Chromium.
  - [x] Goalkeeper statistics follow-up: record per-player minutes and goals conceded, retain existing attacking stats in match editing, and rank goalkeeper highlights by clean sheets followed by goals conceded per match. Verified with pgTAP and browser tests.
- [x] M8 Release (6–10h): E2E, accessibility, visual review, local database restore drill, GitHub Actions production release and weekly encrypted backup workflows, production checklist. Gate: all local checks pass. Initial production release remains owner-approved.

Total estimated development effort: 62–96 hours excluding learning, design revisions and external setup. Run lint, typecheck, Vitest, Supabase DB tests (pgTAP), Playwright, production build. Record actual evidence in PRs. Use synthetic data only in fixtures; production starts clean. Verify backup and image restore procedures before launch.

## Owner-approved infrastructure follow-up

- [x] INFRA-01 implementation: Add main-gated CI and production workflow. Disable Vercel Git auto-deployment and preview environments. Verify target Supabase/Vercel IDs, apply backward-compatible migrations before the app, and run smoke checks. Production execution is blocked until owner provisions credentials and approves the initial release.
- [ ] BACKUP-01: Weekly encrypted PostgreSQL and avatar Storage backup workflows are implemented. Database restoration passed in local Supabase; Storage restoration remains to be verified when a local object fixture is available.
- [ ] Production launch: owner creates the Vercel Hobby and single Supabase Free projects, supplies GitHub repository variables/secrets, leaves `PRODUCTION_RELEASES_ENABLED` false, and manually approves the first deployment. Enforce main branch rules when the current GitHub plan supports them.

## First Codex prompt
Read AGENTS.md and all docs. Inspect current repo and reference HTML. Implement M0 only. If the repo is empty initialize in place without deleting supplied docs. Choose compatible stable dependency versions and record them. Configure local Supabase and env example (no real credentials). Add lint, typecheck, test scripts and CI. Run available checks, report what actually passed or could not run, and update M0 checklist. Do not implement later milestones or deploy.

## Next milestone prompt
Read AGENTS.md, docs and current implementation. Implement milestone M1 only (replace M1 with next unchecked milestone). First inspect dependencies and existing tests, identify conflicts, then implement, verify acceptance criteria and report changes and unresolved issues. Do not mark done until verified.
