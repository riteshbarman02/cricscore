from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.deps import current_user, get_db
from app.models import Ball, Innings, Match, User
from app.services.live import hub
from app.services.matchview import (
    finalize_if_complete,
    get_match,
    innings_events,
    match_innings,
    match_view,
    match_xi,
    to_event,
)
from app.services.scorecard import BOWLER_WICKETS, WICKET_KINDS, innings_complete, next_positions

router = APIRouter(prefix="/matches", tags=["scoring"])


class StartIn(BaseModel):
    toss_winner_id: int
    toss_decision: Literal["bat", "bowl"]
    striker_id: int
    non_striker_id: int
    bowler_id: int


class NextInningsIn(BaseModel):
    striker_id: int
    non_striker_id: int
    bowler_id: int


class BallIn(BaseModel):
    runs_bat: int = Field(default=0, ge=0, le=7)
    extra_type: Literal["none", "wide", "no_ball", "bye", "leg_bye"] = "none"
    extra_runs: int = Field(default=0, ge=0, le=10)
    is_wicket: bool = False
    wicket_kind: str | None = None
    player_out_id: int | None = None
    fielder_id: int | None = None
    commentary: str | None = Field(default=None, max_length=300)


class StateIn(BaseModel):
    striker_id: int | None = None
    non_striker_id: int | None = None
    bowler_id: int | None = None


def owned_match(db: Session, public_id: str, user: User) -> Match:
    m = get_match(db, public_id)
    if m.created_by != user.id:
        raise HTTPException(403, "Only the match creator can score this match")
    return m


def latest_innings(db: Session, m: Match) -> Innings | None:
    inns = match_innings(db, m)
    return inns[-1] if inns else None


def live_innings(db: Session, m: Match) -> Innings:
    inn = latest_innings(db, m)
    if m.status != "live" or inn is None or inn.is_closed:
        raise HTTPException(400, "No innings in progress")
    return inn


async def publish(db: Session, m: Match) -> dict:
    view = match_view(db, m)
    await hub.broadcast(m.public_id, view)
    return view


def check_in_xi(xi: dict[int, list[int]], team_id: int, *player_ids: int) -> None:
    for pid in player_ids:
        if pid not in xi[team_id]:
            raise HTTPException(400, f"Player {pid} is not in the correct playing XI")


@router.post("/{public_id}/start")
async def start_match(public_id: str, body: StartIn, user: User = Depends(current_user),
                      db: Session = Depends(get_db)):
    m = owned_match(db, public_id, user)
    if m.status != "scheduled":
        raise HTTPException(400, "Match already started")
    if body.toss_winner_id not in (m.team_a_id, m.team_b_id):
        raise HTTPException(400, "Toss winner must be one of the teams")
    other = m.team_b_id if body.toss_winner_id == m.team_a_id else m.team_a_id
    batting = body.toss_winner_id if body.toss_decision == "bat" else other
    bowling = other if batting == body.toss_winner_id else body.toss_winner_id
    if body.striker_id == body.non_striker_id:
        raise HTTPException(400, "Openers must be different players")
    xi = match_xi(db, m)
    check_in_xi(xi, batting, body.striker_id, body.non_striker_id)
    check_in_xi(xi, bowling, body.bowler_id)

    m.toss_winner_id = body.toss_winner_id
    m.toss_decision = body.toss_decision
    m.status = "live"
    m.current_innings = 1
    db.add(Innings(match_id=m.id, number=1, batting_team_id=batting, bowling_team_id=bowling,
                   striker_id=body.striker_id, non_striker_id=body.non_striker_id,
                   bowler_id=body.bowler_id))
    db.commit()
    return await publish(db, m)


@router.post("/{public_id}/balls")
async def record_ball(public_id: str, body: BallIn, user: User = Depends(current_user),
                      db: Session = Depends(get_db)):
    m = owned_match(db, public_id, user)
    inn = live_innings(db, m)
    if None in (inn.striker_id, inn.non_striker_id, inn.bowler_id):
        raise HTTPException(400, "Select the new batter / bowler before the next ball")

    runs_bat, extra_type, extra_runs = body.runs_bat, body.extra_type, body.extra_runs
    if extra_type == "none":
        extra_runs = 0
    elif extra_type == "wide":
        runs_bat = 0
        extra_runs = max(extra_runs, 1)
    elif extra_type == "no_ball":
        extra_runs = 1
    else:  # bye / leg_bye
        runs_bat = 0
        if extra_runs < 1:
            raise HTTPException(400, "Byes and leg byes need at least 1 run")

    player_out = None
    kind = None
    if body.is_wicket:
        kind = body.wicket_kind
        if kind not in WICKET_KINDS:
            raise HTTPException(400, f"wicket_kind must be one of {sorted(WICKET_KINDS)}")
        if extra_type == "wide" and kind not in ("stumped", "run_out", "hit_wicket"):
            raise HTTPException(400, "Invalid dismissal on a wide")
        if extra_type == "no_ball" and kind != "run_out":
            raise HTTPException(400, "Only a run out is allowed on a no-ball")
        player_out = body.player_out_id or inn.striker_id
        if player_out not in (inn.striker_id, inn.non_striker_id):
            raise HTTPException(400, "Dismissed player must be a current batter")
        if kind in BOWLER_WICKETS and player_out != inn.striker_id:
            raise HTTPException(400, "Only the striker can be out this way")

    events = innings_events(db, inn)
    legal_before = sum(1 for e in events if e.legal)
    ball = Ball(
        innings_id=inn.id, seq=len(events) + 1, over_number=legal_before // 6,
        batter_id=inn.striker_id, non_striker_id=inn.non_striker_id, bowler_id=inn.bowler_id,
        runs_bat=runs_bat, extra_type=extra_type, extra_runs=extra_runs,
        is_wicket=body.is_wicket, wicket_kind=kind, player_out_id=player_out,
        fielder_id=body.fielder_id, commentary=body.commentary,
    )
    ev = to_event(ball)
    legal_after = legal_before + (1 if ev.legal else 0)
    s, n, over_end = next_positions(ev, legal_after)
    inn.striker_id, inn.non_striker_id = s, n
    if over_end:
        inn.bowler_id = None
    db.add(ball)

    xi = match_xi(db, m)
    max_wickets = max(len(xi[inn.batting_team_id]) - 1, 1)
    if innings_complete(events + [ev], m.overs_per_innings, max_wickets, inn.target):
        inn.is_closed = True
        db.flush()
        if inn.number == 1:
            m.status = "innings_break"
        else:
            finalize_if_complete(db, m)
    db.commit()
    return await publish(db, m)


@router.delete("/{public_id}/balls/last")
async def undo_ball(public_id: str, user: User = Depends(current_user),
                    db: Session = Depends(get_db)):
    m = owned_match(db, public_id, user)
    inn = latest_innings(db, m)
    if inn is None:
        raise HTTPException(400, "Nothing to undo")
    last = db.scalar(select(Ball).where(Ball.innings_id == inn.id).order_by(Ball.seq.desc()))
    if last is None:
        raise HTTPException(400, "Nothing to undo")
    inn.striker_id, inn.non_striker_id, inn.bowler_id = (
        last.batter_id, last.non_striker_id, last.bowler_id)
    inn.is_closed = False
    m.status = "live"
    m.winner_team_id = None
    m.result_text = None
    db.delete(last)
    db.commit()
    return await publish(db, m)


@router.post("/{public_id}/state")
async def set_state(public_id: str, body: StateIn, user: User = Depends(current_user),
                    db: Session = Depends(get_db)):
    m = owned_match(db, public_id, user)
    inn = live_innings(db, m)
    xi = match_xi(db, m)
    events = innings_events(db, inn)
    dismissed = {e.out_id for e in events if e.is_wicket}

    striker = body.striker_id if body.striker_id is not None else inn.striker_id
    non_striker = body.non_striker_id if body.non_striker_id is not None else inn.non_striker_id
    if striker is not None and striker == non_striker:
        raise HTTPException(400, "Striker and non-striker must differ")
    for pid, current in ((body.striker_id, inn.striker_id),
                         (body.non_striker_id, inn.non_striker_id)):
        if pid is not None and pid != current:
            check_in_xi(xi, inn.batting_team_id, pid)
            if pid in dismissed:
                raise HTTPException(400, "That batter is already out")
    inn.striker_id, inn.non_striker_id = striker, non_striker

    if body.bowler_id is not None:
        check_in_xi(xi, inn.bowling_team_id, body.bowler_id)
        legal = sum(1 for e in events if e.legal)
        if events and legal % 6 == 0 and legal > 0:
            prev = next((e.bowler_id for e in reversed(events) if e.legal), None)
            if prev == body.bowler_id:
                raise HTTPException(400, "The same bowler cannot bowl consecutive overs")
        inn.bowler_id = body.bowler_id
    db.commit()
    return await publish(db, m)


@router.post("/{public_id}/next-innings")
async def next_innings(public_id: str, body: NextInningsIn, user: User = Depends(current_user),
                       db: Session = Depends(get_db)):
    m = owned_match(db, public_id, user)
    first = latest_innings(db, m)
    if m.status != "innings_break" or first is None or first.number != 1:
        raise HTTPException(400, "Innings break has not been reached")
    if body.striker_id == body.non_striker_id:
        raise HTTPException(400, "Openers must be different players")
    xi = match_xi(db, m)
    batting, bowling = first.bowling_team_id, first.batting_team_id
    check_in_xi(xi, batting, body.striker_id, body.non_striker_id)
    check_in_xi(xi, bowling, body.bowler_id)
    runs = sum(e.total_runs for e in innings_events(db, first))
    m.status = "live"
    m.current_innings = 2
    db.add(Innings(match_id=m.id, number=2, batting_team_id=batting, bowling_team_id=bowling,
                   striker_id=body.striker_id, non_striker_id=body.non_striker_id,
                   bowler_id=body.bowler_id, target=runs + 1))
    db.commit()
    return await publish(db, m)
