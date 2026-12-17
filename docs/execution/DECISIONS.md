# Decisions

- Calendar-year seasons and date-only match dates use the Asia/Ho_Chi_Minh calendar. Period boundaries are inclusive and the most recent available season is the default.
- Red and blue teams have flexible sizes, typically seven. Published teams require one captain from each lineup. A player appears at most once per match. Stats are nonnegative integers. A team's score is credited goals plus own goals received. Own goals do not count as player goals. Credited assists cannot exceed credited goals.
- Only published data feeds public statistics and reports. Historical stats remain for inactive players. Referenced players are kept.
- Captain highlights include every captain with at least one appearance in the selected period. Captain points use 3-1-0. Tied primary metrics share rank. Secondary ordering is deterministic. Rates with zero denominators display an em dash.
- Server Components use uncached Supabase reads. Authenticated mutations use session-scoped clients and database authorization. SQL is canonical for aggregate and ranking rules.
- Demo fixtures are synthetic and restricted to local/test initialization. Production migrations establish clean schema. Day-to-day operations use the publishable key and session cookies.
- Node.js 24 LTS is the CI and deployment baseline. The workspace also supports Node.js 26.
- Owner-selected production is https://blockf.vercel.app, Vercel Hobby and one Supabase Free project in Singapore where supported, with $0/month initial infrastructure cost. Exactly two environments exist, local and production. No staging or Vercel preview deployments are configured.
- Git branches are `main`, `feat/*`, and `fix/*`; CI must pass before `main` merges. Vercel Git auto-deployment is disabled. GitHub Actions is the sole release orchestrator and runs migrations before application deployment. The owner manually triggers the initial production release, then sets `PRODUCTION_RELEASES_ENABLED=true` to enable routine automation. Repository-level secrets support private GitHub Free repositories without paid protected environments.
- Weekly encrypted database and Storage backups use GitHub Actions artifacts with 30-day retention. Backup artifact encryption uses an age recipient key; restoration is performed locally.
