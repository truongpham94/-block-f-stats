# Product requirements — Block F Stats

A Vietnamese mobile-first public football club website for about 30 members. Each session has one match, two dynamically assigned teams (red and blue), normally seven players per side. Public visitors do not sign in. Admins maintain data manually. The official logo and HTML reference are in `reference/`.

## Screen inventory

| Screen/state | Route | Requirements |
|---|---|---|
| Club dashboard | / | Club header, season overview, latest result, goals and assists podium top 3 plus ranks 4–5, CAP and goalkeeper highlights, roster grouped by position |
| Players | /players | Search name/number, filter position, clickable player cards |
| Profile overview | /players/[slug]?tab=overview | Hero, season metrics, G+A, recent form, trend, CAP summary, latest match |
| Profile individual | ?tab=personal | Goals, assists, per-match averages, scoring frequency, braces, hat-tricks, discipline, W/D/L |
| Profile matches | ?tab=matches | All appearances, filter outcome/CAP, expand match details and lineups |
| Profile CAP | ?tab=captain | W/D/L, win rate, points, PPG, goals for/against, goal difference, personal contribution, CAP vs non-CAP, history |
| Matches | /matches | Latest first, date filters, score cards |
| Match details | /matches/[id] | Score, both captains, both lineups, individual statistics |
| Player leaderboard | /leaderboards?tab=players | Sort goals, assists, appearances, cards; season/month filter |
| CAP leaderboard | /leaderboards?tab=captains | Appearances as CAP, W/D/L, win rate, and all current official players, including those with zero CAP appearances |
| Admin login | /admin/login | Email/password, no public registration |
| Admin dashboard | /admin | Quick links, totals |
| Manage players | /admin/players | Create/edit, avatar, activate/deactivate, mark guest players, soft-delete and restore players |
| Manage matches | /admin/matches | List, draft/published, edit/delete confirmation |
| New match | /admin/matches/new | Date, team selection, captains, score, stats with optional minutes and goals conceded for each player, validation |
| Edit match | /admin/matches/[id]/edit | Reuse create form, prefilled, atomic update |
| Reports | /admin/reports | Season/month, authenticated XLSX download; CSV optional |

## Rules
- Only published matches contribute to statistics. Count appearances even with zero goals. Players cannot appear twice in one match; captain must be a participant on that team. Nonnegative integer statistics. Final score equals credited goals plus opponent own goals; own goals do not count as personal goals. Assists cannot exceed team credited goals (assuming at most one assist per goal).
- Win rate = wins / appearances; CAP win rate = wins as CAP / CAP appearances; no denominator => display em dash. CAP points = 3W+D; PPG = points/CAP appearances. G+A = goals+assists; contribution = G+A / team goals across appearances. Never infer xG from goals alone.
- Proposed defaults to confirm: calendar-year seasons, flexible team size, inactive players retain history. Soft-deleted players are excluded from current rosters and new lineups. Existing lineups, stats, and avatars are retained. Public profiles remain accessible for players with published appearances, and restoration preserves the previous activity state.
- Displayed player and captain ranks are consecutive positions after ordering by the selected statistic. Equal results are ordered by captain appearances (descending), then Vietnamese name order and player ID. Public highlights, player profiles, and the XLSX captain ranking use the same ordering for the corresponding metric. CAP statistics and highlights include every captain with at least one CAP appearance in the selected period. Official players without a CAP appearance appear at the end of the CAP table, with consecutive positions and an empty win rate.
- Goalkeeper highlights rank official goalkeepers by clean sheets, then goals conceded per match with recorded or inferable data. When a team has one goalkeeper in the lineup, the opponent's score supplies an unrecorded goals-conceded value. A team clean sheet also implies zero goals conceded for its goalkeepers. Missing minutes remain unknown.
- Guest players are tagged as `Khách mời` in Admin, roster, player profiles, lineups and exports. Guest statistics count normally, but guests receive no rank in player or captain leaderboards. The dashboard lists all non-deleted guests together. The directory shows up to five guests with the most appearances in the selected period. Guest players remain excluded from the active club-member count.
- All period filters use match date (Asia/Ho_Chi_Minh calendar date). Profile and leaderboards must agree. Empty/loading/error states in Vietnamese. Match edits invalidate relevant reads. No payments, attendance, fixed clubs, or native app in MVP.

## UI
Use the official Block F logo, Emerald #093D2D, Champagne Gold #D4B568, off-white #F3F4EF, ink #172D24, red #C82C37 and blue #2863D2. Serif display heading plus Vietnamese-compatible sans-serif body. Treat files in `docs/reference/` as historical assets, not active product or styling requirements; avoid copying localStorage/mock auth into production. Fixed mobile bottom navigation with safe area; 44px touch targets; desktop responsive. Use real data, avatar initials as fallback. The dashboard season summary uses outlined metric cards in a distinct tonal panel for matches, goals and assists; do not repeat the active member count shown below the club name. Avoid the decorative letter watermark behind the header because it can be mistaken for another letter. Leaderboard podium colors follow rank (gold, silver, bronze). Place the public admin login link in the footer. Do not display unrelated style or product branding.
