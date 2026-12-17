# Production roster replacement

The source roster is `docs/ds doi bong.xlsx`; the corresponding player portraits and club crest are in `docs/HINH ANH BLOCK F.zip`. Keep these owner-supplied files local. Do not add the archive or production data to Git.

Before replacement, the production project contained 30 demo players, 52 demo matches, and one additional demo draft (`f92ecdef-ec86-476a-8565-46fe77b7f535`). The draft was identified by its 2026-12-16 date, `Gia Phú Stadium` venue, 5–3 score and 13 participants, all from the demo roster. The import verifies those details and deletes that single draft through the existing version-checked admin RPC. It then uploads all 25 real portraits and makes one administrator-only database RPC call that deletes the 52 demo matches and 30 demo players and inserts the 25 real roster entries in one transaction. The admin Auth user is never modified. Unexpected IDs or changed draft details stop the import.

## Verify and apply

Use Node.js 24 on macOS with `unzip` and `sips` available. The import compresses each portrait to a JPEG below the Supabase Storage 2 MiB limit. Confirm that the migration adding `replace_demo_dataset_with_roster(jsonb)` has deployed to the exact production project before applying.

Set these values in an untracked local environment file, such as `.env.demo-production`:

- `BLOCKF_DEMO_SUPABASE_URL`
- `BLOCKF_DEMO_PUBLISHABLE_KEY`
- `BLOCKF_DEMO_ADMIN_EMAIL`
- `BLOCKF_DEMO_ADMIN_PASSWORD`
- `BLOCKF_DEMO_CONFIRM_PROJECT=hkyxytxnpvnzsjrbcqqj`

Run a read-only roster and image-map check first:

```sh
node scripts/replace-production-roster.mjs
```

Then apply explicitly:

```sh
node --env-file=.env.demo-production scripts/replace-production-roster.mjs --apply
```

The production replacement completed on 2026-12-17. Verification found 25 real players, 25 attached portraits, zero matches, and confirmed the signed-in account still has admin membership. Old demo avatar objects were removed after their database references were cleared. A follow-up guarded cleanup is prepared to remove empty 2025/2026 demo seasons and the extra draft's private creation receipt after confirming the production database contains exactly those 25 new player IDs and no matches. Run its dry check, then apply after the cleanup migration deploys:

```sh
node scripts/cleanup-production-demo-metadata.mjs
node --env-file=.env.demo-production scripts/cleanup-production-demo-metadata.mjs --apply
```

The admin Auth account is retained. The replacement script rejects reruns because the expected demo data no longer exists.

The migration and script must be reviewed and pass CI before production use. The import is not run by CI and never uses the service-role key. If an upload fails before the database RPC, the database remains unchanged; any already-uploaded new images are harmless unreferenced objects and can be removed after checking the Storage bucket.
