# Architecture

Production uses Next.js on Vercel Hobby at https://blockf.vercel.app and one Supabase Free project for PostgreSQL, Auth and Storage. Choose Singapore (`sin1`) where supported. The total initial infrastructure budget is $0/month. Exactly two environments are supported. Local development uses Next.js on localhost:3000 and Supabase CLI/Docker with deterministic fixtures. Production uses one Vercel project and one Supabase Cloud project with real data. No staging project or deployment exists. Vercel Git deployments are disabled so GitHub Actions is the sole deployment mechanism. Public Server Components use a stateless publishable-key client; admin Server Actions use Supabase SSR cookies and verify the authenticated user's database membership.

Git uses `main`, `feat/*` and `fix/*`. CI runs for pull requests to `main`; require its success before merge wherever the GitHub plan supports branch protection. Preview deployments and production data access from CI are disabled. The production deploy workflow verifies the Supabase project reference and Vercel project identity, applies backward-compatible SQL migrations before deploying application code, and runs production smoke checks. The owner manually triggers the initial release with `PRODUCTION_RELEASES_ENABLED` unset/false, then sets it to `true` to enable routine deployments after successful `main` CI. Destructive migrations always require explicit owner approval.

GitHub Actions runs a weekly encrypted database and avatar-object backup. Retention is 30 days in GitHub Actions artifacts. Recovery instructions verify dumps against a disposable local Supabase database. No production data is committed.

Keep dependency lockfiles committed and use Node.js 24. Free-tier limits and operator setup are documented in `docs/deployment/PRODUCTION.md`.

## Data model
- players: UUID, unique slug, name, nullable jersey_number/position/avatar_path, is_active, is_guest, is_deleted, timestamps.
- seasons: UUID, unique year, name, starts_on, ends_on; check start <= end.
- matches: UUID, season_id FK, played_on date, status draft/published, venue, notes (admin-only unless explicitly public), version integer for optimistic concurrency, timestamps.
- match_teams: UUID, match_id FK, color red/blue, score, own_goals_received, captain_id FK players nullable until published; unique(match_id,color), unique(id,match_id).
- match_players: UUID, match_id, match_team_id, player_id FK, goals, assists, yellow_cards, red_cards, nullable minutes_played and goals_conceded; composite FK (match_team_id,match_id) to match_teams; unique(match_id,player_id). Nonnegative checks.
- admin_users: user_id PK referencing auth.users. No public access.
- indexes on match season/date/status, match_players player_id and team FK. Cascade match deletion to teams/participation, restrict player deletion.

## Security and atomicity
Enable RLS on all exposed tables. Anonymous SELECT of public fields only; child rows visible only when parent match published. Separate private notes or restrict column grants; RLS alone is not column protection. No anon writes. Verify admin membership on every mutation. Use private admin helper with fixed search_path and minimal privileges; carefully review SECURITY DEFINER functions, revoke default PUBLIC execute and explicitly grant only needed roles. Public read views security_invoker and safe projections. Storage avatars publicly readable only if intended; admin-only upload/delete, MIME/size validation. Never use service role key in browser or normal user mutations.

`save_match(payload, expected_version)` RPC atomically validates season/date, teams, duplicate players, CAP membership, score and stat constraints; uses row lock/version check for edits; replaces child rows transactionally; reject invalid publishing. Prevent direct API writes from bypassing cross-table rules (restrict writes to guarded RPC and/or enforce DB constraints/triggers). `delete_match` guarded RPC. `set_player_deleted` toggles the deletion flag with a version check and retains the avatar and original activity status. `save_match` locks player rows while validating that soft-deleted players are only retained in lineups that already contain them. Test rollback and stale writes. Revalidate public reads after mutation; initially prefer uncached reads for correctness.

## Statistics
Shared SQL projection of published appearances with own/other score, outcome and is_captain. RPCs for dashboard, player overview/individual, match history, CAP, trend and both leaderboards; filter by date range; return typed results. `stats_goalkeepers` uses the same published appearances and reads recorded minutes and goals conceded from participation. Match writes preserve optional fields omitted by older clients. Do not store aggregate counters. Views/functions must honor RLS and not expose drafts/private fields. Excel export via authenticated route handler (Node runtime), safe filenames and cell values; sheets players, CAP, matches, participation. No persistent client-side demo data.

## Structure
`src/app/(public)`, `src/app/admin`, `src/features/{dashboard,players,matches,statistics,captains,leaderboards,auth,reports}`, `src/components/{ui,layout,shared}`, `src/lib/supabase`, `src/types/database.types.ts`, `supabase/{migrations,tests,seed.sql}`, `tests/{unit,e2e}`. Use server-only modules for sensitive code. No unnecessary abstractions.
