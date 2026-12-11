import io
import secrets
import string
from datetime import date

import qrcode
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.deps import current_user, get_db
from app.models import Match, MatchPlayer, Player, Team, User
from app.services.matchview import get_match, match_view

router = APIRouter(prefix="/matches", tags=["matches"])
ALPHABET = string.ascii_uppercase + string.digits


class MatchIn(BaseModel):
    title: str = Field(min_length=1, max_length=160)
    venue: str | None = Field(default=None, max_length=160)
    match_date: date | None = None
    overs_per_innings: int = Field(ge=1, le=50)
    players_per_side: int = Field(default=11, ge=2, le=11)
    team_a_id: int
    team_b_id: int
    team_a_players: list[int]
    team_b_players: list[int]


def new_public_id(db: Session) -> str:
    while True:
        pid = "".join(secrets.choice(ALPHABET) for _ in range(8))
        if db.scalar(select(Match.id).where(Match.public_id == pid)) is None:
            return pid


def live_url(public_id: str) -> str:
    return f"{settings.public_web_url.rstrip('/')}/live/?m={public_id}"


@router.get("")
def recent_matches(limit: int = 20, db: Session = Depends(get_db)):
    ms = db.scalars(select(Match).order_by(Match.id.desc()).limit(min(limit, 50)))
    out = []
    for m in ms:
        v = match_view(db, m)
        out.append({k: v[k] for k in ("public_id", "title", "venue", "status", "summary",
                                      "team_a", "team_b", "result_text")}
                   | {"scores": [{"team": i["batting_team"], "runs": i["runs"],
                                  "wickets": i["wickets"], "overs": i["overs"]}
                                 for i in v["innings"]]})
    return out


@router.get("/mine")
def my_matches(user: User = Depends(current_user), db: Session = Depends(get_db)):
    ms = db.scalars(select(Match).where(Match.created_by == user.id).order_by(Match.id.desc()))
    return [{"public_id": m.public_id, "title": m.title, "status": m.status,
             "match_date": m.match_date.isoformat() if m.match_date else None,
             "result_text": m.result_text} for m in ms]


@router.post("")
def create_match(body: MatchIn, user: User = Depends(current_user),
                 db: Session = Depends(get_db)):
    if body.team_a_id == body.team_b_id:
        raise HTTPException(400, "Teams must be different")
    for tid in (body.team_a_id, body.team_b_id):
        if db.get(Team, tid) is None:
            raise HTTPException(404, f"Team {tid} not found")
    xi = {body.team_a_id: body.team_a_players, body.team_b_id: body.team_b_players}
    for ids in xi.values():
        if len(set(ids)) != len(ids):
            raise HTTPException(400, "Duplicate players in a playing XI")
        if not 2 <= len(ids) <= body.players_per_side:
            raise HTTPException(400, f"Each side needs 2-{body.players_per_side} players")
        found = set(db.scalars(select(Player.id).where(Player.id.in_(ids))))
        if found != set(ids):
            raise HTTPException(404, "Unknown player in playing XI")
    if set(xi[body.team_a_id]) & set(xi[body.team_b_id]):
        raise HTTPException(400, "A player cannot play for both sides")

    m = Match(
        public_id=new_public_id(db), title=body.title.strip(), venue=body.venue,
        match_date=body.match_date, overs_per_innings=body.overs_per_innings,
        players_per_side=body.players_per_side, team_a_id=body.team_a_id,
        team_b_id=body.team_b_id, status="scheduled", created_by=user.id,
    )
    db.add(m)
    db.flush()
    for tid, ids in xi.items():
        db.add_all(MatchPlayer(match_id=m.id, team_id=tid, player_id=p) for p in ids)
    db.commit()
    return match_view(db, m)


@router.get("/{public_id}/qr.png")
def qr_png(public_id: str, db: Session = Depends(get_db)):
    m = get_match(db, public_id)
    img = qrcode.make(live_url(m.public_id), box_size=10, border=2)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return Response(buf.getvalue(), media_type="image/png",
                    headers={"Cache-Control": "public, max-age=86400"})


@router.get("/{public_id}")
def get_match_view(public_id: str, db: Session = Depends(get_db)):
    m = get_match(db, public_id)
    return {**match_view(db, m), "live_url": live_url(m.public_id)}
