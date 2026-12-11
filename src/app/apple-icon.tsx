import { ImageResponse } from "next/og";
import { BrandMark } from "@/components/ui/brand-mark";

// The icon iPhones use when the site is added to the home screen.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#0b2a17" }}>
        <BrandMark size={180} radius={0} />
      </div>
    ),
    size,
  );
}
