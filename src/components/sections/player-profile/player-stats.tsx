import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";
import { InfoCard } from "@/components/ui/info-card";
import { RangeFilter } from "@/components/ui/range-filter";
import { StatTile } from "@/components/ui/stat-tile";
import { aggregate, formatOversFromBalls } from "@/lib/stats";
import { loadStatsData } from "@/lib/stats-load";
import { filterByRange, parseRange } from "@/lib/stats-range";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const dash = (value: number | null, places = 1) => (value === null ? "-" : value.toFixed(places));

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="frame grid gap-3 p-4">
      <h2 className="font-serif text-2xl leading-tight">{title}</h2>
      {children}
    </section>
  );
}

const grid = "grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4";

export async function PlayerStats({ params, searchParams }: Props) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) notFound();

  const range = parseRange((await searchParams).range);
  const { matches, players } = await loadStatsData();
  const player = players[id];
  if (!player) notFound();

  const totals = aggregate(filterByRange(matches, range, new Date())).get(id);
  const { batting, bowling, fielding } = totals ?? aggregate([]).get(id) ?? { batting: null, bowling: null, fielding: null };

  return (
    <div className="grid gap-5">
      <div className="flex items-center gap-4">
        <Avatar src={player.photoUrl} name={player.name} size={92} className="ring-2 ring-white/30" />
        <div className="grid min-w-0 gap-1.5">
          <span className="kicker">{player.role}</span>
          <h1 className="display-title-sm truncate">{player.name}</h1>
          <p className="text-sm text-muted">
            Rating {player.rating}
            {player.isActive ? "" : " · archived"}
          </p>
        </div>
      </div>

      <RangeFilter path={`/players/${id}`} current={range} />

      {!totals || !batting || !bowling || !fielding ? (
        <InfoCard title="No finished matches">{player.name} has no finished matches in this period yet.</InfoCard>
      ) : (
        <>
          <div className={grid}>
            <StatTile label="Matches" value={totals.matches} hint={`${totals.wins} win${totals.wins === 1 ? "" : "s"}`} />
            <StatTile label="Runs" value={batting.runs} />
            <StatTile label="Wickets" value={bowling.wickets} />
            <StatTile label="MVP points" value={Math.round(totals.mvp)} />
            <StatTile label="Player of the Match" value={totals.potm} />
            <StatTile label="Win % when playing" value={`${Math.round((totals.wins / totals.matches) * 100)}%`} />
          </div>

          <Group title="Batting">
            {batting.innings === 0 ? (
              <p className="text-sm text-muted">Has not batted yet.</p>
            ) : (
              <div className={grid}>
                <StatTile label="Innings" value={batting.innings} />
                <StatTile label="Runs" value={batting.runs} hint={`off ${batting.balls} balls`} />
                <StatTile label="High score" value={batting.highest ? `${batting.highest.runs}${batting.highest.notOut ? "*" : ""}` : "-"} hint={batting.highest ? `off ${batting.highest.balls} balls` : undefined} />
                <StatTile label="Average" value={dash(batting.average)} hint={batting.average === null ? "never out" : undefined} />
                <StatTile label="Strike rate" value={dash(batting.strikeRate)} />
                <StatTile label="50s" value={batting.fifties} />
                <StatTile label="30s" value={batting.thirties} />
                <StatTile label="Fours" value={batting.fours} />
                <StatTile label="Sixes" value={batting.sixes} />
                <StatTile label="Ducks" value={batting.ducks} />
                <StatTile label="Not outs" value={batting.notOuts} />
              </div>
            )}
          </Group>

          <Group title="Bowling">
            {bowling.innings === 0 ? (
              <p className="text-sm text-muted">Has not bowled yet.</p>
            ) : (
              <div className={grid}>
                <StatTile label="Overs" value={formatOversFromBalls(bowling.balls)} />
                <StatTile label="Wickets" value={bowling.wickets} hint={`${bowling.runs} runs conceded`} />
                <StatTile label="Best" value={bowling.best ? `${bowling.best.wickets}/${bowling.best.runs}` : "-"} />
                <StatTile label="Economy" value={dash(bowling.economy, 2)} />
                <StatTile label="Average" value={dash(bowling.average)} />
                <StatTile label="Strike rate" value={dash(bowling.strikeRate)} hint={bowling.strikeRate === null ? undefined : "balls per wicket"} />
                <StatTile label="Maidens" value={bowling.maidens} />
                <StatTile label="3-wicket hauls" value={bowling.threeFers} />
              </div>
            )}
          </Group>

          <Group title="Fielding">
            <div className="grid grid-cols-3 gap-2">
              <StatTile label="Catches" value={fielding.catches} />
              <StatTile label="Run-outs" value={fielding.runOuts} />
              <StatTile label="Stumpings" value={fielding.stumpings} />
            </div>
          </Group>

          <Group title="Recent form">
            <div className="grid gap-3">
              <div>
                <p className="mb-1.5 font-mono text-[0.65rem] uppercase tracking-[0.12em] text-faint">Batting, last 5 innings</p>
                {totals.form.batting.length === 0 ? (
                  <p className="text-sm text-muted">None yet.</p>
                ) : (
                  <ul className="flex flex-wrap gap-2">
                    {totals.form.batting.map((innings, index) => (
                      <li key={index} className="chip !text-sm !text-foreground" title={`${innings.runs} off ${innings.balls} balls`}>
                        {innings.runs}
                        {innings.notOut ? "*" : ""}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <p className="mb-1.5 font-mono text-[0.65rem] uppercase tracking-[0.12em] text-faint">Bowling, last 5 innings</p>
                {totals.form.bowling.length === 0 ? (
                  <p className="text-sm text-muted">None yet.</p>
                ) : (
                  <ul className="flex flex-wrap gap-2">
                    {totals.form.bowling.map((innings, index) => (
                      <li key={index} className="chip !text-sm !text-foreground">
                        {innings.wickets}/{innings.runs}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </Group>
        </>
      )}
    </div>
  );
}
