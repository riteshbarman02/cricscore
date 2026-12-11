# CricScore — Product & Technical Plan (summary)

Goals: accounts (JWT), player profiles + career stats, teams/squads, matches with 8-char public ID,
ball-by-ball scorer console (extras, wickets, undo, strike rotation), public live page
(WebSocket + 5 s polling fallback), QR per match, full scorecard + auto result text.

Architecture: Next.js static export on GitHub Pages → FastAPI on Render (WebSocket hub) → Render Postgres.
Static-export constraints: client-side data fetching only, query-string routes (`/live?m=ID`),
bearer-token auth in `localStorage`, `basePath` = repo name.

Key design choice: event sourcing — only `balls` are stored; scorecards, summaries and career stats
are derived by the pure engine (`apps/api/app/services/scorecard.py`, `stats.py`). Undo = delete the last
ball and restore the batters/bowler recorded on it.

Out of scope for v1: tournaments, ball-tracking, media uploads, payments, push, social login.
Roadmap: tournaments & NRR, commentary/graphs, multiple scorers, Redis pub/sub, image uploads,
Google sign-in, PWA offline scoring.
