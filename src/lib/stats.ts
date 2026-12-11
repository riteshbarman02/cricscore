import { computeInnings } from "./scoring/engine";
import { replay } from "./scoring/replay";
import type { BallEntry, Entry, Rules } from "./scoring/types";

export type InningsInput = {
  battingTeamId: string;
  bowlingTeamId: string;
  entries: Entry[];
  rules: Rules;
  target: number | null;
};

export type MatchInput = {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  winnerTeamId: string | null;
  /** team id -> the players on that team */
  teams: Record<string, string[]>;
  innings: InningsInput[];
};

/** What one player did in one match. */
export type MatchPlayer = {
  playerId: string;
  teamId: string;
  batted: boolean;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  out: boolean;
  /** Legal balls bowled. */
  ballsBowled: number;
  runsConceded: number;
  wickets: number;
  maidens: number;
  catches: number;
  runOuts: number;
  stumpings: number;
  mvp: number;
};

// ---- MVP points (the plan's formula; tune the numbers here) ----

/** runs + 1 per four + 2 per six, plus a strike-rate bonus (up to 15) once the batter has faced 10 balls. */
export function battingPoints(runs: number, balls: number, fours: number, sixes: number): number {
  const bonus = balls >= 10 ? Math.max(0, Math.min(15, Math.round(((runs * 100) / balls - 100) / 10))) : 0;
  return runs + fours + 2 * sixes + bonus;
}

/** 20 per wicket + 10 per maiden, plus an economy bonus (up to 20) for tidy bowling over at least one over. */
export function bowlingPoints(ballsBowled: number, runsConceded: number, wickets: number, maidens: number): number {
  const economy = ballsBowled >= 6 ? Math.max(0, Math.min(20, Math.round((8 - (runsConceded * 6) / ballsBowled) * 2))) : 0;
  return 20 * wickets + 10 * maidens + economy;
}

export const fieldingPoints = (catches: number, runOuts: number, stumpings: number) => 8 * catches + 10 * runOuts + 8 * stumpings;

/** Works out every player's contribution to one finished match. */
export function matchPlayers(match: MatchInput): MatchPlayer[] {
  const players = new Map<string, MatchPlayer>();
  const teamOf = new Map<string, string>();
  for (const [teamId, ids] of Object.entries(match.teams)) {
    for (const playerId of ids) {
      teamOf.set(playerId, teamId);
      players.set(playerId, {
        playerId, teamId, batted: false, runs: 0, balls: 0, fours: 0, sixes: 0, out: false,
        ballsBowled: 0, runsConceded: 0, wickets: 0, maidens: 0, catches: 0, runOuts: 0, stumpings: 0, mvp: 0,
      });
    }
  }
  const get = (id: string) => players.get(id);

  for (const innings of match.innings) {
    const state = computeInnings(innings.entries, innings.rules, innings.target);
    const balls = innings.entries.filter((e): e is BallEntry => e.kind === "ball");

    for (const line of state.batting) {
      const p = get(line.playerId);
      if (!p) continue;
      p.batted = true;
      p.runs += line.runs;
      p.balls += line.balls;
      p.fours += line.fours;
      p.sixes += line.sixes;
      p.out = p.out || line.out;
    }

    for (const line of state.bowling) {
      const p = get(line.playerId);
      if (!p) continue;
      p.ballsBowled += line.legalBalls;
      p.runsConceded += line.runs;
      p.wickets += line.wickets;
      p.maidens += line.maidens;
    }

    // Fielding credit. A batter can only be out once, so the last ball naming him as dismissed is the real one
    // (an earlier one may have been a bowled on a free hit, which is not out).
    let bowlerAt: Map<number, string | null> | null = null;
    for (const line of state.batting) {
      if (!line.out) continue;
      const ball = [...balls].reverse().find((b) => b.wicket?.dismissed === line.playerId);
      const wicket = ball?.wicket;
      if (!ball || !wicket) continue;
      if (wicket.type === "caught" && wicket.fielder) {
        const f = get(wicket.fielder);
        if (f) f.catches += 1;
      } else if (wicket.type === "stumped" && wicket.fielder) {
        const f = get(wicket.fielder);
        if (f) f.stumpings += 1;
      } else if (wicket.type === "run_out" && wicket.fielder) {
        const f = get(wicket.fielder);
        if (f) f.runOuts += 1;
      } else if (wicket.type === "caught_bowled") {
        // the bowler took the catch; who was bowling is only known by replaying the innings
        bowlerAt ??= new Map(replay(innings.entries, innings.rules, innings.target).map((s) => [s.ball.seq, s.before.bowler]));
        const bowler = bowlerAt.get(ball.seq);
        const f = bowler ? get(bowler) : undefined;
        if (f) f.catches += 1;
      }
    }
  }

  for (const p of players.values()) {
    p.mvp = battingPoints(p.runs, p.balls, p.fours, p.sixes) + bowlingPoints(p.ballsBowled, p.runsConceded, p.wickets, p.maidens) + fieldingPoints(p.catches, p.runOuts, p.stumpings);
  }
  return [...players.values()];
}

/** Player of the Match: most MVP points on the winning side (or overall if nobody won). Null if nobody scored any. */
export function playerOfTheMatch(players: MatchPlayer[], winnerTeamId: string | null): string | null {
  const pool = winnerTeamId ? players.filter((p) => p.teamId === winnerTeamId) : players;
  const best = [...pool].sort((a, b) => b.mvp - a.mvp || b.runs - a.runs || b.wickets - a.wickets || a.playerId.localeCompare(b.playerId))[0];
  return best && best.mvp > 0 ? best.playerId : null;
}

// ---- totals over many matches ----

export type BattingTotals = {
  innings: number;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  notOuts: number;
  highest: { runs: number; balls: number; notOut: boolean } | null;
  fifties: number;
  thirties: number;
  ducks: number;
  average: number | null;
  strikeRate: number | null;
};

export type BowlingTotals = {
  innings: number;
  balls: number;
  runs: number;
  wickets: number;
  maidens: number;
  best: { wickets: number; runs: number } | null;
  threeFers: number;
  economy: number | null;
  average: number | null;
  strikeRate: number | null;
};

export type PlayerTotals = {
  playerId: string;
  matches: number;
  wins: number;
  batting: BattingTotals;
  bowling: BowlingTotals;
  fielding: { catches: number; runOuts: number; stumpings: number };
  mvp: number;
  potm: number;
  /** The most recent innings, oldest first. */
  form: { batting: { runs: number; balls: number; notOut: boolean }[]; bowling: { wickets: number; runs: number }[] };
};

const round = (value: number, places = 2) => Number(value.toFixed(places));

const empty = (playerId: string): PlayerTotals => ({
  playerId,
  matches: 0,
  wins: 0,
  batting: { innings: 0, runs: 0, balls: 0, fours: 0, sixes: 0, notOuts: 0, highest: null, fifties: 0, thirties: 0, ducks: 0, average: null, strikeRate: null },
  bowling: { innings: 0, balls: 0, runs: 0, wickets: 0, maidens: 0, best: null, threeFers: 0, economy: null, average: null, strikeRate: null },
  fielding: { catches: 0, runOuts: 0, stumpings: 0 },
  mvp: 0,
  potm: 0,
  form: { batting: [], bowling: [] },
});

/** Career totals for everyone who appears in the matches. Pass the matches oldest first. */
export function aggregate(matches: MatchInput[]): Map<string, PlayerTotals> {
  const totals = new Map<string, PlayerTotals>();
  const FORM = 5;

  for (const match of matches) {
    const players = matchPlayers(match);
    const potm = playerOfTheMatch(players, match.winnerTeamId);

    for (const p of players) {
      const t = totals.get(p.playerId) ?? empty(p.playerId);
      totals.set(p.playerId, t);
      t.matches += 1;
      if (match.winnerTeamId && p.teamId === match.winnerTeamId) t.wins += 1;
      t.mvp += p.mvp;
      if (potm === p.playerId) t.potm += 1;
      t.fielding.catches += p.catches;
      t.fielding.runOuts += p.runOuts;
      t.fielding.stumpings += p.stumpings;

      if (p.batted) {
        const b = t.batting;
        b.innings += 1;
        b.runs += p.runs;
        b.balls += p.balls;
        b.fours += p.fours;
        b.sixes += p.sixes;
        if (!p.out) b.notOuts += 1;
        if (p.out && p.runs === 0) b.ducks += 1;
        if (p.runs >= 50) b.fifties += 1;
        else if (p.runs >= 30) b.thirties += 1;
        if (!b.highest || p.runs > b.highest.runs || (p.runs === b.highest.runs && !p.out && b.highest.notOut === false)) {
          b.highest = { runs: p.runs, balls: p.balls, notOut: !p.out };
        }
        t.form.batting.push({ runs: p.runs, balls: p.balls, notOut: !p.out });
      }

      if (p.ballsBowled > 0 || p.runsConceded > 0) {
        const w = t.bowling;
        w.innings += 1;
        w.balls += p.ballsBowled;
        w.runs += p.runsConceded;
        w.wickets += p.wickets;
        w.maidens += p.maidens;
        if (p.wickets >= 3) w.threeFers += 1;
        if (!w.best || p.wickets > w.best.wickets || (p.wickets === w.best.wickets && p.runsConceded < w.best.runs)) {
          w.best = { wickets: p.wickets, runs: p.runsConceded };
        }
        t.form.bowling.push({ wickets: p.wickets, runs: p.runsConceded });
      }
    }
  }

  for (const t of totals.values()) {
    const b = t.batting;
    const dismissals = b.innings - b.notOuts;
    b.average = dismissals > 0 ? round(b.runs / dismissals) : null;
    b.strikeRate = b.balls > 0 ? round((b.runs * 100) / b.balls, 1) : null;
    const w = t.bowling;
    w.economy = w.balls > 0 ? round((w.runs * 6) / w.balls) : null;
    w.average = w.wickets > 0 ? round(w.runs / w.wickets) : null;
    w.strikeRate = w.wickets > 0 ? round(w.balls / w.wickets, 1) : null;
    t.mvp = round(t.mvp, 1);
    t.form.batting = t.form.batting.slice(-FORM);
    t.form.bowling = t.form.bowling.slice(-FORM);
  }
  return totals;
}

export const formatOversFromBalls = (balls: number) => `${Math.floor(balls / 6)}.${balls % 6}`;
