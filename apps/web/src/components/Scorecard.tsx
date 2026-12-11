"use client";

import Link from "next/link";
import { useState } from "react";
import clsx from "clsx";
import type { MatchView } from "@/lib/useMatch";

const th = "px-2 py-1.5 text-right font-semibold first:text-left";
const td = "px-2 py-1.5 text-right num first:text-left";

export function playerLink(id: number, name: string) {
  return (
    <Link href={`/players/view?id=${id}`} className="text-green-800 hover:underline">
      {name}
    </Link>
  );
}

export function Scorecard({ match }: { match: MatchView }) {
  const [tab, setTab] = useState(0);
  const innings = match.innings ?? [];
  if (!innings.length) return <p className="text-sm text-slate-500">Scorecard will appear once the match starts.</p>;
  const inn = innings[Math.min(tab, innings.length - 1)];

  return (
    <div>
      <div className="mb-3 flex gap-2">
        {innings.map((i: MatchView, idx: number) => (
          <button
            key={i.number}
            onClick={() => setTab(idx)}
            className={clsx(
              "rounded-md border px-3 py-1.5 text-sm font-medium",
              idx === tab ? "border-green-700 bg-green-700 text-white" : "border-slate-300 bg-white text-slate-700",
            )}
          >
            {i.batting_team} {i.runs}/{i.wickets}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <div className="flex items-center justify-between bg-green-700 px-3 py-2 text-sm font-semibold text-white">
          <span>{inn.batting_team}</span>
          <span className="num">
            {inn.runs}/{inn.wickets} ({inn.overs} ov)
          </span>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs text-slate-600">
            <tr>
              <th className={th}>Batter</th>
              <th className={th}>R</th>
              <th className={th}>B</th>
              <th className={th}>4s</th>
              <th className={th}>6s</th>
              <th className={th}>SR</th>
            </tr>
          </thead>
          <tbody>
            {inn.batting.map((b: MatchView) => (
              <tr key={b.player_id} className="border-t border-slate-100">
                <td className={td}>
                  <div className="font-medium">{playerLink(b.player_id, b.name)}</div>
                  <div className="text-xs text-slate-500">{b.out ? b.how_out : "not out"}</div>
                </td>
                <td className={clsx(td, "font-bold")}>{b.runs}</td>
                <td className={td}>{b.balls}</td>
                <td className={td}>{b.fours}</td>
                <td className={td}>{b.sixes}</td>
                <td className={td}>{b.strike_rate.toFixed(2)}</td>
              </tr>
            ))}
            <tr className="border-t border-slate-200 bg-slate-50">
              <td className={td}>
                Extras
                <span className="ml-2 text-xs text-slate-500">
                  (b {inn.extras.byes}, lb {inn.extras.leg_byes}, w {inn.extras.wides}, nb {inn.extras.no_balls})
                </span>
              </td>
              <td className={clsx(td, "font-bold")}>{inn.extras.total}</td>
              <td colSpan={4} />
            </tr>
            <tr className="border-t border-slate-200 font-semibold">
              <td className={td}>Total</td>
              <td className={td}>
                {inn.runs}/{inn.wickets}
              </td>
              <td colSpan={4} className={clsx(td, "font-normal text-slate-500")}>
                {inn.overs} ov · RR {inn.run_rate.toFixed(2)}
              </td>
            </tr>
          </tbody>
        </table>
        {inn.did_not_bat.length > 0 && (
          <p className="border-t border-slate-100 px-3 py-2 text-xs text-slate-600">
            <span className="font-semibold">Did not bat: </span>
            {inn.did_not_bat.map((p: MatchView) => p.name).join(", ")}
          </p>
        )}

        <table className="w-full border-t border-slate-200 text-sm">
          <thead className="bg-slate-50 text-xs text-slate-600">
            <tr>
              <th className={th}>Bowler</th>
              <th className={th}>O</th>
              <th className={th}>M</th>
              <th className={th}>R</th>
              <th className={th}>W</th>
              <th className={th}>Econ</th>
            </tr>
          </thead>
          <tbody>
            {inn.bowling.map((b: MatchView) => (
              <tr key={b.player_id} className="border-t border-slate-100">
                <td className={clsx(td, "font-medium")}>{playerLink(b.player_id, b.name)}</td>
                <td className={td}>{b.overs}</td>
                <td className={td}>{b.maidens}</td>
                <td className={td}>{b.runs}</td>
                <td className={clsx(td, "font-bold")}>{b.wickets}</td>
                <td className={td}>{b.economy.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {inn.fall_of_wickets.length > 0 && (
          <p className="border-t border-slate-200 px-3 py-2 text-xs text-slate-700">
            <span className="font-semibold">Fall of wickets: </span>
            {inn.fall_of_wickets
              .map((f: MatchView) => `${f.runs}-${f.wicket} (${f.name}, ${f.overs} ov)`)
              .join(", ")}
          </p>
        )}
      </div>
    </div>
  );
}

export function OverChips({ balls }: { balls: string[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {balls.map((b, i) => (
        <span
          key={i}
          className={clsx(
            "inline-flex h-7 min-w-7 items-center justify-center rounded-full px-1.5 text-xs font-bold",
            b.includes("W") && !b.includes("Wd") && "bg-red-600 text-white",
            (b === "4" || b === "6") && "bg-amber-400 text-slate-900",
            b.includes("Wd") || b.startsWith("Nb") ? "bg-slate-200 text-slate-700" : "",
            !(b.includes("W") || b === "4" || b === "6" || b.startsWith("Nb")) && "bg-green-100 text-green-900",
          )}
        >
          {b}
        </span>
      ))}
    </div>
  );
}
