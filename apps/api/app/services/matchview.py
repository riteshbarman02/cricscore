"""Loads match data and renders the full public view (scorecard + summary)."""
from __future__ import annotations

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Ball, Innings, Match, MatchPlayer, Player, Team
from app.services.scorecard import BallEvent, build_innings, compute_result


def to_event(b: Ball) -> BallEvent:
    return BallEvent(
        innings_id=b.innings_id, seq=b.seq, batter_id=b.batter_id,
        non_striker_id=b.non_striker_id, bowler_id=b.bowler_id, runs_bat=b.runs_bat,
        extra_type=b.extra_type, extra_runs=b.extra_runs, is_wicket=b.is_wicket,
        wicket_kind=b.wicket_kind, player_out_id=b.player_out_id, fielder_id=b.fielder_id,
    )


def get_match(db: Session, public_id: str) -> Match:
    m = db.scalar(select(Match).where(Match.public_id == public_id.upper()))
    if m is None:
        raise HTTPException(404, "Match not found")
    return m


def match_innings(db: Session, m: Match) -> list[Innings]:
    return list(db.scalars(select(Innings).where(Innings.match_id == m.id)
                           .order_by(Innings.number)))


def innings_events(db: Session, inn: Innings) -> list[BallEvent]:
    balls = db.scalars(select(Ball).where(Ball.innings_id == inn.id).order_by(Ball.seq))
    return [to_event(b) for b in balls]


def match_xi(db: Session, m: Match) -> dict[int, list[int]]:
    xi: dict[int, list[int]] = {m.team_a_id: [], m.team_b_id: []}
    for mp in db.scalars(select(MatchPlayer).where(MatchPlayer.match_id == m.id)
                         .order_by(MatchPlayer.player_id)):
        xi[mp.team_id].append(mp.player_id)
    return xi


def match_names(db: Session, m: Match) -> dict[int, str]:
    rows = db.execute(select(Player.id, Player.name).join(
        MatchPlayer, MatchPlayer.player_id == Player.id).where(MatchPlayer.match_id == m.id))
    return {pid: name for pid, name in rows}


def match_view(db: Session, m: Match) -> dict:
    teams = {t.id: t for t in db.scalars(select(Team).where(Team.id.in_([m.team_a_id,
                                                                          m.team_b_id])))}
    xi = match_xi(db, m)
    names = match_names(db, m)
    innings_out = []
    for inn in match_innings(db, m):
        events = innings_events(db, inn)
        info = build_innings(events, xi[inn.batting_team_id], names, m.overs_per_innings,
                             inn.target)
        info.update({
            "number": inn.number,
            "batting_team_id": inn.batting_team_id,
            "batting_team": teams[inn.batting_team_id].name,
            "bowling_team": teams[inn.bowling_team_id].name,
            "is_closed": inn.is_closed,
            "striker_id": inn.striker_id,
            "non_striker_id": inn.non_striker_id,
            "bowler_id": inn.bowler_id,
            "striker": names.get(inn.striker_id) if inn.striker_id else None,
            "non_striker": names.get(inn.non_striker_id) if inn.non_striker_id else None,
            "bowler": names.get(inn.bowler_id) if inn.bowler_id else None,
            "max_wickets": max(len(xi[inn.batting_team_id]) - 1, 1),
        })
        innings_out.append(info)

    summary = _summary(m, teams, innings_out)
    return {
        "public_id": m.public_id,
        "title": m.title,
        "venue": m.venue,
        "match_date": m.match_date.isoformat() if m.match_date else None,
        "overs": m.overs_per_innings,
        "players_per_side": m.players_per_side,
        "status": m.status,
        "current_innings": m.current_innings,
        "team_a": {"id": m.team_a_id, "name": teams[m.team_a_id].name,
                   "short_name": teams[m.team_a_id].short_name},
        "team_b": {"id": m.team_b_id, "name": teams[m.team_b_id].name,
                   "short_name": teams[m.team_b_id].short_name},
        "toss": _toss(m, teams),
        "winner_team_id": m.winner_team_id,
        "result_text": m.result_text,
        "summary": summary,
        "innings": innings_out,
        "squads": {str(tid): [{"player_id": p, "name": names.get(p, "?")} for p in ids]
                   for tid, ids in xi.items()},
        "created_by": m.created_by,
    }


def _toss(m: Match, teams: dict[int, Team]) -> str | None:
    if not m.toss_winner_id:
        return None
    verb = "bat" if m.toss_decision == "bat" else "bowl"
    return f"{teams[m.toss_winner_id].name} won the toss and chose to {verb}"


def _summary(m: Match, teams: dict[int, Team], innings: list[dict]) -> str:
    if m.status == "completed" and m.result_text:
        return m.result_text
    if m.status == "scheduled" or not innings:
        return "Match yet to start"
    cur = innings[-1]
    if m.status == "innings_break":
        first = innings[0]
        need = first["runs"] + 1
        return f"Innings break. {cur['bowling_team']} need {need} runs to win"
    if cur["number"] == 2 and cur["target"]:
        need = cur["target"] - cur["runs"]
        left = m.overs_per_innings * 6 - cur["legal_balls"]
        return f"{cur['batting_team']} need {max(need, 0)} runs from {left} balls"
    return f"{cur['batting_team']} {cur['runs']}/{cur['wickets']} ({cur['overs']} ov)"


def finalize_if_complete(db: Session, m: Match) -> None:
    """Called when the 2nd innings closes: set winner + result text."""
    view = match_view(db, m)
    if len(view["innings"]) < 2:
        return
    first, second = view["innings"][0], view["innings"][1]
    side, text = compute_result(first, second, first["batting_team"], second["batting_team"],
                                second["max_wickets"])
    m.status = "completed"
    m.result_text = text
    m.winner_team_id = (first["batting_team_id"] if side == "first"
                        else second["batting_team_id"] if side == "second" else None)
