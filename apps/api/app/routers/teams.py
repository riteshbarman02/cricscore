from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.deps import current_user, get_db
from app.models import Player, Team, TeamPlayer, User
from app.routers.auth import player_dict

router = APIRouter(prefix="/teams", tags=["teams"])


class TeamIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    short_name: str = Field(min_length=1, max_length=8)


class SquadIn(BaseModel):
    player_id: int


def team_dict(db: Session, t: Team) -> dict:
    players = db.scalars(select(Player).join(TeamPlayer, TeamPlayer.player_id == Player.id)
                         .where(TeamPlayer.team_id == t.id).order_by(Player.name))
    return {"id": t.id, "name": t.name, "short_name": t.short_name, "owner_id": t.owner_id,
            "players": [player_dict(p) for p in players]}


@router.get("")
def list_teams(all: bool = False, user: User = Depends(current_user),
               db: Session = Depends(get_db)):
    stmt = select(Team).order_by(Team.name)
    if not all:
        stmt = stmt.where(Team.owner_id == user.id)
    return [team_dict(db, t) for t in db.scalars(stmt)]


@router.post("")
def create_team(body: TeamIn, user: User = Depends(current_user),
                db: Session = Depends(get_db)):
    t = Team(name=body.name.strip(), short_name=body.short_name.strip().upper(),
             owner_id=user.id)
    db.add(t)
    db.commit()
    return team_dict(db, t)


@router.post("/{team_id}/players")
def add_player(team_id: int, body: SquadIn, user: User = Depends(current_user),
               db: Session = Depends(get_db)):
    t = db.get(Team, team_id)
    if t is None:
        raise HTTPException(404, "Team not found")
    if t.owner_id != user.id:
        raise HTTPException(403, "Only the team owner can edit the squad")
    if db.get(Player, body.player_id) is None:
        raise HTTPException(404, "Player not found")
    if db.get(TeamPlayer, (team_id, body.player_id)) is None:
        db.add(TeamPlayer(team_id=team_id, player_id=body.player_id))
        db.commit()
    return team_dict(db, t)


@router.delete("/{team_id}/players/{player_id}")
def remove_player(team_id: int, player_id: int, user: User = Depends(current_user),
                  db: Session = Depends(get_db)):
    t = db.get(Team, team_id)
    if t is None:
        raise HTTPException(404, "Team not found")
    if t.owner_id != user.id:
        raise HTTPException(403, "Only the team owner can edit the squad")
    tp = db.get(TeamPlayer, (team_id, player_id))
    if tp:
        db.delete(tp)
        db.commit()
    return team_dict(db, t)
