# Block F Stats — Codex instructions

Read `docs/PRODUCT.md`, `docs/ARCHITECTURE.md`, `docs/IMPLEMENTATION.md` and the HTML in `docs/reference/` before modifying code. The HTML is a visual/interaction reference, not production architecture. Keep UI Vietnamese, documentation and identifiers English.

- Use Next.js App Router, strict TypeScript, pnpm, Tailwind, shadcn/ui, Supabase JS + SSR, PostgreSQL, Zod, React Hook Form, Recharts, Lucide, ExcelJS. Motion is optional. Use a single repository.
- Prefer Server Components for reads and small Client Components for interaction. URL parameters hold public filters and tabs. No Prisma, Redis, separate backend or realtime in MVP.
- All schema, grants, RLS, functions and seeds live in versioned SQL migrations. Generate database types from schema; do not hand-edit generated types.
- Public reads only published matches and safe player fields. Admin mutations require a verified authenticated user and database authorization. Never expose privileged keys. Use atomic RPC for match writes. Do not trust client-calculated totals.
- Use Block F's established identity and original logo. Do not add unrelated style or product branding. Avoid generic dashboard styling; compare at 390px against the current app. Support 360–430px and desktop without horizontal overflow, keyboard navigation and accessible contrast.
- Production is https://blockf.vercel.app on Vercel Hobby with one Supabase Free project in Singapore where supported. Exactly two environments exist: local Docker/Supabase and production. Do not create staging projects, domains, deployments, preview environments, or a develop branch. Never connect automated tests to production.
- Git uses `main`, `feat/*`, and `fix/*`. Require successful CI before merging to `main`. Use isolated worktrees for concurrent agents and keep integration ownership with the orchestrator.
- CI uses GitHub Actions. Vercel Git auto-deploy is disabled. Only `.github/workflows/deploy-production.yml` deploys. Production deploys require successful CI, target-project verification, backward-compatible migrations before app code, and post-deploy smoke checks. The initial release requires an owner-triggered manual run; the owner enables routine automation by setting `PRODUCTION_RELEASES_ENABLED=true`. Destructive migrations require explicit owner approval. Use repository-level secrets/variables so private GitHub Free remains supported without staging environments.
- Keep recurring costs at $0/month. Do not buy domains or create paid/staging infrastructure.
- Implement one milestone at a time. Before changes inspect existing code, describe plan, then implement and test. The initial production release requires explicit owner approval. Subsequent routine releases may be automated after the owner enables the release workflow. Destructive migrations and irreversible production operations always require explicit approval. Never reset production.
- Weekly database and Storage backups are encrypted before artifact upload. Never commit production data. Verify restores against a local database.
- Run relevant lint, typecheck, unit, database and E2E tests. Report actual commands, failures and limitations; never claim unrun checks pass. Update milestone checklist after verification. Do not silently alter business rules.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
