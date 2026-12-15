# Block F Stats

A Vietnamese football club site for match results, player profiles, captain rankings, and match administration. PostgreSQL derives statistics directly from the published match and participation records.

## Local setup

Use Node.js 24 LTS, pnpm 11.9.0, and a running Docker engine. Install the pinned pnpm version with `corepack enable` and `corepack prepare pnpm@11.9.0 --activate`, or install that version directly if your Node distribution omits Corepack.

```sh
pnpm install --frozen-lockfile
pnpm exec supabase start
node scripts/local-env.mjs
pnpm dev
```

Open [the local dashboard](http://localhost:3000/) and [admin sign-in](http://localhost:3000/admin/login). The local seed adds synthetic 2026–2027 fixtures and a local-only account `admin@blockf.test` with password `BlockF-local-2027!`. The app reads these variables from `.env.local` or the deployment environment.

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project API URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key for the same project |

The local environment script writes only the local URL and publishable key. To replace an existing local env file deliberately, use `node scripts/local-env.mjs --replace`.

## Verification

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm test:db
pnpm exec playwright install chromium
pnpm build
PLAYWRIGHT_PRODUCTION=1 pnpm test:e2e
```

Playwright browser journeys require the disposable local Supabase stack with its seeded fixtures. A local reset restores the sample data. Verification commands and results are recorded in the [test report](docs/execution/TEST_REPORT.md).

## Operations

- Production uses [https://blockf.vercel.app](https://blockf.vercel.app), Vercel Hobby and one Supabase Free project in Singapore where supported. Estimated infrastructure budget is $0/month.
- [Production setup and deployment](docs/deployment/PRODUCTION.md)
- [Weekly encrypted backups and local restore](docs/deployment/BACKUP_RESTORE.md)
- [Release checklist](docs/execution/RELEASE.md)
- [Architectural overview](docs/ARCHITECTURE.md)
