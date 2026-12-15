# Weekly backup and local restore

`.github/workflows/backup.yml` runs weekly on Sunday at 18:17 UTC and can be run manually. It connects only to the configured production project after verifying that the URL matches the project reference and uses HTTPS. It captures a custom-format PostgreSQL dump and every object from the `avatars` Storage bucket, records sizes and SHA-256 checksums, encrypts the archive with age, and uploads only the encrypted file as a 30-day GitHub Actions artifact.

## Credentials and protection

The workflow reads `SUPABASE_DB_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `BACKUP_AGE_RECIPIENT` from GitHub repository secrets. Configure the database URL with SSL required and either the project's direct database hostname or its session-pooler hostname with the project reference in the database username. The workflow validates this target against `SUPABASE_PROJECT_REF` before connecting. Never print these values or place them in workflow summaries. The service-role key can read private storage and is used only by this scheduled/manual backup workflow. The age recipient is public encryption material. Keep its matching private identity offline in owner-controlled recovery storage, separate from repository and GitHub artifacts. Store downloaded encrypted artifacts in access-controlled owner backup storage when longer retention is required.

Generate the encryption identity on an owner-controlled machine with `age-keygen -o blockf-backup-identity.txt`. Add only its printed `age1...` recipient to `BACKUP_AGE_RECIPIENT`; store the identity file offline in protected recovery storage. Never upload the identity alongside backup artifacts.

The database dump includes PostgreSQL data and schema, while actual avatar bytes are separately copied from Storage. No production data enters Git. A failed list, download, dump or encryption step fails the scheduled run, so monitor failed backup runs and ensure a recent encrypted artifact exists before approving schema changes.

## Local restoration drill

Download an encrypted artifact from the GitHub Actions run onto a trusted machine that has Docker, Supabase CLI, `age`, and the matching private identity. Keep extraction in a private temporary directory.

```sh
age --decrypt --identity /secure/path/backup-identity.txt \
  --output /private/tmp/blockf-backup.tar.gz blockf-backup-<run-id>.tar.gz.age
mkdir -m 700 /private/tmp/blockf-restore
tar -xzf /private/tmp/blockf-backup.tar.gz -C /private/tmp/blockf-restore
```

Verify every listed hash in `manifest.json` before import. Start a disposable local Supabase stack using a separate port configuration or a dedicated clean development workspace. Do not point the restore command at any hosted connection string.

```sh
pnpm exec supabase start
pg_restore --clean --if-exists --no-owner --no-acl \
  --dbname 'postgresql://postgres:postgres@127.0.0.1:<LOCAL_DB_PORT>/postgres' \
  /private/tmp/blockf-restore/backup/database.dump
```

The project's local seed contains synthetic records and is not part of the production backup. For an isolated restore target, initialize the local Supabase system schemas first, create a disposable database in the local Supabase PostgreSQL instance, and restore with the local `supabase_admin` role (`pg_restore --no-owner --no-acl`). This role is needed for Supabase-managed schemas. Inspect migration history, player/match totals, admin membership, match notes and RLS using local-only credentials. Copy avatar objects to the local `avatars` bucket with the local publishable/service credential, then compare object counts and checksums and load representative profiles. Record the restoration date, artifact run ID, elapsed time, checksums, and any omissions in a local drill report. Remove decrypted temporary files after verification.

Local database restore drill: 2026-12-15. Restored a custom-format synthetic local dump into a new `blockf_restore_drill` database with `supabase_admin`. Source and restored databases both contained 14 players, 12 matches, 24 match teams and 3 recorded migrations. No production data or credentials were used. Storage-object restore still requires a storage fixture and has not been exercised end to end.

The production backup workflow is configured. A production backup and restore cannot be verified until the owner provisions the production project and repository secrets.
