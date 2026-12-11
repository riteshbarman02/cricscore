import type { Entry } from "@/lib/scoring/types";

export type LivePlayer = { id: string; name: string; photoUrl: string | null };

export type LiveTeam = { id: string; name: string; color: string; /** The uploaded team picture, or null for the placeholder badge. */ logoUrl: string | null; players: LivePlayer[] };

export type LiveInnings = {
  number: number;
  battingTeamId: string;
  bowlingTeamId: string;
  target: number | null;
  /** Every ball and event of the innings. The browser recomputes the score from these. */
  entries: Entry[];
};

export type LiveStatus = "scheduled" | "live" | "innings_break" | "completed" | "abandoned";

/** Everything a viewer's browser needs to show a match. It contains nothing private (no PIN, no lock). */
export type LiveSnapshot = {
  code: string;
  status: LiveStatus;
  resultText: string | null;
  potmName: string | null;
  tossText: string | null;
  ballType: string;
  notes: string;
  settings: {
    overs: number;
    playersPerSide: number;
    widePenalty: number;
    noBallPenalty: number;
    freeHit: boolean;
    lastManStands: boolean;
    maxOversPerBowler: number | null;
  };
  teams: [LiveTeam, LiveTeam];
  innings: LiveInnings[];
};
