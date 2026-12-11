import { ImageResponse } from "next/og";
import { BrandMark } from "@/components/ui/brand-mark";

// App icons for the install manifest (and the source for favicon.ico): /pwa-icon/192 and /pwa-icon/512.
const SIZES = new Set([48, 96, 192, 512]);

export async function GET(_request: Request, { params }: { params: Promise<{ size: string }> }) {
  const size = Number((await params).size);
  if (!SIZES.has(size)) return new Response("Not found", { status: 404 });

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#0b2a17" }}>
        <BrandMark size={size} radius={0} />
      </div>
    ),
    { width: size, height: size, headers: { "Cache-Control": "public, max-age=86400, immutable" } },
  );
}
