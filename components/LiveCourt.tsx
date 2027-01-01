"use client";

import { useEffect, useRef } from "react";
import { createCourt, type Court, type View } from "@/lib/court/scene";
import { facility, features } from "@/lib/site";

type Props = { view: View; onCourt: (court: Court | null) => void; onState: (live: boolean) => void };

/** Runs the 3D court. Kept apart from CourtCanvas so its code is a separate file that downloads alongside the page. */
export default function LiveCourt({ view, onCourt, onState }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const firstView = useRef(view);

  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) return;

    let cancelled = false;
    let court: Court | undefined;
    const canvas = document.createElement("canvas");
    const fallBack = () => {
      if (cancelled) return;
      onCourt(null);
      onState(false);
    };

    // Building the court keeps the browser busy, so let the picture appear first. The signs in the hall are drawn with the site font, so wait for that too.
    const picture = host.current!.parentElement?.querySelector("img")?.decode().catch(() => {});
    Promise.all([picture, document.fonts.ready])
      .then(() => new Promise((painted) => requestAnimationFrame(() => setTimeout(painted))))
      .then(() => {
        if (cancelled) return;
        host.current!.append(canvas);
        court = createCourt(canvas, {
          view: firstView.current,
          hours: facility.closes - facility.opens,
          features: features.map((feature) => feature.id),
          onReady: () => onState(true),
          onLost: fallBack,
        });
        onCourt(court);
      })
      .catch((error) => {
        console.error("3D court could not start", error);
        canvas.remove();
        fallBack();
      });

    return () => {
      cancelled = true;
      onCourt(null);
      court?.destroy();
      canvas.remove();
    };
  }, [onCourt, onState]);

  return <div ref={host} className="court-canvas" />;
}
