from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers import auth, live, matches, players, scoring, teams

app = FastAPI(title="CricScore API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_list,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok"}


for r in (auth.router, players.router, teams.router, matches.router, scoring.router,
          live.router):
    app.include_router(r)
