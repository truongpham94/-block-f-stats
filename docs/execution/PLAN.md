# Execution plan

The integration branch is `feat/block-f-v4-premium`. Existing specifications, the master prompt, and reference assets are preserved.

The deployment follow-up replaces the prior hosting decision. The only environments are local and production at https://blockf.vercel.app. No preview or staging resources are permitted. GitHub Actions verifies main and exclusively orchestrates production releases. Weekly encrypted backup and local restore are release work.

| Wave | Scope | Entry requirement |
|---|---|---|
| 0 | Assessment and execution ledger | Read repository, product, architecture, milestones and visual sources |
| 1 | M0 foundation | Assessment |
| 2 | M1 database/auth and M4 design system | Shared package and type conventions from M0 |
| 3 | M2 admin/match writes and M3 statistical contracts | M1 schema and authorization |
| 4 | M5 public pages, M6 profile and M7 leaderboards/reports | Design and stable DB contracts |
| 5–6 | Independent QA, code/security and visual review, remediation | Integrated local application |
| 7 | M8 release checks and handoff | Release blockers resolved or documented |

Implementation may proceed on independent contracts as they stabilize. Acceptance gates remain ordered by dependency. Native agents work in disjoint directories in the shared checkout. The lead owns dependency versions, lockfile, shared Next.js config, environment, SSR, CI, and release acceptance.

The local CI and production/backup workflow configuration is implemented. A synthetic database backup has been restored and row totals compared in an isolated local Supabase database. INFRA-01 remains blocked until the owner creates the exact target projects, sets repository-level GitHub variables/secrets, and manually runs the initial release. A read-only HTTP check found the requested URL currently returns Vercel `DEPLOYMENT_NOT_FOUND`. GitHub Free cannot enforce branch protection on a private repository; the owner must hold merges until CI passes unless the existing account plan supports protected branches.
