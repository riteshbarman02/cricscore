"""Pure-python scoring engine. Everything is derived from the ball log."""
from __future__ import annotations

from dataclasses import dataclass

BOWLER_WICKETS = {"bowled", "caught", "lbw", "stumped", "hit_wicket"}
WICKET_KINDS = BOWLER_WICKETS | {"run_out"}
EXTRA_TYPES = {"none", "wide", "no_ball", "bye", "leg_bye"}


@dataclass(frozen=True)
class BallEvent:
    innings_id: int
    seq: int
    batter_id: int
    non_striker_id: int
    bowler_id: int
    runs_bat: int = 0
    extra_type: str = "none"
    extra_runs: int = 0
    is_wicket: bool = False
    wicket_kind: str | None = None
    player_out_id: int | None = None
    fielder_id: int | None = None

    @property
    def legal(self) -> bool:
        return self.extra_type not in ("wide", "no_ball")

    @property
    def total_runs(self) -> int:
        return self.runs_bat + self.extra_runs

    @property
    def bowler_runs(self) -> int:
        """Runs charged to the bowler (byes / leg-byes are not)."""
        if self.extra_type in ("wide", "no_ball"):
            return self.runs_bat + self.extra_runs
        return self.runs_bat

    @property
    def batter_faced(self) -> bool:
        return self.extra_type != "wide"

    @property
    def runs_run(self) -> int:
        """Runs physically run (decides strike rotation)."""
        if self.extra_type == "wide":
            return max(self.extra_runs - 1, 0)
        if self.extra_type in ("bye", "leg_bye"):
            return self.extra_runs
        return self.runs_bat

    @property
    def bowler_wicket(self) -> bool:
        return self.is_wicket and self.wicket_kind in BOWLER_WICKETS

    @property
    def out_id(self) -> int | None:
        if not self.is_wicket:
            return None
        return self.player_out_id or self.batter_id


def overs_str(legal_balls: int) -> str:
    return f"{legal_balls // 6}.{legal_balls % 6}"


def next_positions(ball: BallEvent, legal_balls_after: int):
    """Return (striker, non_striker, over_ended) after the ball. None = new batter needed."""
    s: int | None = ball.batter_id
    n: int | None = ball.non_striker_id
    if ball.runs_run % 2 == 1:
        s, n = n, s
    if ball.is_wicket:
        out = ball.out_id
        if out == s:
            s = None
        elif out == n:
            n = None
    over_end = ball.legal and legal_balls_after % 6 == 0
    if over_end:
        s, n = n, s
    return s, n, over_end


def innings_complete(
    events: list[BallEvent], max_overs: int, max_wickets: int, target: int | None
) -> bool:
    legal = sum(1 for e in events if e.legal)
    wickets = sum(1 for e in events if e.is_wicket)
    runs = sum(e.total_runs for e in events)
    if wickets >= max_wickets or legal >= max_overs * 6:
        return True
    return target is not None and runs >= target


def _how_out(ev: BallEvent, names: dict[int, str]) -> str:
    bowler = names.get(ev.bowler_id, "?")
    fielder = names.get(ev.fielder_id, "sub") if ev.fielder_id else None
    k = ev.wicket_kind
    if k == "bowled":
        return f"b {bowler}"
    if k == "lbw":
        return f"lbw b {bowler}"
    if k == "caught":
        if ev.fielder_id in (None, ev.bowler_id):
            return f"c & b {bowler}"
        return f"c {fielder} b {bowler}"
    if k == "stumped":
        return f"st {fielder or 'wk'} b {bowler}"
    if k == "hit_wicket":
        return f"hit wicket b {bowler}"
    if k == "run_out":
        return f"run out ({fielder})" if fielder else "run out"
    return "out"


def _label(e: BallEvent) -> str:
    if e.is_wicket:
        base = "W"
        if e.runs_bat or e.extra_runs:
            base = f"{e.total_runs}W"
        return base
    if e.extra_type == "wide":
        return "Wd" if e.extra_runs <= 1 else f"{e.extra_runs}Wd"
    if e.extra_type == "no_ball":
        return "Nb" if e.runs_bat == 0 else f"Nb+{e.runs_bat}"
    if e.extra_type == "bye":
        return f"{e.extra_runs}b"
    if e.extra_type == "leg_bye":
        return f"{e.extra_runs}lb"
    return str(e.runs_bat)


def build_innings(
    events: list[BallEvent],
    batting_xi: list[int],
    names: dict[int, str],
    max_overs: int,
    target: int | None = None,
) -> dict:
    max_wickets = max(len(batting_xi) - 1, 1)
    bat: dict[int, dict] = {}
    bowl: dict[int, dict] = {}
    over_acc: dict[tuple[int, int], dict] = {}
    extras = {"wides": 0, "no_balls": 0, "byes": 0, "leg_byes": 0}
    fow: list[dict] = []
    runs = wickets = legal = 0

    def batter(pid: int) -> dict:
        if pid not in bat:
            bat[pid] = {
                "player_id": pid, "name": names.get(pid, "?"), "runs": 0, "balls": 0,
                "fours": 0, "sixes": 0, "out": False, "how_out": "not out",
                "bowler_id": None,
            }
        return bat[pid]

    for e in events:
        over_idx = legal // 6
        batter(e.batter_id)
        batter(e.non_striker_id)
        b = batter(e.batter_id)
        bw = bowl.setdefault(e.bowler_id, {
            "player_id": e.bowler_id, "name": names.get(e.bowler_id, "?"), "balls": 0,
            "runs": 0, "wickets": 0, "wides": 0, "no_balls": 0, "maidens": 0,
        })
        acc = over_acc.setdefault((e.bowler_id, over_idx), {"legal": 0, "runs": 0})

        b["runs"] += e.runs_bat
        if e.batter_faced:
            b["balls"] += 1
        if e.extra_type in ("none", "no_ball"):
            if e.runs_bat == 4:
                b["fours"] += 1
            elif e.runs_bat == 6:
                b["sixes"] += 1

        if e.extra_type == "wide":
            extras["wides"] += e.extra_runs
            bw["wides"] += e.extra_runs
        elif e.extra_type == "no_ball":
            extras["no_balls"] += e.extra_runs
            bw["no_balls"] += e.extra_runs
        elif e.extra_type == "bye":
            extras["byes"] += e.extra_runs
        elif e.extra_type == "leg_bye":
            extras["leg_byes"] += e.extra_runs

        runs += e.total_runs
        bw["runs"] += e.bowler_runs
        acc["runs"] += e.bowler_runs
        if e.legal:
            legal += 1
            bw["balls"] += 1
            acc["legal"] += 1

        if e.is_wicket:
            wickets += 1
            out = batter(e.out_id)  # type: ignore[arg-type]
            out["out"] = True
            out["how_out"] = _how_out(e, names)
            out["bowler_id"] = e.bowler_id if e.bowler_wicket else None
            if e.bowler_wicket:
                bw["wickets"] += 1
            fow.append({
                "wicket": wickets, "runs": runs, "player_id": e.out_id,
                "name": names.get(e.out_id, "?"), "overs": overs_str(legal),
            })

    for (bid, _), acc in over_acc.items():
        if acc["legal"] == 6 and acc["runs"] == 0:
            bowl[bid]["maidens"] += 1

    batting = []
    for row in bat.values():
        row["strike_rate"] = round(row["runs"] * 100 / row["balls"], 2) if row["balls"] else 0.0
        batting.append(row)
    for row in bowl.values():
        row["overs"] = overs_str(row["balls"])
        row["economy"] = round(row["runs"] * 6 / row["balls"], 2) if row["balls"] else 0.0
    did_not_bat = [
        {"player_id": p, "name": names.get(p, "?")} for p in batting_xi if p not in bat
    ]
    extras["total"] = sum(extras.values())

    last = events[-1] if events else None
    this_over: list[str] = []
    if last is not None:
        last_idx = 0
        running = 0
        idxs = []
        for e in events:
            idxs.append(running // 6)
            if e.legal:
                running += 1
        last_idx = idxs[-1]
        this_over = [_label(e) for e, i in zip(events, idxs, strict=True) if i == last_idx]

    return {
        "runs": runs,
        "wickets": wickets,
        "legal_balls": legal,
        "overs": overs_str(legal),
        "run_rate": round(runs * 6 / legal, 2) if legal else 0.0,
        "batting": batting,
        "did_not_bat": did_not_bat,
        "bowling": list(bowl.values()),
        "extras": extras,
        "fall_of_wickets": fow,
        "this_over": this_over,
        "target": target,
        "complete": innings_complete(events, max_overs, max_wickets, target),
    }


def compute_result(first: dict, second: dict, first_team: str, second_team: str,
                   second_max_wickets: int):
    """Return (winner: 'first'|'second'|None, text). Call once the 2nd innings is complete."""
    if second["runs"] > first["runs"]:
        left = second_max_wickets - second["wickets"]
        return "second", f"{second_team} won by {left} wicket{'s' if left != 1 else ''}"
    if second["runs"] == first["runs"]:
        return None, "Match tied"
    margin = first["runs"] - second["runs"]
    return "first", f"{first_team} won by {margin} run{'s' if margin != 1 else ''}"
