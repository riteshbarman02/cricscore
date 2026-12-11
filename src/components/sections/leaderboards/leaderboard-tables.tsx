import { InfoCard } from "@/components/ui/info-card";
import { RangeFilter } from "@/components/ui/range-filter";
import { buildBoards, minimums } from "@/lib/leaderboards";
import { aggregate } from "@/lib/stats";
import { loadStatsData } from "@/lib/stats-load";
import { filterByRange, parseRange, rangeOptions } from "@/lib/stats-range";
import { LeaderboardCard } from "./leaderboard-card";

export async function LeaderboardTables({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const range = parseRange((await searchParams).range);
  const { matches, players } = await loadStatsData();
  const counted = filterByRange(matches, range, new Date());
  const boards = buildBoards([...aggregate(counted).values()]);
  const names = Object.fromEntries(Object.values(players).map((p) => [p.id, p.name]));
  const photos = Object.fromEntries(Object.values(players).map((p) => [p.id, p.photoUrl]));
  const label = rangeOptions.find((option) => option.id === range)?.label ?? "All time";

  return (
    <div className="grid gap-5">
      <div className="grid gap-2">
        <RangeFilter path="/leaderboards" current={range} />
        <p className="font-mono text-xs uppercase tracking-[0.12em] text-faint">
          {label} · {counted.length} match{counted.length === 1 ? "" : "es"}
        </p>
      </div>

      {counted.length === 0 ? (
        <InfoCard title="Nothing to rank yet">Leaderboards fill up as matches finish. {matches.length > 0 ? "Try a longer period." : ""}</InfoCard>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <LeaderboardCard title="Most runs" badge={{ text: "Orange cap", tone: "amber" }} rows={boards.runs} names={names} photos={photos} />
          <LeaderboardCard title="Most wickets" badge={{ text: "Purple cap", tone: "red" }} rows={boards.wickets} names={names} photos={photos} />
          <LeaderboardCard title="MVP" rows={boards.mvp} names={names} photos={photos} note="Batting, bowling and fielding points" />
          <LeaderboardCard title="Player of the Match" rows={boards.potm} names={names} photos={photos} />
          <LeaderboardCard title="Most sixes" rows={boards.sixes} names={names} photos={photos} />
          <LeaderboardCard title="Most fours" rows={boards.fours} names={names} photos={photos} />
          <LeaderboardCard title="Highest score" rows={boards.highest} names={names} photos={photos} />
          <LeaderboardCard title="Best bowling" rows={boards.bestBowling} names={names} photos={photos} />
          <LeaderboardCard title="Best strike rate" rows={boards.strikeRate} names={names} photos={photos} note={`Faced at least ${minimums.strikeRateBalls} balls`} />
          <LeaderboardCard title="Best economy" rows={boards.economy} names={names} photos={photos} note={`Bowled at least ${minimums.economyBalls / 6} overs`} />
          <LeaderboardCard title="Win % when playing" rows={boards.winRate} names={names} photos={photos} note={`At least ${minimums.winRateMatches} matches`} />
        </div>
      )}
    </div>
  );
}
