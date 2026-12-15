# Independent security review

The A8 reviewer inspected the SQL migrations, grants and RLS, match and player mutations, public reads, admin authentication and report handler. It independently ran focused ESLint and Vitest. Runtime verification uses the disposable Supabase fixture and the app's production build.

| Severity | Finding | Status |
|---|---|---|
| Medium | The edit page read match version/lineup and private notes in separate database snapshots. An intervening save could leave a newer version paired with an older note. | Remediated by embedding notes in the same match read. |
| Low | Authenticated nonmembers can read version and audit timestamps for rows otherwise visible to them. | Documented. Drafts, notes, and admin membership remain protected. The anonymous client gets the narrower column grants. |
| Low | A direct authorized storage deletion concurrent with a separate authorized avatar link can invalidate that link. | Documented. The supported UI creates immutable paths, saves the reference with version checking, then cleans up only unreferenced prior uploads. |
| Moderate dependency advisory | ExcelJS transitively includes a `glob` version with an advisory affecting absolute filesystem ignore patterns. The report writes an in-memory workbook, and the app never calls filesystem glob methods. | Tracked as an upstream dependency limitation. [Advisory](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) |
| High and moderate dependency advisories | The initial audit flagged ExcelJS's old `unzipper` and `uuid`. | Patched via scoped overrides. Next.js treats the Node-only ExcelJS package as an external to preserve its runtime loading. |

The independent review reported no critical or high-severity application finding. The anonymous client explicitly selects published data, private notes are restricted by RLS, mutation RPCs verify admin membership, and stats views/RPCs use caller permissions. XLSX exports require verified admin access and store cell values as strings or numbers without interpreting user-provided text as formulas.
