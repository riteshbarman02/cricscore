import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { BrandMark } from "@/components/ui/brand-mark";
import { siteName, siteTagline } from "@/lib/site";

// The preview shown when the site's home page (or any page without its own image) is shared.
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Cricket Champs: live cricket scores, weekly teams and player stats";

const fontFile = (name: string) => readFile(join(process.cwd(), "src", "assets", "fonts", name));

export default async function Image() {
  const [serif, sans, mono] = await Promise.all([
    fontFile("instrument-serif-latin-400-normal.woff"),
    fontFile("inter-latin-400-normal.woff"),
    fontFile("jetbrains-mono-latin-500-normal.woff"),
  ]);

  const chip = (label: string) => (
    <div
      key={label}
      style={{ display: "flex", fontFamily: "Mono", fontSize: 22, letterSpacing: 2.4, textTransform: "uppercase", color: "#d4ecd8", padding: "10px 22px", borderRadius: 999, background: "rgba(255,255,255,0.1)", border: "1.5px solid rgba(255,255,255,0.28)" }}
    >
      {label}
    </div>
  );

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          position: "relative",
          width: "100%",
          height: "100%",
          alignItems: "center",
          justifyContent: "center",
          background: "radial-gradient(circle at 15% 0%, #1f6a3a, #0b2316 55%), #061209",
        }}
      >
        <div style={{ display: "flex", position: "absolute", top: -140, right: -80, width: 520, height: 520, borderRadius: 999, background: "rgba(46,125,50,0.32)" }} />
        <div style={{ display: "flex", position: "absolute", bottom: -200, left: 360, width: 520, height: 520, borderRadius: 999, background: "rgba(102,187,106,0.14)" }} />

        <div
          style={{
            display: "flex",
            alignItems: "center",
            padding: "56px 72px",
            borderRadius: 56,
            background: "rgba(255,255,255,0.1)",
            border: "2px solid rgba(255,255,255,0.26)",
          }}
        >
          <BrandMark size={250} />
          <div style={{ display: "flex", flexDirection: "column", marginLeft: 56 }}>
            <div style={{ display: "flex", fontFamily: "Serif", fontSize: 112, lineHeight: 1, color: "#f1f8f2" }}>{siteName}</div>
            <div style={{ display: "flex", fontFamily: "Sans", fontSize: 28, color: "#a8c5ae", marginTop: 18, maxWidth: 760 }}>{siteTagline}</div>
            <div style={{ display: "flex", gap: 14, marginTop: 30 }}>
              {["Live score", "Teams", "Stats"].map(chip)}
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Serif", data: serif, weight: 400, style: "normal" },
        { name: "Sans", data: sans, weight: 400, style: "normal" },
        { name: "Mono", data: mono, weight: 500, style: "normal" },
      ],
    },
  );
}
