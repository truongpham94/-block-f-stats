# Task ledger

| ID | Milestone | Owner | Depends on | Acceptance and required tests | Status |
|---|---|---|---|---|---|
| ASSESS-01 | Wave 0 | Lead | — | Read sources, preserve user files, create branch and ledger | VERIFIED |
| BASE-01 | M0 | Lead / A1 | ASSESS-01 | Locked install, local server, lint and strict TypeScript | VERIFIED |
| DB-01 | M1 | Database / A2 | BASE-01 | Fresh local reset, generated types, auth and grants tests | VERIFIED |
| UI-01 | M4 | Public / A3 | BASE-01 | Original logo, responsive reusable UI, screenshot and keyboard checks | VERIFIED |
| DB-02 | M2 | Database / A2 | DB-01 | pgTAP proves atomic validation and optimistic locking | VERIFIED |
| ADMIN-01 | M2 | Admin / A5 | DB-01, DB-02 | Playwright auth, players, uploads, and match lifecycle | VERIFIED |
| DB-03 | M3 | Database / A6 | DB-01 | Fixture-backed pgTAP assertions for statistical definitions and ranks | VERIFIED |
| PUBLIC-01 | M5 | Public / A4 | UI-01, DB-03 | Dashboard, roster, match history/detail and filters | VERIFIED |
| PROFILE-01 | M6 | Public / A6 | PUBLIC-01 | Four URL-backed tabs, local fixture comparisons | VERIFIED |
| RANK-01 | M7 | Public / A4 | PUBLIC-01, DB-03 | Player and CAP rankings, stable ties | VERIFIED |
| REPORT-01 | M7 | Admin / A5 | ADMIN-01, DB-03 | Authenticated, period-scoped, four-sheet XLSX | VERIFIED |
| REVIEW-01 | Waves 5–6 | QA/security/visual | Integrated application | Independent reviews and verified remediation | VERIFIED |
| RELEASE-01 | M8 | Lead / A9 | REVIEW-01 | Full suite and Vercel-compatible release/restore guides | VERIFIED |
| INFRA-01 | Owner follow-up | Lead / A9 | RELEASE-01 | Two-environment docs, preview/autodeploy disablement, CI gate, owner-approved sole production deploy, target verification and smoke test | BLOCKED |
| BACKUP-01 | Owner follow-up | Lead / A9 | INFRA-01 | Weekly encrypted database and Storage backup workflow; verified local restore | IN_PROGRESS (database restore verified; Storage restore pending) |
| DATA-01 | Production data | Lead | CI and production migration | Replace the demo dataset with the 25 owner-supplied players and portraits, remove empty demo metadata, keep admin Auth membership, and verify the final production state | VERIFIED (production, 2026-12-17: 25 players, 25 photos, 0 matches, 2 seasons and 1 receipt removed, admin retained) |
| GUEST-01 | Player records | Lead | DB-01, ADMIN-01, PUBLIC-01, REPORT-01 | Persist and manage the guest-player tag; show it in player lists, match rosters, profiles, rankings, and exports; verify legacy updates preserve the flag | VERIFIED (local migration/pgTAP, lint, unit tests, typecheck, build, focused admin E2E) |
| FEEDBACK-01 | Public dashboard | Lead | PUBLIC-01, RANK-01 | Outline season metrics in a contrasting panel, color podium steps by actual rank, move admin login to footer, and verify responsive rendering | VERIFIED (lint, typecheck, unit, pgTAP, build, focused feedback E2E, and responsive/axe E2E cases; full-suite fixture limitation recorded in TEST_REPORT.md) |
| FEEDBACK-02 | Public dashboard | Lead | FEEDBACK-01 | Remove the duplicate player-count metric, balance the remaining three metrics, remove the confusing decorative F watermark, and verify mobile rendering | VERIFIED (lint, typecheck, unit, pgTAP, build, and focused responsive feedback E2E) |
