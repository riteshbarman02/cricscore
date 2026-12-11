import { Suspense } from "react";
import { LiveBanner } from "@/components/sections/home/live-banner";
import { HeroIllustration } from "@/components/ui/hero-illustration";

// Fades the picture out on every side, so it melts into the page instead of ending in a hard edge.
const fade = "linear-gradient(to bottom, transparent 0%, #000 16%, #000 68%, transparent 100%)";
const fadeSides = "linear-gradient(to right, transparent 0%, #000 12%, #000 88%, transparent 100%)";

/**
 * The picture behind "Match centre": a floodlit cricket ground. It sits under the floating header and
 * dissolves at its edges, and the scoreboard cards overlap its lower part.
 */
function HeroBackdrop() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute -inset-x-4 -top-16 -z-10 h-[21rem] overflow-hidden"
      style={{
        maskImage: `${fade}, ${fadeSides}`,
        maskComposite: "intersect",
        WebkitMaskImage: `${fade}, ${fadeSides}`,
        WebkitMaskComposite: "source-in",
      }}
    >
      <HeroIllustration className="mx-auto h-full w-full max-w-[1500px]" />
      {/* a soft shade keeps the title readable over the lit ground */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#061209]/50 via-transparent to-[#061209]/25" />
    </div>
  );
}

export function HomePage() {
  return (
    <div className="relative">
      <HeroBackdrop />
      {/* the title block is tall on purpose: it leaves room for the picture before the cards start */}
      <div className="grid min-h-[10.5rem] content-start gap-1 pt-1 sm:min-h-[11.5rem]">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[var(--primary-strong)]">Live cricket</p>
        <h1 className="display-title">Match centre</h1>
      </div>
      <div className="-mt-6 sm:-mt-8">
        <Suspense fallback={<p className="text-sm text-muted">Loading matches...</p>}>
          <LiveBanner />
        </Suspense>
      </div>
    </div>
  );
}
