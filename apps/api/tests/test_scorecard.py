from app.services.scorecard import (
    BallEvent,
    build_innings,
    compute_result,
    innings_complete,
    next_positions,
)
from app.services.stats import career_stats

NAMES = {1: "A", 2: "B", 3: "C", 10: "Bowler1", 11: "Bowler2", 12: "Fielder"}
XI = [1, 2, 3]


def ev(seq, striker=1, non=2, bowler=10, **kw):
    return BallEvent(innings_id=1, seq=seq, batter_id=striker, non_striker_id=non,
                     bowler_id=bowler, **kw)


def test_odd_runs_rotate_strike():
    s, n, over = next_positions(ev(1, runs_bat=1), 1)
    assert (s, n, over) == (2, 1, False)


def test_over_end_swaps_strike():
    s, n, over = next_positions(ev(6, runs_bat=0), 6)
    assert (s, n, over) == (2, 1, True)


def test_odd_runs_on_last_ball_cancel_out():
    s, n, _ = next_positions(ev(6, runs_bat=1), 6)
    assert (s, n) == (1, 2)


def test_wide_does_not_count_legal_or_ball_faced():
    info = build_innings([ev(1, extra_type="wide", extra_runs=1)], XI, NAMES, 5)
    assert info["legal_balls"] == 0
    assert info["runs"] == 1
    assert info["batting"][0]["balls"] == 0
    assert info["extras"]["wides"] == 1
    assert info["bowling"][0]["runs"] == 1


def test_wide_with_runs_rotates_on_odd_run():
    # wide + 2 run = extra_runs 3 -> 2 run -> no rotation; wide + 1 run = 2 -> rotate
    s, n, _ = next_positions(ev(1, extra_type="wide", extra_runs=2), 0)
    assert (s, n) == (2, 1)
    s, n, _ = next_positions(ev(1, extra_type="wide", extra_runs=3), 0)
    assert (s, n) == (1, 2)


def test_no_ball_with_bat_runs():
    info = build_innings([ev(1, runs_bat=4, extra_type="no_ball", extra_runs=1)], XI, NAMES, 5)
    assert info["runs"] == 5
    assert info["legal_balls"] == 0
    assert info["batting"][0]["balls"] == 1
    assert info["batting"][0]["fours"] == 1
    assert info["bowling"][0]["runs"] == 5


def test_byes_not_charged_to_bowler():
    info = build_innings([ev(1, extra_type="bye", extra_runs=2)], XI, NAMES, 5)
    assert info["runs"] == 2
    assert info["bowling"][0]["runs"] == 0
    assert info["batting"][0]["balls"] == 1
    assert info["legal_balls"] == 1


def test_wicket_credit_and_fow_and_how_out():
    events = [
        ev(1, runs_bat=2),
        ev(2, is_wicket=True, wicket_kind="caught", player_out_id=1, fielder_id=12),
        ev(3, striker=3, non=2, is_wicket=True, wicket_kind="run_out", player_out_id=2,
           fielder_id=12),
    ]
    info = build_innings(events, XI, NAMES, 5)
    assert info["wickets"] == 2
    assert info["bowling"][0]["wickets"] == 1  # run-out not credited
    assert info["fall_of_wickets"][0] == {
        "wicket": 1, "runs": 2, "player_id": 1, "name": "A", "overs": "0.2"}
    rows = {r["player_id"]: r for r in info["batting"]}
    assert rows[1]["how_out"] == "c Fielder b Bowler1"
    assert rows[2]["how_out"] == "run out (Fielder)"
    assert info["complete"] is True  # 2 wickets with 3 players = all out


def test_maiden_over():
    events = [ev(i + 1, striker=1 if i % 2 == 0 else 2, non=2 if i % 2 == 0 else 1)
              for i in range(6)]
    info = build_innings(events, XI, NAMES, 5)
    assert info["bowling"][0]["maidens"] == 1
    assert info["overs"] == "1.0"


def test_complete_conditions():
    assert innings_complete([ev(i) for i in range(6)], 1, 10, None)
    assert innings_complete([ev(1, runs_bat=6)], 5, 10, 6)
    assert not innings_complete([ev(1, runs_bat=5)], 5, 10, 6)


def test_results():
    first = {"runs": 100, "wickets": 5}
    assert compute_result(first, {"runs": 101, "wickets": 3}, "A", "B", 10) == (
        "second", "B won by 7 wickets")
    assert compute_result(first, {"runs": 90, "wickets": 10}, "A", "B", 10) == (
        "first", "A won by 10 runs")
    assert compute_result(first, {"runs": 100, "wickets": 8}, "A", "B", 10) == (
        None, "Match tied")


def test_career_stats():
    events = [ev(1, runs_bat=4), ev(2, runs_bat=6),
              ev(3, is_wicket=True, wicket_kind="bowled", player_out_id=1)]
    bat = career_stats(1, events)["batting"]
    assert (bat["runs"], bat["balls"], bat["fours"], bat["sixes"]) == (10, 3, 1, 1)
    assert bat["average"] == 10.0
    bowl = career_stats(10, events)["bowling"]
    assert (bowl["wickets"], bowl["runs"], bowl["best"]) == (1, 10, "1/10")
