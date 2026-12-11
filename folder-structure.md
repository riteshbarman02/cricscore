# folder structure

Cricket Champs (a live scoring app for a weekly turf cricket group), built with Next.js 16 (App Router), React 19, TypeScript and Tailwind CSS 4.
It is meant for Vercel. Supabase (database and realtime) is planned but not wired up yet.
Read `docs/PLAN.md` for the product plan.

Read `AGENTS.md` first.

## Top level

```
.
├── docs/                product plan (PLAN.md)
├── supabase/            database migrations (run in the Supabase SQL editor); 0002 is the optional photo bucket
├── src/                 all application code (import alias: @/ = src/)
├── AGENTS.md            rules for coding agents
├── .env.example         environment variables the app will need
├── eslint.config.mjs    lint rules
├── next.config.ts       Next.js settings (cache components on)
├── tsconfig.json        TypeScript settings and the @/ alias
├── vitest.config.mts    unit test settings
└── package.json         scripts: dev, build, start, lint, test
```

Generated, do not edit: `.next/`, `node_modules/`, `next-env.d.ts`.
`.agents/` and `.claude/` hold agent skills.

## src/

```
src/
├── app/                 routes (thin files) and root layout
│   ├── layout.tsx       fonts, site metadata, floating header, footer, tab bar
│   ├── icon.svg, favicon.ico, apple-icon.tsx, manifest.ts, pwa-icon/[size]/, opengraph-image.tsx   the logo as favicon, app icons, install manifest and the site's share card
│   ├── page.tsx         /
│   ├── admin/           /admin/login (with login/logout actions), /admin/settings (Team A / Team B pictures, with its action)
│   ├── leaderboards/    /leaderboards
│   ├── m/[code]/        /m/<code> (live view, with actions.ts for the public refresh, and opengraph-image.tsx for the result card), /m/<code>/score (scorer, with its own actions.ts)
│   ├── matches/         /matches, /matches/new (with the create-match action)
│   ├── players/         /players (with add/edit/archive actions), /players/[id] (stats profile)
│   └── this-week/       /this-week
├── components/
│   ├── page/            one folder per route: stacks that page's sections
│   ├── sections/        page sections (most content lives here)
│   ├── layout/          site-header.tsx (floating glass bar), site-nav.tsx (desktop links), bottom-tabs.tsx (phone tab bar), header-action.tsx, site-footer.tsx, admin-link.tsx
│   └── ui/              button.tsx, field.tsx, info-card.tsx, page-heading.tsx, sheet.tsx (bottom sheet), stat-tile.tsx, range-filter.tsx,
│                        brand-mark.tsx (the stumps-and-ball logo), icons.tsx, avatar.tsx and team-logo.tsx (with the placeholder art),
│                        photo-field.tsx (camera + upload picker), scoreboard-card.tsx, snap-carousel.tsx, performer-card.tsx,
│                        hero-illustration.tsx (the floodlit-ground picture behind the home title)
├── lib/                 site.ts (site name, URL, nav links), shuffle.ts (weekly team shuffle),
│                        session.ts + admin-password.ts + admin-auth.ts (admin login), players.ts, rate-limit.ts,
│                        this-week.ts (loads match day, attendance, teams), team-history.ts,
│                        match.ts (loads matches), match-code.ts (public code, PIN), match-settings.ts (rules validation),
│                        scorer.ts (loads a match's innings, scorer lock, writes), scorer-session.ts (scorer cookie), scorer-view.ts,
│                        live.ts + live-types.ts (public match snapshot), live-view.ts (snapshot to scores, animation diff),
│                        chart-color.ts (team colour to chart colour), chart-scale.ts (axis ticks),
│                        stats.ts (per-match and career stats, MVP points, Player of the Match), stats-load.ts (reads every finished match),
│                        stats-range.ts (all time / this year / last 5 weeks), leaderboards.ts (the ranked tables),
│                        result-card.ts (what the shareable result image says),
│                        storage.ts (photo uploads to the `images` bucket), team-logos.ts (Team A / B pictures), image-resize.ts (browser-side shrinking), home.ts (the home feed)
│   ├── supabase/        server.ts (service-role client, server only), browser.ts (read-only anon client for Realtime)
│   └── scoring/         engine.ts (pure scoring engine), entries.ts (database rows to engine entries), replay.ts, scorecard.ts, commentary.ts, live-events.ts, charts.ts (per-over and per-ball chart data), match-rules.ts, types.ts; tests sit beside the code
├── assets/fonts/        Instrument Serif, Inter and JetBrains Mono (.woff, SIL Open Font License) for the result image
└── styles/              globals.css (Eigen theme variables, grid background, .frame/.kicker/.chip/.badge)
```

There is no `vendors/ui/` yet. Create it when shadcn/ui is added, and set the
`components.json` aliases to `@/components/sections` and `@/vendors/ui`.

## How a page is put together

`src/app/<route>/page.tsx` → `src/components/page/<name>/page.tsx` → sections in
`src/components/sections/`.

| URL | Page component | Sections, in order |
|-----|----------------|--------------------|
| `/` | `page/home` | `home/live-banner` (live matches and the last result) |
| `/players` | `page/players` | `players/player-list` |
| `/this-week` | `page/this-week` | `this-week/team-shuffle` (uses `match-day-form`, `attendance-form`, `team-builder`, `confirmed-teams`) |
| `/matches` | `page/matches` | `matches/match-history` |
| `/matches/new` | `page/new-match` | `new-match/match-wizard` (uses `wizard-client`, `toss-coin`, `match-share`) |
| `/m/[code]` | `page/live-match` | `live-match/live-score` (loads the snapshot, then `live-view` with the `live`, `scorecard`, `commentary`, `graphs` and `teams` tabs and the animation layer; `admin-panel` shows the admin the QR codes, a new-PIN button and delete-match under it) |
| `/m/[code]/score` | `page/scorer` | `scorer/scorer-gate` (PIN screen or the scorer app: `setup-innings`, `scoring-panel`, innings break and result in `scorer-app`) |
| `/leaderboards` | `page/leaderboards` | `leaderboards/leaderboard-tables` (a `leaderboard-card` for each table) |
| `/players/[id]` | `page/player-profile` | `player-profile/player-stats` |
| `/admin/login` | `page/admin-login` | `admin-login/admin-login-form` |
| `/admin/settings` | `page/admin-settings` | `admin-settings/settings-panel` |

## Where to change things

| To change | Edit |
|-----------|------|
| Header links | `lib/site.ts` (`navLinks`) |
| Footer links and text | `components/layout/site-footer.tsx` |
| A page's content | the file in `components/sections/<page>/` |
| Page title template, fonts, site description | `app/layout.tsx` |
| Colors | `styles/globals.css` |

## Conventions and gotchas

- Theme: deep green surfaces with Google Material green as the primary colour (`--primary` is Green 500 `#4CAF50`, buttons use Green 400 `#66BB6A`; both set in `styles/globals.css`), in iOS-style glass. The design started from the "Eigen" theme at kamalspatel.vercel.app. The card style is the `.frame` class (translucent, blurred, bright top edge); `.glass-dark` and `.glass-foot` are the scoreboard card and its footer strip, `.glass-bar` the header and tab bar. The layout follows the Sportzy cricket-scoreboard shot on Dribbble: a colour band, a swipeable row of scoreboard cards with dots, then photo cards. Colours come from CSS variables in `styles/globals.css`, exposed to Tailwind as `bg-card`, `text-muted`, `border-border`, `text-accent` and so on. Page titles use `.display-title` (plain CSS, bold sans); card and section titles use bold sans, and the serif is kept for a few accents. Labels use the mono font. There is no light mode.
- Mobile first: buttons and inputs are at least 44px tall, inputs use 16px text so iOS does not zoom, and below `md` navigation is a glass tab bar at the bottom (`bottom-tabs.tsx`); from `md` up it is the header links.
- Photos: players have `players.photo_url`; Team A and Team B pictures are files `teams/a.jpg` and `teams/b.jpg` in the public `images` storage bucket (no database column). The admin picks a photo with the camera or an upload; the browser shrinks it to a 512px square JPEG first, and the server action checks the admin login before writing. The bucket is created automatically on first upload. Where there is no photo the app draws a placeholder (`AvatarPlaceholder`, `TeamLogoPlaceholder`).
- The home screen's hero is an illustration (`hero-illustration.tsx`), not a flat colour. It is masked to fade out on all four sides, and the title block is deliberately tall so the picture shows before the scoreboard cards start.
- A grid or flex child that scrolls sideways must sit in a `grid-cols-[minmax(0,1fr)]` parent, or its content width stretches the column and the whole page overflows.
- The name was changed from Turf Cricket Scorer to Cricket Champs (`lib/site.ts`).
- Base element styles (`a`, `body`) live in `@layer base`. Unlayered CSS would beat Tailwind utilities and silently change link colours.
- A client component that calls `usePathname()` must sit inside `<Suspense>` (see `site-header.tsx`), or dynamic routes fail to build.
- Live page: the server sends a snapshot of every ball and event (nothing private). The browser recomputes the score from it with the same engine. Supabase Realtime (the read-only anon key, tables `balls`, `match_events`, `innings`, `matches`) only says "something changed"; the page then re-reads the snapshot through the `getLiveSnapshot` action, so undo and missed messages heal themselves. If Realtime is down it polls every 5 seconds. Animations come from diffing the previous and new snapshot (`diffEvents`) and are skipped while the tab is hidden.
- Charts (`graphs-tab`, `line-chart`, `manhattan-chart`, `chart-frame`) are plain SVG, drawn at the measured width so text never scales, with no charting library. They follow the dataviz rules: one baseline, bars at most 24px with a 4px rounded top, 2px lines, 8px markers with a 2px surface ring, hairline grid, a crosshair or per-bar tooltip, keyboard arrows, and a Table twin for every chart. A team's chart colour is its team colour with lightness clamped into the dark-mode band (`chart-color.ts`); the cyan and amber defaults were checked with the skill's `validate_palette.js` (all checks pass). Chart grids use `grid-cols-[minmax(0,1fr)]` so a chart can never widen the page.
- Result image: `app/m/[code]/opengraph-image.tsx` draws a 1200x630 card with `next/og` from `lib/result-card.ts`. Next adds it to the match page's link-preview tags automatically, so a shared match link shows the card in WhatsApp. It is served at `/m/<code>/opengraph-image`, and the Share result button on a finished match shares that PNG through the phone's share sheet (or opens a WhatsApp link where file sharing is not supported). The image code reads the fonts in `src/assets/fonts/` with `readFile` (Node's `fetch` cannot open local files), and the preview URL is built from `NEXT_PUBLIC_SITE_URL`, so set it to the real domain before sharing links. The card layout is flex-only: the image renderer does not support CSS grid.
- Stats: nothing is stored. `stats-load.ts` reads every finished match and rebuilds each innings with the scoring engine, so stats can never disagree with a scorecard and an undo or correction updates them automatically. The plan's `player_match_stats` table is therefore not used. MVP points: batting = runs + 1 per four + 2 per six + a strike-rate bonus (up to 15, from 10 balls); bowling = 20 per wicket + 10 per maiden + an economy bonus (up to 20, from one over); fielding = 8 per catch or stumping + 10 per run-out. Player of the Match is the top MVP on the winning side, written to `matches.potm_player_id` when a match finishes and cleared if undo reopens it. Rate boards need minimums (15 balls, 2 overs, 3 matches) set in `leaderboards.ts`.
- Scoring: only the balls and events are stored. Every scoring action re-loads the innings, has `lib/scoring/engine.ts` validate the ball, writes it, then `syncAfterChange` closes or reopens the innings and sets the match status and result. Undo deletes the newest ball or event (never the openers).
- Scorer lock: entering the PIN (or "Score as admin") stores a new session id in `match_secrets.scorer_session_id` and sets a signed per-match cookie. Any other device holding an older session is rejected by the server and shows the PIN screen. A duplicate tap is stopped by the unique `(innings_id, seq)` constraint.
- Retiring a batter and timed out are not offered in the wicket sheet yet, because the engine would count them as a delivery.
- The scorer PIN is shown once when a match is created and stored only as a hash in `match_secrets`.
- Folder names are lowercase with hyphens, at most three levels below `src/`.
- `/m/[code]/score` is four folders below `src/`, which breaks the three-level rule. It is an accepted exception: the scorer URL comes from the plan and is printed in QR codes. `check-structure.mjs` will keep reporting it.
- Sections other than `players/`, `this-week/`, `new-match/`, `matches/`, `live-match/`, `scorer/`, `leaderboards/`, `player-profile/` and `admin-login/` are still placeholders that describe what the plan puts there.
- Admin access: `lib/admin-auth.ts` (`isAdmin`, `requireAdmin`) reads a signed httpOnly cookie. Every server action must call `isAdmin()` itself; hiding a button is not protection.
- Forms that must keep their state after saving (such as attendance) submit by hand with `startTransition`; a `<form action>` is reset by React after it runs.
- Teams are side A (cyan `#2fb8f0`) and side B (amber `#f6b04a`); `lib/this-week.ts` orders by colour so the sides stay stable.
- Database writes use the service-role client in `lib/supabase/server.ts` and must stay in server code (`import "server-only"`).
- `cacheComponents` is on in `next.config.ts`. Reading `params` (or cookies, headers, fetches) outside a `<Suspense>` fails the build, so `app/m/[code]/` routes wrap it.
- `eslint` is pinned to `^9` because `eslint@10` could not be installed from the npm registry.
- The favicon is `src/app/favicon.ico`. `public/` does not exist yet.

## Deployment

Not set up. The plan is Vercel for the app (region `bom1`) and Supabase for the database.

## Keeping this file current

Update it when you add, move or remove a route, section or top-level folder.
