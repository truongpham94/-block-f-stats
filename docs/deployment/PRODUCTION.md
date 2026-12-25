# Production setup and release

## Approved target

- Public URL: `https://blockf.vercel.app`
- Hosting: Vercel Hobby, project `-block-f-stats` ([owner-provided project](https://vercel.com/truongpham94/-block-f-stats))
- Database, Auth, avatar Storage: one Supabase Free project
- Function region: Singapore (`sin1`) where supported
- Initial infrastructure budget: $0/month
- Environments: local development and production only

No staging project, preview deployment, extra hosting, custom domain purchase or paid resource is approved. The `vercel.json` disables Vercel Git-triggered deployments. GitHub Actions is the only deployment orchestrator.

## Owner setup requirements

Use the owner-provided Supabase project `hkyxytxnpvnzsjrbcqqj` ([dashboard](https://supabase.com/dashboard/project/hkyxytxnpvnzsjrbcqqj)); its project URL is `https://hkyxytxnpvnzsjrbcqqj.supabase.co`. Confirm its region is Singapore. Set the production Auth site URL to `https://blockf.vercel.app`, add only that origin and the Supabase callback URL to approved redirects, disable public sign-up, create the intended administrator, and add their Auth UUID to `public.admin_users` using an authenticated operator session.

Use the existing Vercel Hobby project `-block-f-stats` at the owner-provided dashboard URL. Confirm `blockf.vercel.app` is attached as its production domain, select Singapore `sin1` for functions, and disable Git-based deployment in project settings as a second guard. `vercel.json` also disables automatic Git deployments. Do not enable or connect a `Preview` environment.

The repository pins the Vercel framework preset to Next.js and its build command to `pnpm build`. Do not set the project Build Command to `vercel build`: that invokes the Vercel CLI as the app build and can produce an empty deployment. The expected production workflow builds locally with `vercel build --prod` and deploys that prebuilt Next.js output once.

Keep `PRODUCTION_RELEASES_ENABLED` unset or `false` while configuring. The owner reviews the project IDs and runs `Deploy Production` manually from `main` with `operation=deploy`; the workflow checks that the actor is the repository owner and that the exact commit has a successful CI run. This manual owner action is the explicit approval for the initial release. After it succeeds, the owner sets `PRODUCTION_RELEASES_ENABLED=true` to enable automated deploys after successful main CI. The backup schedule runs unattended after its repository secrets are configured. No alternate hostname is selected.

## GitHub configuration

Add these GitHub repository variables:

- `SUPABASE_PROJECT_REF`: `hkyxytxnpvnzsjrbcqqj`.
- `SUPABASE_URL`: `https://hkyxytxnpvnzsjrbcqqj.supabase.co`.
- `SUPABASE_SESSION_POOLER_HOST`: hostname from the production project's **Connect → Session pooler** connection string. Copy the hostname only, without the port or credentials.
- `VERCEL_ORG_ID`: Vercel account/team ID.
- `VERCEL_PROJECT_ID`: ID for the project named `-block-f-stats` whose production alias is `blockf.vercel.app`.
- `PRODUCTION_RELEASES_ENABLED`: leave unset or `false` until the owner approves the first deployment; set to `true` afterward to enable routine auto-deployments.

Add these GitHub repository secrets:

- `SUPABASE_PUBLISHABLE_KEY`: production publishable key.
- `SUPABASE_DB_PASSWORD`: password for the same project.
- `VERCEL_TOKEN`: token allowed to deploy this project.

The backup workflow additionally requires `SUPABASE_DB_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `BACKUP_AGE_RECIPIENT`. Store the matching age private identity outside GitHub and the repository, in owner-controlled recovery storage.

Require a pull request, an approving review, and the successful `CI / verify` check before merging to `main`, and restrict direct pushes wherever the GitHub plan supports private-repository branch protection. [GitHub Free does not provide protected environments or branch protection for private repositories](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches); do not upgrade or make the repository public for this project. On GitHub Free, the owner must manually hold merges until CI succeeds. The deployment workflow independently refuses deployments without successful CI for the exact commit. Require explicit owner approval for destructive migrations or irreversible operations. Use `feat/*` and `fix/*` branches. Do not create `develop`.

## Release order

1. Merge reviewed code to `main` only after CI passes. The workflow listens for a successful CI run on `main`. A manual run is accepted only from `main` and requires the repository owner as actor plus successful CI for that exact SHA.
2. For the initial release, leave `PRODUCTION_RELEASES_ENABLED` unset/false and manually run `Deploy Production` with `operation=deploy`. Inspect the workflow SHA, migration diff, project references, backup recency and rollback notes before triggering. After successful smoke tests, set the variable to `true` to enable routine automated releases.
3. The workflow verifies the Supabase URL and Vercel project ID/name/alias. It connects to the configured shared session pooler over IPv4 with SSL and includes the checked project reference in the database username. It runs `supabase db push --remote=<session-pooler-url> --dry-run`, then applies migrations for the same project before building or deploying application code. Vault updates are skipped. Migrations must remain backward compatible with the currently deployed app. A failed migration stops the workflow before deployment.
4. The workflow builds with the linked production Vercel settings and deploys one prebuilt artifact through the Vercel CLI. Vercel Git deployments stay disabled to avoid duplicate deployments.
5. The workflow tests the deployment URL and `https://blockf.vercel.app`. It writes its commit and result into the GitHub Actions summary.

Destructive SQL, data rewrites, drops, or irreversible changes require explicit owner approval and a verified recoverable backup. Do not run `db reset`, seed data, or destructive SQL against the production reference.

## Rollback

For an application regression, run `Deploy Production` manually from `main` with `operation=rollback`. The workflow requires the repository owner as actor and a successful CI run for that exact `main` SHA, uses the same serialized release path, rolls Vercel back to the previous production deployment, and runs smoke tests. [Vercel Hobby permits rollback only to the immediately previous production deployment](https://vercel.com/docs/cli/rollback). The workflow does not run reverse migrations; schema changes must remain compatible with the previous app. Destructive migration changes need explicit owner approval during review before merge. If a schema change is incompatible, stop writes and follow the owner's approved recovery plan using an isolated local restore to inspect data before any production recovery operation. Never reset production. Record the failed SHA, deployment URL, migration version, observed impact and recovery outcome in the release summary.

## Free-tier limits

Vercel Hobby and Supabase Free are subject to provider quotas, sleeping/pausing policies, build and function limits, storage/database caps, outbound bandwidth and retention rules. Usage beyond included limits may interrupt service. GitHub Free private repositories have limited Actions minutes and do not offer protected environments or branch protection; the owner-controlled manual bootstrap and successful-CI deployment checks avoid requiring a paid environment feature, while the owner must hold merges until CI passes. The project intentionally uses no paid service and does not automatically upgrade a plan. Review current plan dashboards and provider terms before launch and periodically after launch. GitHub artifact retention is configured for 30 days; download encrypted backups to owner-controlled storage if longer retention is needed.

Production credentials were not available to this implementation session. The workflow and exact setup are prepared, and no production account, database, deployment or hostname was changed.
