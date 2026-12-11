# CricScore

Ball-by-ball cricket scoring with public live scorecards (QR code per match) and player career stats.

- `apps/api` — FastAPI + SQLAlchemy 2 + Alembic. Scores are event-sourced: only balls are stored and
  every scorecard / stat is derived by the pure-Python engine in `app/services/scorecard.py`.
- `apps/web` — Next.js 15 static export (GitHub Pages), Tailwind v4, light theme with green accent.
  Dynamic pages use query strings (`/live?m=ID`) because static export can't pre-render unknown IDs.

## Local development

```bash
docker compose up -d db                      # Postgres 16
cd apps/api
python -m venv .venv && .venv\Scripts\activate
pip install -r requirements.txt -r requirements-dev.txt
alembic upgrade head
uvicorn app.main:app --reload                # http://localhost:8000/docs
pytest -q                                    # engine + API flow (SQLite)
```

```bash
corepack enable && pnpm install
cp apps/web/.env.example apps/web/.env.local
pnpm --filter web dev                        # http://localhost:3000
```

## Deployment (one-time)

1. **Render:** New → Blueprint → this repo (`render.yaml`). Set `CORS_ORIGINS` (e.g.
   `https://<user>.github.io`) and `PUBLIC_WEB_URL` (e.g. `https://<user>.github.io/<repo>`).
   Copy the service Deploy Hook.
2. **GitHub → Settings → Secrets and variables → Actions:** secret `RENDER_DEPLOY_HOOK_URL`;
   variables `NEXT_PUBLIC_API_URL` (`https://cricscore-api.onrender.com`) and `API_HEALTH_URL`
   (`.../health`).
3. **GitHub → Settings → Pages → Source: GitHub Actions.**

See `docs/PLAN.md` for the design notes. Not implemented yet (v1.1): `/auth/*` rate limiting,
max-overs-per-bowler rule, free-hit handling.
