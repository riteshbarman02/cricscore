import type { LiveSnapshot } from "./live-types";
import { deriveView } from "./live-view";
import { buildReport, type InningsReport } from "./scoring/scorecard";

export type CardTeam = {
  name: string;
  color: string;
  /** The uploaded team picture, or null for the Team A / Team B badge. */
  logoUrl: string | null;
  /** "54/2", or null if the team has not batted. */
  score: string | null;
  overs: string | null;
  /** Their two best batters, for example "Esha 31* (19)". */
  batters: string[];
  /** Their two best bowlers, for example "Gita 2/18 (2.0)". */
  bowlers: string[];
};

export type ResultCard = {
  code: string;
  status: "live" | "result" | "break" | "upcoming" | "abandoned";
  statusLabel: string;
  /** A short line for the top of a match card, such as "6 OVERS · TENNIS BALL". */
  label: string;
  kicker: string;
  /** The big line under the scores: the result, or the state of play. */
  headline: string;
  potm: string | null;
  teams: [CardTeam, CardTeam];
};

const statusLabels: Record<ResultCard["status"], string> = {
  live: "Live",
  result: "Final",
  break: "Innings break",
  upcoming: "Upcoming",
  abandoned: "Abandoned",
};

function statusOf(snapshot: LiveSnapshot): ResultCard["status"] {
  switch (snapshot.status) {
    case "completed":
      return "result";
    case "innings_break":
      return "break";
    case "live":
      return "live";
    case "abandoned":
      return "abandoned";
    default:
      return "upcoming";
  }
}

const batterLine = (b: InningsReport["batting"][number]) => `${b.name} ${b.runs}${b.notOut ? "*" : ""} (${b.balls})`;
const bowlerLine = (b: InningsReport["bowling"][number]) => `${b.name} ${b.wickets}/${b.runs} (${b.overs})`;

/** Everything the shareable result image shows, worked out from the public match snapshot. */
export function buildResultCard(snapshot: LiveSnapshot): ResultCard {
  const view = deriveView(snapshot);
  const played = view.innings
    .filter((innings) => innings.hasOpeners)
    .map((innings) => ({
      innings,
      report: buildReport({
        entries: innings.entries,
        rules: innings.rules,
        target: innings.target,
        names: view.names,
        squad: innings.battingTeam.players.map((p) => p.id),
      }),
    }));

  const teams = snapshot.teams.map((team): CardTeam => {
    const batted = played.find((p) => p.innings.battingTeam.id === team.id);
    const bowled = played.find((p) => p.innings.bowlingTeam.id === team.id);
    return {
      name: team.name,
      color: team.color,
      logoUrl: team.logoUrl,
      score: batted ? `${batted.report.total}/${batted.report.wickets}` : null,
      overs: batted ? batted.report.overs : null,
      batters: batted
        ? [...batted.report.batting]
            .filter((b) => b.balls > 0 || b.runs > 0)
            .sort((a, b) => b.runs - a.runs || a.balls - b.balls)
            .slice(0, 2)
            .map(batterLine)
        : [],
      bowlers: bowled
        ? [...bowled.report.bowling]
            .sort((a, b) => b.wickets - a.wickets || a.runs - b.runs)
            .slice(0, 2)
            .map(bowlerLine)
        : [],
    };
  }) as [CardTeam, CardTeam];

  const status = statusOf(snapshot);
  const current = view.current;

  let headline: string;
  if (status === "result") {
    headline = snapshot.resultText ?? "Match complete";
  } else if (status === "abandoned") {
    headline = "Match abandoned";
  } else if (status === "break" && played[0]) {
    headline = `${played[0].innings.bowlingTeam.name} need ${played[0].report.total + 1} to win`;
  } else if (status === "live" && current) {
    const { state, target, rules, battingTeam } = current;
    const base = `${battingTeam.name} ${state.total}/${state.wickets} (${state.overs} ov)`;
    const need = target !== null ? target - state.total : null;
    const ballsLeft = rules.overs * 6 - state.legalBalls;
    headline = need !== null && need > 0 ? `${base}. Need ${need} from ${ballsLeft} balls` : base;
  } else {
    headline = snapshot.tossText ?? "Starting soon";
  }

  return {
    code: snapshot.code,
    status,
    statusLabel: statusLabels[status],
    label: `${snapshot.settings.overs} overs · ${snapshot.ballType} ball`,
    kicker: `Cricket Champs · ${snapshot.settings.overs} overs`,
    headline,
    potm: snapshot.potmName,
    teams,
  };
}
