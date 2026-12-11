"""Career statistics derived from ball events (all events touching the player)."""
from __future__ import annotations

from collections.abc import Iterable

from app.services.scorecard import BallEvent


def career_stats(player_id: int, events: Iterable[BallEvent]) -> dict:
    bat: dict[int, dict] = {}
    bowl: dict[int, dict] = {}
    for e in events:
        if e.batter_id == player_id or e.non_striker_id == player_id or e.out_id == player_id:
            row = bat.setdefault(e.innings_id, {"runs": 0, "balls": 0, "fours": 0, "sixes": 0,
                                                "out": False})
            if e.batter_id == player_id:
                row["runs"] += e.runs_bat
                if e.batter_faced:
                    row["balls"] += 1
                if e.extra_type in ("none", "no_ball"):
                    row["fours"] += e.runs_bat == 4
                    row["sixes"] += e.runs_bat == 6
            if e.out_id == player_id:
                row["out"] = True
        if e.bowler_id == player_id:
            row = bowl.setdefault(e.innings_id, {"balls": 0, "runs": 0, "wickets": 0})
            row["runs"] += e.bowler_runs
            row["balls"] += 1 if e.legal else 0
            row["wickets"] += 1 if e.bowler_wicket else 0

    innings = len(bat)
    runs = sum(r["runs"] for r in bat.values())
    balls = sum(r["balls"] for r in bat.values())
    outs = sum(1 for r in bat.values() if r["out"])
    batting = {
        "innings": innings,
        "runs": runs,
        "balls": balls,
        "fours": sum(r["fours"] for r in bat.values()),
        "sixes": sum(r["sixes"] for r in bat.values()),
        "not_outs": innings - outs,
        "highest": max((r["runs"] for r in bat.values()), default=0),
        "fifties": sum(1 for r in bat.values() if 50 <= r["runs"] < 100),
        "hundreds": sum(1 for r in bat.values() if r["runs"] >= 100),
        "average": round(runs / outs, 2) if outs else None,
        "strike_rate": round(runs * 100 / balls, 2) if balls else 0.0,
    }

    b_balls = sum(r["balls"] for r in bowl.values())
    b_runs = sum(r["runs"] for r in bowl.values())
    b_wkts = sum(r["wickets"] for r in bowl.values())
    best = None
    for r in bowl.values():
        if best is None or (r["wickets"], -r["runs"]) > (best["wickets"], -best["runs"]):
            best = r
    bowling = {
        "innings": len(bowl),
        "balls": b_balls,
        "overs": f"{b_balls // 6}.{b_balls % 6}",
        "runs": b_runs,
        "wickets": b_wkts,
        "best": f"{best['wickets']}/{best['runs']}" if best else "-",
        "average": round(b_runs / b_wkts, 2) if b_wkts else None,
        "economy": round(b_runs * 6 / b_balls, 2) if b_balls else 0.0,
    }
    return {"batting": batting, "bowling": bowling}
