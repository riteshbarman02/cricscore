from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.deps import current_user, get_db
from app.models import Ball, Match, MatchPlayer, Player, Team, User
from app.routers.auth import player_dict
from app.services.matchview import to_event
from app.services.stats import career_stats

router = APIRouter(prefix="/players", tags=["players"])

ROLES = "^(batter|bowler|all_rounder|wicket_keeper)$"


class PlayerIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    role: str | None = Field(default=None, pattern=ROLES)
    batting_style: str | None = Field(default=None, max_length=30)
    bowling_style: str | None = Field(default=None, max_length=60)
    city: str | None = Field(default=None, max_length=80)


@router.get("")
def list_players(q: str | None = None, limit: int = 50, db: Session = Depends(get_db)):
    stmt = select(Player).order_by(Player.name).limit(min(limit, 200))
    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.where(or_(Player.name.ilike(like), Player.city.ilike(like)))
    return [player_dict(p) for p in db.scalars(stmt)]


@router.post("")
def create_player(body: PlayerIn, user: User = Depends(current_user),
                  db: Session = Depends(get_db)):
    p = Player(**body.model_dump(), created_by=user.id)
    db.add(p)
    db.commit()
    return player_dict(p)


@router.post("/me")
def upsert_my_player(body: PlayerIn, user: User = Depends(current_user),
                     db: Session = Depends(get_db)):
    p = db.scalar(select(Player).where(Player.user_id == user.id))
    if p is None:
        p = Player(user_id=user.id, created_by=user.id, **body.model_dump())
        db.add(p)
    else:
        for k, v in body.model_dump().items():
            setattr(p, k, v)
    db.commit()
    return player_dict(p)


@router.get("/{player_id}")
def player_profile(player_id: int, db: Session = Depends(get_db)):
    p = db.get(Player, player_id)
    if p is None:
        raise HTTPException(404, "Player not found")
    balls = db.scalars(select(Ball).where(or_(
        Ball.batter_id == p.id, Ball.non_striker_id == p.id, Ball.bowler_id == p.id,
        Ball.player_out_id == p.id)).order_by(Ball.innings_id, Ball.seq))
    stats = career_stats(p.id, [to_event(b) for b in balls])
    recent = db.execute(
        select(Match.public_id, Match.title, Match.status, Match.result_text, Team.name)
        .join(MatchPlayer, MatchPlayer.match_id == Match.id)
        .join(Team, Team.id == MatchPlayer.team_id)
        .where(MatchPlayer.player_id == p.id).order_by(Match.id.desc()).limit(10))
    return {
        **player_dict(p),
        "stats": stats,
        "recent_matches": [{"public_id": r[0], "title": r[1], "status": r[2],
                            "result_text": r[3], "team": r[4]} for r in recent],
    }
