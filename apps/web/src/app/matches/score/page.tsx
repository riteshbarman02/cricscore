"use client";

import clsx from "clsx";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { OverChips } from "@/components/Scorecard";
import { Button, Card, ErrorText, Label, Select, StatusBadge } from "@/components/ui";
import { API_URL, api } from "@/lib/api";
import { useRequireAuth } from "@/lib/auth";
import { type MatchView, useMatch } from "@/lib/useMatch";

type Extra = "none" | "wide" | "no_ball" | "bye" | "leg_bye";
const EXTRAS: { key: Extra; label: string }[] = [
  { key: "none", label: "Normal" },
  { key: "wide", label: "Wide" },
  { key: "no_ball", label: "No ball" },
  { key: "bye", label: "Bye" },
  { key: "leg_bye", label: "Leg bye" },
];
const KINDS = ["bowled", "caught", "lbw", "stumped", "run_out", "hit_wicket"];

type Squad = { player_id: number; name: string }[];

function PlayerSelect({
  label,
  squad,
  value,
  onChange,
  exclude = [],
}: {
  label: string;
  squad: Squad;
  value: string;
  onChange: (v: string) => void;
  exclude?: number[];
}) {
  return (
    <div>
      <Label>{label}</Label>
      <Select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Select…</option>
        {squad
          .filter((p) => !exclude.includes(p.player_id))
          .map((p) => (
            <option key={p.player_id} value={p.player_id}>
              {p.name}
            </option>
          ))}
      </Select>
    </div>
  );
}

function Scorer({ id }: { id: string }) {
  const { user, loading } = useRequireAuth();
  const { match, setMatch, error: loadError } = useMatch(id);
  const [extra, setExtra] = useState<Extra>("none");
  const [wicket, setWicket] = useState(false);
  const [w, setW] = useState({ kind: "bowled", out: "", fielder: "", runs: 0 });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [toss, setToss] = useState({ winner: "", decision: "bat" });
  const [pick, setPick] = useState({ striker: "", non: "", bowler: "" });

  if (loading || !user) return <p className="text-slate-500">Loading…</p>;
  if (loadError && !match) return <p className="text-red-600">{loadError}</p>;
  if (!match) return <p className="text-slate-500">Loading…</p>;
  if (match.created_by !== user.id)
    return (
      <p>
        Only the match creator can score this match.{" "}
        <Link className="text-green-700 underline" href={`/live?m=${id}`}>
          Open live view
        </Link>
      </p>
    );

  const m: MatchView = match;
  const cur = m.innings[m.innings.length - 1];

  async function call(path: string, body?: unknown, method?: string) {
    setErr("");
    setBusy(true);
    try {
      setMatch(await api(`/matches/${id}${path}`, { body, method }));
      return true;
    } catch (e) {
      setErr((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function bowl(runs: number) {
    const body: Record<string, unknown> = { extra_type: extra };
    if (extra === "none" || extra === "no_ball") body.runs_bat = runs;
    if (extra === "wide") body.extra_runs = 1 + runs;
    if (extra === "bye" || extra === "leg_bye") body.extra_runs = runs;
    if (await call("/balls", body)) setExtra("none");
  }

  async function confirmWicket() {
    const body: Record<string, unknown> = {
      extra_type: extra,
      is_wicket: true,
      wicket_kind: w.kind,
      player_out_id: w.out ? Number(w.out) : cur.striker_id,
      fielder_id: w.fielder ? Number(w.fielder) : null,
    };
    if (extra === "none" || extra === "no_ball") body.runs_bat = w.runs;
    if (extra === "wide") body.extra_runs = 1 + w.runs;
    if (extra === "bye" || extra === "leg_bye") body.extra_runs = Math.max(w.runs, 1);
    if (await call("/balls", body)) {
      setWicket(false);
      setExtra("none");
    }
  }

  const squadOf = (teamId: number): Squad => m.squads[String(teamId)] ?? [];
  const qr = `${API_URL}/matches/${id}/qr.png`;

  /* ---------- panels ---------- */
  const header = (
    <Card className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-lg font-bold">{m.title}</h1>
        <p className="text-sm text-slate-600">{m.summary}</p>
      </div>
      <div className="flex items-center gap-2">
        <StatusBadge status={m.status} />
        <Link href={`/live?m=${id}`}>
          <Button variant="outline">Live page</Button>
        </Link>
      </div>
    </Card>
  );

  const qrCard = (
    <Card className="flex items-center gap-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={qr} alt="Match QR code" width={120} height={120} className="rounded border border-slate-200" />
      <div className="min-w-0 space-y-2 text-sm">
        <p className="font-semibold">Share live score</p>
        <p className="break-all text-xs text-slate-500">{m.live_url}</p>
        <a href={qr} download={`match-${id}.png`}>
          <Button variant="outline">Download QR</Button>
        </a>
      </div>
    </Card>
  );

  let body: React.ReactNode = null;

  if (m.status === "scheduled") {
    const winner = Number(toss.winner);
    const other = winner === m.team_a.id ? m.team_b.id : m.team_a.id;
    const batting = toss.winner ? (toss.decision === "bat" ? winner : other) : null;
    const bowling = batting ? (batting === winner ? other : winner) : null;
    body = (
      <Card className="space-y-3">
        <h2 className="font-semibold">Toss &amp; openers</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label>Toss won by</Label>
            <Select value={toss.winner} onChange={(e) => setToss({ ...toss, winner: e.target.value })}>
              <option value="">Select…</option>
              <option value={m.team_a.id}>{m.team_a.name}</option>
              <option value={m.team_b.id}>{m.team_b.name}</option>
            </Select>
          </div>
          <div>
            <Label>Chose to</Label>
            <Select value={toss.decision} onChange={(e) => setToss({ ...toss, decision: e.target.value })}>
              <option value="bat">Bat</option>
              <option value="bowl">Bowl</option>
            </Select>
          </div>
          {batting && bowling && (
            <>
              <PlayerSelect label="Striker" squad={squadOf(batting)} value={pick.striker}
                onChange={(v) => setPick({ ...pick, striker: v })} />
              <PlayerSelect label="Non-striker" squad={squadOf(batting)} value={pick.non}
                onChange={(v) => setPick({ ...pick, non: v })} exclude={[Number(pick.striker)]} />
              <PlayerSelect label="Opening bowler" squad={squadOf(bowling)} value={pick.bowler}
                onChange={(v) => setPick({ ...pick, bowler: v })} />
            </>
          )}
        </div>
        <Button
          disabled={busy || !batting || !pick.striker || !pick.non || !pick.bowler}
          onClick={() =>
            call("/start", {
              toss_winner_id: winner,
              toss_decision: toss.decision,
              striker_id: Number(pick.striker),
              non_striker_id: Number(pick.non),
              bowler_id: Number(pick.bowler),
            })
          }
        >
          Start match
        </Button>
      </Card>
    );
  } else if (m.status === "innings_break") {
    const batting = cur.batting_team_id === m.team_a.id ? m.team_b.id : m.team_a.id;
    const bowling = cur.batting_team_id;
    body = (
      <Card className="space-y-3">
        <h2 className="font-semibold">Innings break — start 2nd innings</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <PlayerSelect label="Striker" squad={squadOf(batting)} value={pick.striker}
            onChange={(v) => setPick({ ...pick, striker: v })} />
          <PlayerSelect label="Non-striker" squad={squadOf(batting)} value={pick.non}
            onChange={(v) => setPick({ ...pick, non: v })} exclude={[Number(pick.striker)]} />
          <PlayerSelect label="Opening bowler" squad={squadOf(bowling)} value={pick.bowler}
            onChange={(v) => setPick({ ...pick, bowler: v })} />
        </div>
        <div className="flex gap-2">
          <Button
            disabled={busy || !pick.striker || !pick.non || !pick.bowler}
            onClick={() =>
              call("/next-innings", {
                striker_id: Number(pick.striker),
                non_striker_id: Number(pick.non),
                bowler_id: Number(pick.bowler),
              })
            }
          >
            Start 2nd innings
          </Button>
          <Button variant="outline" disabled={busy} onClick={() => call("/balls/last", undefined, "DELETE")}>
            Undo last ball
          </Button>
        </div>
      </Card>
    );
  } else if (m.status === "completed") {
    body = (
      <Card className="space-y-3">
        <h2 className="text-lg font-bold text-green-800">{m.result_text}</h2>
        <Button variant="outline" disabled={busy} onClick={() => call("/balls/last", undefined, "DELETE")}>
          Undo last ball
        </Button>
      </Card>
    );
  } else if (cur) {
    const dismissed = new Set<number>(
      cur.batting.filter((b: MatchView) => b.out).map((b: MatchView) => b.player_id),
    );
    const battingSquad = squadOf(cur.batting_team_id).filter((p) => !dismissed.has(p.player_id));
    const bowlingSquad = squadOf(m.team_a.id === cur.batting_team_id ? m.team_b.id : m.team_a.id);
    const needBatter = cur.striker_id === null || cur.non_striker_id === null;
    const needBowler = cur.bowler_id === null;
    const needSelection = needBatter || needBowler;

    body = (
      <>
        <Card className="space-y-3">
          <div className="flex items-baseline justify-between">
            <span className="font-semibold">{cur.batting_team}</span>
            <span className="num text-3xl font-bold">
              {cur.runs}/{cur.wickets}
              <span className="ml-1 text-base font-normal text-slate-500">({cur.overs})</span>
            </span>
          </div>
          <div className="grid gap-1 text-sm sm:grid-cols-2">
            <div>
              🏏 <b>{cur.striker ?? "—"}*</b> · {cur.non_striker ?? "—"}
            </div>
            <div className="sm:text-right">⚾ {cur.bowler ?? "—"}</div>
          </div>
          <OverChips balls={cur.this_over} />
        </Card>

        {needSelection && (
          <Card className="space-y-3 border-amber-300 bg-amber-50">
            <h2 className="font-semibold">{needBowler ? "New over — pick the bowler" : "Wicket — pick the new batter"}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {needBatter && (
                <PlayerSelect
                  label="New batter"
                  squad={battingSquad}
                  value={pick.striker}
                  exclude={[cur.striker_id, cur.non_striker_id].filter(Boolean)}
                  onChange={(v) => setPick({ ...pick, striker: v })}
                />
              )}
              {needBowler && (
                <PlayerSelect label="Bowler" squad={bowlingSquad} value={pick.bowler}
                  onChange={(v) => setPick({ ...pick, bowler: v })} />
              )}
            </div>
            <Button
              disabled={busy || (needBatter && !pick.striker) || (needBowler && !pick.bowler)}
              onClick={async () => {
                const payload: Record<string, number> = {};
                if (needBatter) {
                  const key = cur.striker_id === null ? "striker_id" : "non_striker_id";
                  payload[key] = Number(pick.striker);
                }
                if (needBowler) payload.bowler_id = Number(pick.bowler);
                if (await call("/state", payload)) setPick({ striker: "", non: "", bowler: "" });
              }}
            >
              Confirm
            </Button>
          </Card>
        )}

        {!needSelection && (
          <Card className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {EXTRAS.map((x) => (
                <button
                  key={x.key}
                  onClick={() => setExtra(x.key)}
                  className={clsx(
                    "rounded-full border px-3 py-1 text-sm",
                    extra === x.key
                      ? "border-amber-500 bg-amber-400 font-semibold text-slate-900"
                      : "border-slate-300 bg-white text-slate-700",
                  )}
                >
                  {x.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
              {[0, 1, 2, 3, 4, 5, 6].map((r) => (
                <button
                  key={r}
                  disabled={busy || ((extra === "bye" || extra === "leg_bye") && r === 0)}
                  onClick={() => bowl(r)}
                  className={clsx(
                    "h-14 rounded-lg text-xl font-bold disabled:opacity-40",
                    r === 4 || r === 6 ? "bg-amber-400 text-slate-900" : "bg-green-700 text-white",
                  )}
                >
                  {r}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <Button variant="danger" disabled={busy} onClick={() => setWicket(true)}>
                Wicket
              </Button>
              <Button variant="outline" disabled={busy} onClick={() => call("/balls/last", undefined, "DELETE")}>
                Undo
              </Button>
            </div>
          </Card>
        )}

        {wicket && !needSelection && (
          <Card className="space-y-3 border-red-300">
            <h2 className="font-semibold text-red-700">Wicket</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label>Dismissal</Label>
                <Select value={w.kind} onChange={(e) => setW({ ...w, kind: e.target.value })}>
                  {KINDS.map((k) => (
                    <option key={k} value={k}>
                      {k.replace("_", " ")}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Batter out</Label>
                <Select value={w.out} onChange={(e) => setW({ ...w, out: e.target.value })}>
                  <option value="">{cur.striker} (striker)</option>
                  <option value={cur.non_striker_id}>{cur.non_striker} (non-striker)</option>
                </Select>
              </div>
              {["caught", "stumped", "run_out"].includes(w.kind) && (
                <PlayerSelect label="Fielder" squad={bowlingSquad} value={w.fielder}
                  onChange={(v) => setW({ ...w, fielder: v })} />
              )}
              <div>
                <Label>Runs completed</Label>
                <Select value={w.runs} onChange={(e) => setW({ ...w, runs: Number(e.target.value) })}>
                  {[0, 1, 2, 3].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <p className="text-xs text-slate-500">
              Extra type selected above ({EXTRAS.find((x) => x.key === extra)?.label}) applies to this ball.
            </p>
            <div className="flex gap-2">
              <Button variant="danger" disabled={busy} onClick={confirmWicket}>
                Confirm wicket
              </Button>
              <Button variant="ghost" onClick={() => setWicket(false)}>
                Cancel
              </Button>
            </div>
          </Card>
        )}
      </>
    );
  }

  return (
    <div className="space-y-4">
      {header}
      <ErrorText>{err}</ErrorText>
      {body}
      {qrCard}
    </div>
  );
}

function ScoreInner() {
  const id = useSearchParams().get("m");
  if (!id) return <p>No match id in the link.</p>;
  return <Scorer id={id} />;
}

export default function ScorePage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <ScoreInner />
    </Suspense>
  );
}
