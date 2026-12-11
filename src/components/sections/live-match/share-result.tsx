"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

type ShareResultProps = {
  code: string;
  title: string;
  result: string;
};

/**
 * On a phone this opens the share sheet with the result card as a picture, so it lands in a
 * WhatsApp chat as an image. Browsers that cannot share files get the link (WhatsApp shows the
 * card as the link preview), and "Save image" always downloads the picture.
 */
export function ShareResult({ code, title, result }: ShareResultProps) {
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const imagePath = `/m/${code}/opengraph-image`;

  const share = async () => {
    setBusy(true);
    setNote(null);
    const link = `${window.location.origin}/m/${code}`;
    const text = `${title}: ${result}`;
    try {
      const blob = await (await fetch(imagePath)).blob();
      const file = new File([blob], `${code}-result.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title, text: `${text} ${link}` });
      } else if (navigator.share) {
        await navigator.share({ title, text, url: link });
      } else {
        window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${link}`)}`, "_blank", "noopener");
      }
    } catch (error) {
      // closing the share sheet is not an error
      if (!(error instanceof DOMException && error.name === "AbortError")) setNote("Could not share. Try Save image.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-2 border-t border-dashed border-border pt-4">
      <div className="grid gap-2 sm:grid-cols-2">
        <Button type="button" onClick={share} disabled={busy}>
          {busy ? "Preparing..." : "Share result"}
        </Button>
        <a
          href={imagePath}
          download={`${code}-result.png`}
          className="inline-flex min-h-11 items-center justify-center rounded-md border border-border-strong px-4 py-2 text-[0.95rem] font-semibold transition hover:border-accent"
        >
          Save image
        </a>
      </div>
      {note ? (
        <p role="status" className="text-center text-sm text-danger">
          {note}
        </p>
      ) : null}
    </div>
  );
}
