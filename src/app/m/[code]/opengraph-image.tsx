import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { loadLiveSnapshot } from "@/lib/live";
import { isMatchCode } from "@/lib/match-code";
import { buildResultCard, type CardTeam, type ResultCard } from "@/lib/result-card";
import { siteName, siteUrl } from "@/lib/site";

// Next serves this at /m/<code>/opengraph-image and adds it to the page's link-preview tags,
// so sharing a match link in WhatsApp shows the card automatically.
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Match result card";

// Fonts are read from disk (Node's fetch cannot open a local file URL). The literal paths let the
// deployment tracer include these files.
const fontFile = (name: string) => readFile(join(process.cwd(), "src", "assets", "fonts", name));

const loadFonts = () =>
  Promise.all([
    fontFile("instrument-serif-latin-400-normal.woff"),
    fontFile("inter-latin-400-normal.woff"),
    fontFile("inter-latin-600-normal.woff"),
    fontFile("jetbrains-mono-latin-500-normal.woff"),
  ]).then(([serif, regular, semibold, mono]) => [
    { name: "Serif", data: serif, weight: 400 as const, style: "normal" as const },
    { name: "Sans", data: regular, weight: 400 as const, style: "normal" as const },
    { name: "Sans", data: semibold, weight: 600 as const, style: "normal" as const },
    { name: "Mono", data: mono, weight: 500 as const, style: "normal" as const },
  ]);

// the Eigen theme's palette
const ink = { fg: "#f1f8f2", muted: "#a8c5ae", faint: "#6f927a", line: "rgba(190,230,200,0.4)", cyan: "#81c784", amber: "#f6b04a" };

const mono = (size: number, color: string, extra: Record<string, string | number> = {}) => ({
  display: "flex",
  fontFamily: "Mono",
  fontSize: size,
  color,
  letterSpacing: 2.4,
  textTransform: "uppercase" as const,
  ...extra,
});

function TeamBlock({ team }: { team: CardTeam }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, alignItems: "center" }}>
      <div style={{ display: "flex", width: 72, height: 6, borderRadius: 3, background: team.color, opacity: team.score ? 1 : 0.4 }} />
      <div style={{ display: "flex", marginTop: 14, fontFamily: "Serif", fontSize: 50, color: ink.fg, lineHeight: 1.05, maxWidth: 440, textAlign: "center" }}>{team.name}</div>
      {team.score ? (
        <div style={{ display: "flex", alignItems: "baseline", marginTop: 8 }}>
          <div style={{ display: "flex", fontFamily: "Sans", fontWeight: 600, fontSize: 82, color: ink.fg, lineHeight: 1 }}>{team.score}</div>
          <div style={{ display: "flex", marginLeft: 14, fontFamily: "Mono", fontSize: 24, color: ink.faint }}>{team.overs} ov</div>
        </div>
      ) : (
        <div style={mono(22, ink.faint, { marginTop: 26 })}>yet to bat</div>
      )}
    </div>
  );
}

function Column({ team }: { team: CardTeam }) {
  const rows = [
    { label: "Batting", lines: team.batters },
    { label: "Bowling", lines: team.bowlers },
  ].filter((row) => row.lines.length > 0);

  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, paddingLeft: 16, borderLeft: `2px solid ${team.color}` }}>
      {rows.length === 0 ? <div style={mono(15, ink.faint)}>{team.name}</div> : null}
      {rows.map((row) => (
        <div key={row.label} style={{ display: "flex", flexDirection: "column", marginBottom: 8 }}>
          <div style={mono(14, ink.faint)}>{`${team.name} ${row.label}`}</div>
          {row.lines.map((line) => (
            <div key={line} style={{ display: "flex", fontFamily: "Sans", fontSize: 24, color: ink.fg, marginTop: 3, maxWidth: 500 }}>
              {line}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function Card({ card }: { card: ResultCard }) {
  const finished = card.status === "result";
  const host = siteUrl.replace(/^https?:\/\//, "");
  return (
    <div
      style={{
        display: "flex",
        position: "relative",
        width: "100%",
        height: "100%",
        background: "radial-gradient(circle at 75% 0%, #1f6a3a, #0b2316 55%, #061209)",
        fontFamily: "Sans",
      }}
    >
      {/* blueprint grid */}
      {Array.from({ length: 8 }, (_, i) => (
        <div key={`v${i}`} style={{ display: "flex", position: "absolute", top: 0, bottom: 0, left: i * 160, width: 1, background: "rgba(130,210,150,0.07)" }} />
      ))}
      {Array.from({ length: 4 }, (_, i) => (
        <div key={`h${i}`} style={{ display: "flex", position: "absolute", left: 0, right: 0, top: i * 160, height: 1, background: "rgba(130,210,150,0.07)" }} />
      ))}
      <div style={{ display: "flex", position: "absolute", top: 22, left: 22, right: 22, bottom: 22, border: `2px dashed ${ink.line}`, borderRadius: 8 }} />

      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: "48px 60px 44px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={mono(20, ink.muted)}>{card.kicker}</div>
          <div style={mono(20, finished ? ink.amber : ink.cyan, { border: `2px solid ${finished ? ink.amber : ink.cyan}`, borderRadius: 6, padding: "4px 14px" })}>{card.statusLabel}</div>
        </div>

        <div style={{ display: "flex", alignItems: "flex-start", marginTop: 6 }}>
          <TeamBlock team={card.teams[0]} />
          <div style={mono(22, ink.faint, { paddingTop: 70 })}>vs</div>
          <TeamBlock team={card.teams[1]} />
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ display: "flex", textAlign: "center", fontFamily: "Serif", fontSize: card.headline.length > 44 ? 38 : 46, lineHeight: 1.1, color: finished ? ink.cyan : ink.fg, maxWidth: 1040, justifyContent: "center" }}>
            {card.headline}
          </div>
          {card.potm ? <div style={mono(20, ink.amber, { marginTop: 10 })}>{`Player of the match · ${card.potm}`}</div> : null}
        </div>

        <div style={{ display: "flex", gap: 36 }}>
          <Column team={card.teams[0]} />
          <Column team={card.teams[1]} />
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10 }}>
          <div style={mono(15, ink.faint)}>{siteName}</div>
          <div style={mono(15, ink.faint, { textTransform: "none" })}>{`${host}/m/${card.code}`}</div>
        </div>
      </div>
    </div>
  );
}

function Missing() {
  return (
    <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", flexDirection: "column", background: "#0b2316", fontFamily: "Serif", color: ink.fg }}>
      <div style={{ display: "flex", fontSize: 72 }}>{siteName}</div>
      <div style={mono(24, ink.muted, { marginTop: 18 })}>Match not found</div>
    </div>
  );
}

export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const [snapshot, fonts] = await Promise.all([isMatchCode(code) ? loadLiveSnapshot(code) : Promise.resolve(null), loadFonts()]);
  const card = snapshot ? buildResultCard(snapshot) : null;

  // a finished match never changes (unless the scorer undoes a ball), so it can be cached for longer
  const cache = card?.status === "result" ? "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400" : "public, max-age=15, s-maxage=15, stale-while-revalidate=60";

  return new ImageResponse(card ? <Card card={card} /> : <Missing />, { ...size, fonts, headers: { "Cache-Control": cache } });
}
