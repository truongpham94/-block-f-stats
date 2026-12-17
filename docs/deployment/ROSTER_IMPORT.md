# Production roster replacement

The source roster is `docs/ds doi bong.xlsx`; the corresponding player portraits and club crest are in `docs/HINH ANH BLOCK F.zip`. Keep these owner-supplied files local. Do not add the archive or production data to Git.

The production project currently contains the known demo set: 30 demo players and 52 demo matches. The replacement is guarded to proceed only when every player and match ID matches that exact set. It uploads all 25 real portraits first, then makes one administrator-only database RPC call that deletes the demo matches and players and inserts the 25 real roster entries in a single transaction. The admin Auth user is never modified. A mismatch aborts before database writes.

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

The script verifies the final state has 25 expected player IDs, 25 attached portraits, zero matches, and the signed-in account still has admin membership. Old demo avatar objects are removed after their database references are cleared. Unreferenced empty seasons are retained as harmless metadata.

The migration and script must be reviewed and pass CI before production use. The import is not run by CI and never uses the service-role key. If an upload fails before the database RPC, the database remains unchanged; any already-uploaded new images are harmless unreferenced objects and can be removed after checking the Storage bucket.
