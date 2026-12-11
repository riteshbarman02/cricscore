# Turf Cricket Scorer: Project Plan

A private, CricHeroes-style scoring website for our weekly turf matches.
**Stack:** Next.js (App Router, `src/` directory, TypeScript), deployed on Vercel.
**Users:** one group of 20–30 regular players. Teams are reshuffled every week.

---

## 1. Goals

1. Keep one shared **player pool** of 20–30 people, with roles and ratings.
2. **Reshuffle teams every week** into two balanced sides, with history so teams don't repeat.
3. **Create a match** in under a minute: pick who showed up, shuffle, set overs, toss, start.
4. Share a **QR code**. Anyone who scans it sees the live score. The scorer scans a separate QR (plus a PIN) to get the scoring panel.
5. Give the scorer a **ball-by-ball panel** with buttons for dot, 1, 2, 3, 4, 6, extras, wickets, undo, and edit.
6. Push every ball to all viewers **in real time**, with **animations** for FOUR, SIX, WICKET and milestones.
7. Build **player stats and leaderboards** across weeks and seasons automatically from the ball data.

---

## 2. CricHeroes analysis: what we copy, simplify or skip

CricHeroes is built for grassroots cricket at large scale (tens of millions of users, tournaments, streaming, ground booking, a "looking for players" marketplace). We need only its scoring core, tuned for a single group.

| CricHeroes feature | What it does there | Our version |
|---|---|---|
| Team & player profiles | Players create accounts and teams | **Simplify:** admin manages one player pool. Players don't need accounts. |
| Start a match (teams → squad → overs/ball type/ground → toss) | Multi-step match setup | **Copy:** attendance → auto-shuffle → settings → virtual coin toss → openers and bowler |
| Virtual toss coin | In-app coin flip | **Copy**, with an animated coin |
| Ball-by-ball scoring screen | Runs, extras (WD, NB, B, LB), wickets | **Copy** in full (section 7) |
| Undo | Removes the last ball | **Copy**, with multi-step undo |
| Live match edit | Fix any past ball without undoing everything after it | **Copy** (phase 2): edit a ball and the score recomputes |
| Edit scorecard after match ends | Scorer corrects the final card | **Copy** (admin only) |
| Runs saved / runs missed (fielding) | Fielding impact | **Skip** at first. Maybe later. |
| Live scorecard, commentary, summary | Public live page | **Copy:** live page, auto commentary, full scorecard |
| Wagon wheel, Manhattan, worm, run rate graphs | Match analytics | **Copy** Manhattan, worm and run rate. Wagon wheel is **optional** (an extra tap for the scorer). |
| Auto Player of the Match, best batter, best bowler, MVP | Points-based awards | **Copy** with our own simple points formula (section 11) |
| Leaderboards, points table, boundary tracker | Tournament pages | **Adapt:** season leaderboards (Orange and Purple cap, most sixes, MVP). There's no points table because teams change weekly. |
| Player stats / insights | Career stats, form | **Copy:** career, season and last-5 form per player |
| Score overlay / ticker | For streams | **Skip** (maybe a "TV mode" fullscreen view later) |
| Live streaming, AI highlights | Video | **Skip** |
| Book My Ground, Looking, Community, Store | Marketplace / social | **Skip** |
| Smartwatch app | Batter insights on the watch | **Skip** |

---

## 3. Roles and access

There are no individual logins. Access is kept simple and fits a private group.

| Role | How they get in | Can do |
|---|---|---|
| **Admin** (you) | Admin password via a server-side env var. Session in an httpOnly cookie. | Everything: players, shuffles, matches, edits, delete, settings |
| **Scorer** | Scans the scorer QR, or opens the match and enters a **4-digit match PIN** | Score that match only: balls, undo, edit, change bowler, end innings |
| **Viewer** (players and friends) | Scans the public QR or opens the link. No login. | Watch live, see scorecard, commentary, stats, leaderboards |

Rules:
- Only **one active scorer device** per match at a time (a "scorer lock"). A second device can **take over** with the PIN, and the first device becomes read-only. This prevents duplicate balls.
- All writes go through **server actions / route handlers** that check the admin cookie or the match scorer token. The database is never written from the browser directly.

---

## 4. Tech stack

| Concern | Choice | Why |
|---|---|---|
| Framework | **Next.js App Router**, `src/` dir, TypeScript | As requested. Server Components for pages, Server Actions for mutations. |
| UI | **Tailwind CSS + shadcn/ui**, light theme, green/neutral palette (no purple) | Fast, consistent components |
| Animations | **Motion** (Framer Motion) + **canvas-confetti** + optional **Lottie** files | FOUR, SIX and WICKET effects |
| Database | **Supabase Postgres** (Mumbai region `ap-south-1`) | Free tier is plenty for 30 players |
| Real-time | **Supabase Realtime** (Postgres changes / broadcast channel per match) | Vercel serverless functions can't hold WebSockets, so a managed realtime service is needed |
| ORM / queries | **Drizzle ORM** (or the Supabase JS client) | Typed queries, migrations |
| Validation | **Zod** | Validate every scoring action on the server |
| QR codes | **qrcode** / `qrcode.react` | Generate QR for public and scorer links |
| Charts | **Recharts** | Manhattan, worm, run rate |
| Client state | React state + **TanStack Query** (optional) | Cache scorecards, refetch on reconnect |
| Tests | **Vitest** for the scoring engine, **Playwright** for one end-to-end flow | The rules engine must be correct |
| PWA | Web app manifest + "Add to Home Screen" | Feels like an app on phones at the turf |
| Hosting | **Vercel** (app) + **Supabase** (DB and realtime) | Both have free tiers |

Alternative if you'd rather not use Supabase: **Neon Postgres + Pusher/Ably** for realtime. Everything else stays the same.

---

## 5. Data model (Postgres tables)

**players**
`id, name, nickname, phone (optional), photo_url, batting_style (RHB/LHB), bowling_style (pace/spin/none), role (batter/bowler/all-rounder/keeper), skill_rating (1–10), is_active, created_at`

**seasons**
`id, name (e.g. "2027 Season 1"), start_date, end_date, is_current`

**match_days** (one per week)
`id, season_id, date, venue, notes`

**attendance**
`match_day_id, player_id, status (in / out / maybe)`

**teams** (generated fresh each week)
`id, match_day_id, name, color, captain_id, rating_total`

**team_players**
`team_id, player_id`

**matches**
`id, match_day_id, team_a_id, team_b_id, overs, players_per_side, ball_type, rules (JSON: wide_runs, no_ball_runs, free_hit, last_man_stands, max_overs_per_bowler, etc.), toss_winner_id, toss_decision (bat/bowl), status (scheduled / live / innings_break / completed / abandoned), public_code (short slug for QR), scorer_pin_hash, scorer_session_id, result_text, winner_team_id, potm_player_id, created_at`

**innings**
`id, match_id, number (1/2, plus super over 3/4), batting_team_id, bowling_team_id, target, is_closed`

**balls** (the source of truth: one row per delivery or event)
`id, innings_id, seq (strictly increasing), over_no, ball_in_over, striker_id, non_striker_id, bowler_id, runs_bat, extra_type (none/wide/no_ball/bye/leg_bye/penalty), extra_runs, is_legal, is_wicket, wicket_type, dismissed_player_id, fielder_id, shot_zone (optional, wagon wheel), is_boundary, created_at, edited_at`

**match_events** (non-ball events)
`id, innings_id, seq, type (new_bowler / new_batter / swap_strike / retired / innings_end / bowler_change_mid_over), payload JSON`

**player_match_stats** (computed when the match ends, for fast leaderboards)
`player_id, match_id, runs, balls, fours, sixes, out, wickets, overs_bowled, runs_conceded, maidens, catches, run_outs, stumpings, mvp_points`

Indexes: `balls(innings_id, seq)`, `matches(public_code)`, `player_match_stats(player_id)`.

---

## 6. Weekly team shuffle

### 6.1 Flow
1. Admin opens **This Week** and ticks who is playing (attendance). A shareable "Are you in?" link lets players mark themselves in or out, which is optional.
2. Click **Shuffle**. The app makes two (or more) balanced teams.
3. Show both teams side by side with total rating, keepers and bowlers counted.
4. Options: **Reshuffle**, **drag a player across**, **lock a player** to a team, **pick captains** (random, or the highest-rated per side).
5. **Confirm** saves the teams for the week. They can still be edited until the match starts.

### 6.2 Balancing algorithm
- Sort available players by `skill_rating`. Do a **snake draft** (A, B, B, A, A, B…) to balance totals.
- Constraints:
  - One **wicket-keeper** per side if there are two or more keepers.
  - Spread **bowlers** evenly (at least N bowlers per side).
  - **Avoid repeats:** penalise pairs of players who were teammates in the last 2–3 weeks.
- Then run a **random improvement loop**: try swapping random pairs a few hundred times. Keep a swap if it lowers the score, where
  `score = |ratingA − ratingB| × w1 + role_imbalance × w2 + repeat_teammates × w3`.
- Add a little randomness so pressing Reshuffle gives a different but still fair split.
- Odd number of players: one side gets the extra player, or allow a "common player" who bats for both sides (configurable turf rule).

### 6.3 Ratings
- Admin sets an initial rating (1–10).
- Optional auto-adjust: after each match, nudge ratings using MVP points (e.g. ±0.2 max per week) so balancing improves over time.

---

## 7. Match creation and scoring

### 7.1 Create a match (wizard)
1. **Teams**: pre-filled from this week's shuffle. Edit names and colors.
2. **Settings**: overs (e.g. 6 / 8 / 10), players per side, ball type (tennis / leather / tape), and turf rules:
   - wide = +1 run (re-bowl yes/no)
   - no-ball = +1 run, with free hit on or off
   - max overs per bowler
   - last man stands on or off
   - retire at X runs (optional)
   - any house rules, e.g. one-tip-one-hand or wall rules. These are text-only notes.
3. **Toss**: animated virtual coin flip, or record a manual toss. The winner chooses bat or bowl.
4. **Generate QR codes**
   - **Public QR** → `/m/{public_code}` (live view for everyone)
   - **Scorer QR** → `/m/{public_code}/score`, which asks for the 4-digit PIN
   - A "Share on WhatsApp" button with the link
5. **Start innings**: choose striker, non-striker and opening bowler.

### 7.2 Scorer panel (mobile-first, big thumb buttons)

**Top bar:** score `54/3 (5.2)`, CRR, target/RRR in the 2nd innings, striker* and non-striker with runs (balls), bowler figures, and this over's balls as chips.

**Run buttons (one tap = one ball):**
`0 (dot)` · `1` · `2` · `3` · `4` · `6` · `5` / `7` via "More"

**Extras row:**
- `WD` (wide), then pick extra runs ran (0–4)
- `NB` (no-ball), then pick runs off the bat or byes (0–6). The next ball is a free hit if enabled.
- `BYE`, then runs (1–4)
- `LB` (leg bye), then runs (1–4)
- `Penalty` (5 runs, rarely used, inside "More")

**Wicket button**, which opens a sheet:
- Type: Bowled · Caught · LBW · Run out · Stumped · Hit wicket · Caught & bowled · Retired hurt · Retired out · Obstructing the field · Timed out
- **Caught / Stumped / Run out** → pick the fielder
- **Run out** → which batter (striker or non-striker), runs completed before the run out, and whether it was on a wide or no-ball
- On a no-ball only run out (and obstructing) is allowed, and on a wide run out and stumped are allowed. The engine enforces this.
- Then pick the **next batter** from the batting team's remaining players.

**Controls:**
- **Undo** (unlimited, in reverse order)
- **Swap strike** (manual override)
- **Change bowler** (mid-over injury)
- **Retire batter**
- **Edit a past ball**: tap any ball chip to change runs, extras or wicket. The scorecard recomputes from that point (phase 2).
- **End innings** / **End match** / **Abandon**
- After 6 legal balls, an automatic **"Select next bowler"** sheet opens. The previous over's bowler is hidden, and bowlers at the max over limit are greyed out.

**UX details:**
- Haptic `navigator.vibrate` on every tap. A short toast confirms, e.g. "FOUR to Rohit".
- **Optimistic update:** the scorer sees the result instantly and the server confirms. If the server rejects the ball, it rolls back with an error.
- Screen wake lock (`navigator.wakeLock`) so the phone doesn't sleep mid-over.
- **Offline queue:** if the turf network drops, balls queue in IndexedDB with their `seq` and sync on reconnect.

### 7.3 Scoring engine (pure TypeScript, fully unit-tested)
The heart of the app. Use **event sourcing**: the `balls` and `match_events` rows are the only truth. Everything else is derived by a pure function:

```
computeState(match, innings, balls[], events[]) => {
  total, wickets, legalBalls, overs, crr, rrr, target,
  striker, nonStriker, currentBowler, thisOver[],
  batting[]  (runs, balls, 4s, 6s, SR, howOut),
  bowling[]  (O, M, R, W, Econ, wides, no-balls),
  fallOfWickets[], partnerships[], extras breakdown,
  isInningsOver, result
}
```

Rules it must handle:
- Legal ball = not a wide and not a no-ball. Only legal balls count toward the 6-ball over.
- Strike rotation: odd runs swap strike (including odd byes, leg byes, and runs taken on wides/no-balls). Strike swaps at the end of an over.
- Wide runs and no-ball penalty go to extras and to the bowler's runs. Byes and leg byes go to extras only, not the bowler.
- Bowler gets credit only for wickets that are not run out, retired, obstructing or timed out.
- Maiden = an over where the bowler conceded 0 runs (byes and leg byes don't count against the bowler).
- Innings ends when overs are done, all out (or last man out with last man stands), or the target is reached.
- Result text: "Team A won by 12 runs" / "Team B won by 4 wickets (9 balls left)" / "Match tied". Offer an optional **super over**, which is just innings 3 and 4 with 1 over.
- Undo = delete the highest `seq` row for that innings, then recompute.

Server-side validation re-runs the engine before inserting a ball, so impossible balls are rejected (e.g. an 11th over in a 10-over game, or a bowler bowling consecutive overs).

---

## 8. Real-time updates for viewers

1. Scorer taps a button. The **Server Action** validates the PIN token and scorer lock, inserts the ball with the next `seq`, and returns the new state.
2. Supabase Realtime broadcasts the insert on channel `match:{id}`.
3. Every viewer page is subscribed. It receives the new ball, appends it, re-runs `computeState` locally, and triggers the matching **animation**.
4. **Undo/edit** sends a `resync` broadcast, and viewers refetch the full ball list.
5. **Fallbacks:** if the socket drops, poll every 5s. On tab focus, refetch. Every message carries a `seq`, so viewers detect gaps and refetch.
6. Show a small **"LIVE ●"** indicator, which turns grey when disconnected, plus "Last updated Xs ago".

---

## 9. Viewer live page (`/m/{code}`)

- **Score hero:** both team names and colors, `87/4 (7.3)`, CRR, target and RRR, "Need 23 from 15 balls".
- **Current batters:** runs (balls), 4s, 6s, SR. Striker marked with *.
- **Current bowler:** O-M-R-W, Econ.
- **This over:** ball chips colored by type (dot grey, 4 blue, 6 green, W red, WD/NB amber).
- **Recent overs** strip.
- **Partnership** and **last wicket**.
- **Tabs:** Live · Scorecard · Commentary · Overs · Graphs · Teams
- **Auto commentary**, generated from each ball, e.g. "5.3 Aman to Rohit, FOUR, cracking shot through the off side!" Rotate random templates per event type so it doesn't feel repetitive.
- **Win probability** (optional, simple required-run-rate heuristic).
- **Share** button and a fullscreen **TV mode** for a laptop or projector at the turf.

---

## 10. Animations (for viewers, and a lighter version for the scorer)

All animations go through an **animation queue**, so fast consecutive balls play in order and never overlap. Each lasts about 1.5–2.5s, can be dismissed by tapping, and is skipped if the tab is hidden. Respect `prefers-reduced-motion` with a simple flash and badge instead. A **sound toggle** (default off) plays short sound effects.

| Event | Animation idea |
|---|---|
| **FOUR** | Ball rolls fast along the bottom to a boundary rope, then a big "FOUR" slams in with a horizontal blue streak. The score number ticks up. |
| **SIX** | Ball arcs up and off-screen (bezier path), then "SIX!" zooms in with a green glow, confetti burst, and a light screen shake. |
| **WICKET** | Stumps shatter (three stump SVGs with bails flying), red vignette flash, "OUT!" plus the dismissal text ("c Aman b Raj"). Batter card slides out. |
| **Dot ball** | Subtle pulse on the ball chip |
| **1 / 2 / 3** | Number pops on the ball chip and runs tick up |
| **Wide / No-ball** | Amber "WIDE" or "NO BALL" badge slides in. A **FREE HIT** banner pulses for the next ball. |
| **Batter 50 / 100** | Gold badge with the player name and bat-raise icon, confetti |
| **Bowler 3-fer / 5-fer / hat-trick** | Purple-free, red/orange fire badge. "HAT-TRICK BALL" teaser when on a hat-trick. |
| **Maiden over** | "MAIDEN" stamp on the over summary |
| **End of over** | Over summary card slides up (runs in the over, ball chips) |
| **Innings break** | Fullscreen card with the target and "Need X in Y overs" |
| **Match result** | Winner's team color takeover, trophy, confetti, and the Player of the Match card |

Implementation: Motion `AnimatePresence` + `motion.div` with keyframes for overlays, SVG paths for the ball trajectory, `canvas-confetti` for bursts, and optional Lottie JSON for stumps or a trophy.

---

## 11. After the match

- **Match summary card:** result, top 2 batters and top 2 bowlers per side. Shareable as an image via `next/og` (`ImageResponse`) for WhatsApp.
- **Full scorecard** (both innings), fall of wickets, extras breakdown, partnerships.
- **Graphs:** Manhattan (runs per over, bars with wicket markers), worm (cumulative runs, both innings), run rate per over. Wagon wheel if shot zones were tapped.
- **Auto awards** (admin can override):
  - **MVP points** (simple formula, tune later):
    `batting = runs + 1×fours + 2×sixes + SR bonus (if ≥10 balls)`
    `bowling = 20×wickets + 10×maidens + economy bonus`
    `fielding = 8×catches + 10×run-outs + 8×stumpings`
  - **Player of the Match** = highest MVP points on the winning side, or overall.
  - **Best batter / best bowler** of the match.
- Write the **player_match_stats** rows when the match ends (they're also rebuilt if the scorecard is edited later).

---

## 12. Player profiles, stats and leaderboards

**Player page:** photo, role, rating, matches, plus:
- **Batting:** innings, runs, highest, average, SR, 50s, 30s, 4s, 6s, ducks, not-outs
- **Bowling:** overs, wickets, best figures, economy, average, SR, maidens, 3-fers
- **Fielding:** catches, run-outs, stumpings
- **Form:** last 5 scores and figures as chips
- **Head-to-head** (later): runs vs a specific bowler
- Filters: **this season / all time / last 5 weeks**

**Leaderboards page** (per season and all time):
- Orange cap (most runs), Purple cap (most wickets) as labels only, keep the colors orange and red
- Most sixes, most fours, highest score, best bowling figures
- Best strike rate (minimum balls), best economy (minimum overs)
- MVP table, most POTM awards
- **Win % when playing**, a fun stat since teams change each week

**Weekly history page:** list of match days, both teams, result, POTM.

---

## 13. Screens (pages to build)

- **Home:** live match banner (if any), last result, top of the leaderboards, "This Week" teams
- **Players:** list, add/edit, ratings, active or inactive (admin)
- **This Week:** attendance, shuffle, teams, create match (admin)
- **Match setup wizard:** teams, settings, toss, QR (admin)
- **QR / share screen:** big public QR, scorer QR, PIN display (admin)
- **Scorer panel:** PIN-gated
- **Live match / scorecard:** public
- **Match summary:** public, shareable OG image
- **Matches history:** public
- **Player profile:** public
- **Leaderboards:** public
- **Admin settings:** default rules, seasons, admin password change, data export (CSV)
- **Admin login**

---

## 14. Security and data safety

- Admin password and Supabase **service role key** stay in **server-only env vars** and are never sent to the browser.
- Enable Supabase **Row Level Security**: anonymous users get **read-only** access to public tables (needed for realtime). All writes go through the server with the service key.
- Store the scorer PIN **hashed**. Rate-limit PIN attempts (e.g. 5 per minute per IP).
- Validate every mutation with Zod and the scoring engine.
- **Daily backup:** Supabase backups, or a "Download all data as JSON/CSV" admin button.

---

## 15. Deployment (Vercel)

1. Create a Supabase project in the **Mumbai** region. Run migrations (Drizzle). Enable Realtime on the `balls` and `match_events` tables, or use broadcast channels.
2. Push the repo to GitHub and import it into Vercel. Set env vars:
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_PASSWORD_HASH`, `SESSION_SECRET`, `NEXT_PUBLIC_SITE_URL` (used in QR links).
3. Set the Vercel function region to **bom1 (Mumbai)** to sit next to the DB.
4. Optional custom domain. The QR codes use `NEXT_PUBLIC_SITE_URL`, so set it before printing anything.
5. Free tiers easily cover 30 players and one or two matches a week.

**Local development:** `next dev` + a Supabase project (or Supabase CLI local stack). Test the scorer panel on your phone over the LAN IP.

---

## 16. Build roadmap

**Phase 0: Setup (½ day)**
Next.js + TS + Tailwind + shadcn, Supabase, Drizzle schema and migrations, admin login.

**Phase 1: Players and weekly shuffle (1–2 days)**
Player CRUD, ratings, attendance, shuffle algorithm with constraints, manual tweaks, save teams.

**Phase 2: Scoring engine (2–3 days) — most important**
Pure `computeState` with Vitest tests for every rule: extras, strike rotation, over end, all wicket types, innings end, chase result, undo.

**Phase 3: Match wizard and scorer panel (2–3 days)**
Setup wizard, toss, QR generation, PIN gate, scorer lock, run/extra/wicket buttons, next-bowler and next-batter sheets, undo, optimistic UI, wake lock.

**Phase 4: Live viewer and realtime (1–2 days)**
Realtime subscription, live page, scorecard tabs, auto commentary, reconnect and polling fallback.

**Phase 5: Animations (1–2 days)**
Animation queue, FOUR, SIX, WICKET, extras/free hit, milestones, over summary, innings break, result, reduced-motion and sound toggle.

**Phase 6: Post-match and stats (2 days)**
Summary, MVP/POTM, player_match_stats, player profiles, leaderboards, history, Manhattan/worm/run-rate graphs, OG share image.

**Phase 7: Polish (ongoing)**
PWA manifest, offline ball queue, live edit of past balls, wagon wheel, rating auto-adjust, TV mode, super over, CSV export.

**MVP for the first real Sunday = phases 0–4** plus the FOUR, SIX and WICKET animations.

---

## 17. Test checklist before the first real match

- [ ] Score a full 2-over test match with every extra and every wicket type
- [ ] Undo across an over boundary and across a wicket
- [ ] Two phones scoring: the second gets locked out or takes over correctly
- [ ] Viewer on mobile data sees each ball within about 1–2s with the right animation
- [ ] Kill the scorer's network for 3 balls, reconnect, and check nothing is lost or duplicated
- [ ] Chase ends the moment the target is passed, with correct result text
- [ ] Stats and leaderboards update after the match ends
- [ ] QR codes open the right URLs on the production domain 