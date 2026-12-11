# folder structure

Turf Cricket Scorer, built with Next.js 16 (App Router), React 19, TypeScript and Tailwind CSS 4.
It is meant for Vercel. Supabase (database and realtime) is planned but not wired up yet.
Read `docs/PLAN.md` for the product plan.

Read `AGENTS.md` first.

## Top level

```
.
├── docs/                product plan (PLAN.md)
├── supabase/            database migrations (run in the Supabase SQL editor)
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
│   ├── layout.tsx       fonts, page title template, header, footer
│   ├── page.tsx         /
│   ├── admin/           /admin/login (with login/logout actions), /admin/settings
│   ├── leaderboards/    /leaderboards
│   ├── m/[code]/        /m/<code> (live view), /m/<code>/score (scorer)
│   ├── matches/         /matches, /matches/new
│   ├── players/         /players (with add/edit/archive actions)
│   └── this-week/       /this-week
├── components/
│   ├── page/            one folder per route: stacks that page's sections
│   ├── sections/        page sections (most content lives here)
│   ├── layout/          site-header.tsx, site-footer.tsx
│   └── ui/              button.tsx, field.tsx, info-card.tsx, page-heading.tsx
├── lib/                 site.ts (site name, URL, nav links), shuffle.ts (weekly team shuffle),
│                        session.ts + admin-password.ts + admin-auth.ts (admin login), players.ts, rate-limit.ts,
│                        this-week.ts (loads match day, attendance, teams), team-history.ts
│   ├── supabase/        server.ts (service-role client, server only)
│   └── scoring/         engine.ts (pure scoring engine), types.ts; tests sit beside the code
└── styles/              globals.css (Tailwind import and green theme variables)
```

There is no `vendors/ui/` yet. Create it when shadcn/ui is added, and set the
`components.json` aliases to `@/components/sections` and `@/vendors/ui`.

## How a page is put together

`src/app/<route>/page.tsx` → `src/components/page/<name>/page.tsx` → sections in
`src/components/sections/`.

| URL | Page component | Sections, in order |
|-----|----------------|--------------------|
| `/` | `page/home` | `home/live-banner` |
| `/players` | `page/players` | `players/player-list` |
| `/this-week` | `page/this-week` | `this-week/team-shuffle` (uses `match-day-form`, `attendance-form`, `team-builder`, `confirmed-teams`) |
| `/matches` | `page/matches` | `matches/match-history` |
| `/matches/new` | `page/new-match` | `new-match/match-wizard` |
| `/m/[code]` | `page/live-match` | `live-match/live-score` |
| `/m/[code]/score` | `page/scorer` | `scorer/scoring-panel` |
| `/leaderboards` | `page/leaderboards` | `leaderboards/leaderboard-tables` |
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

- Folder names are lowercase with hyphens, at most three levels below `src/`.
- `/m/[code]/score` is four folders below `src/`, which breaks the three-level rule. It is an accepted exception: the scorer URL comes from the plan and is printed in QR codes. `check-structure.mjs` will keep reporting it.
- Sections other than `players/`, `this-week/` and `admin-login/` are still placeholders that describe what the plan puts there.
- Admin access: `lib/admin-auth.ts` (`isAdmin`, `requireAdmin`) reads a signed httpOnly cookie. Every server action must call `isAdmin()` itself; hiding a button is not protection.
- Forms that must keep their state after saving (such as attendance) submit by hand with `startTransition`; a `<form action>` is reset by React after it runs.
- Teams are side A (colour `#15803d`) and side B (`#1d4ed8`); `lib/this-week.ts` orders by colour so the sides stay stable.
- Database writes use the service-role client in `lib/supabase/server.ts` and must stay in server code (`import "server-only"`).
- `cacheComponents` is on in `next.config.ts`. Reading `params` (or cookies, headers, fetches) outside a `<Suspense>` fails the build, so `app/m/[code]/` routes wrap it.
- `eslint` is pinned to `^9` because `eslint@10` could not be installed from the npm registry.
- The favicon is `src/app/favicon.ico`. `public/` does not exist yet.

## Deployment

Not set up. The plan is Vercel for the app (region `bom1`) and Supabase for the database.

## Keeping this file current

Update it when you add, move or remove a route, section or top-level folder.
