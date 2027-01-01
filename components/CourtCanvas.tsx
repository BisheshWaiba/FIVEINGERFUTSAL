"use client";

import { useEffect, useRef, useState } from "react";
import type { Court, View } from "@/lib/court/scene";
import { facility, features } from "@/lib/site";

type Props = { view: View; onCourt: (court: Court | null) => void };

/** The live 3D court. Falls back to a still image without WebGL or when the visitor is saving data. */
export function CourtCanvas({ view, onCourt }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const firstView = useRef(view);
  const [state, setState] = useState<"loading" | "live" | "still">("loading");

  useEffect(() => {
    const el = host.current!;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) {
      setState("still");
      return;
    }

    let cancelled = false;
    let court: Court | undefined;
    const canvas = document.createElement("canvas");
    const fallBack = () => {
      if (cancelled) return;
      onCourt(null);
      setState("still");
    };

    // The signs in the hall are drawn with the site font, so wait for it.
    Promise.all([import("@/lib/court/scene"), document.fonts.ready])
      .then(([{ createCourt }]) => {
        if (cancelled) return;
        el.append(canvas);
        court = createCourt(canvas, {
          view: firstView.current,
          hours: facility.closes - facility.opens,
          features: features.map((feature) => feature.id),
          onReady: () => setState("live"),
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
  }, [onCourt]);

  return (
    <div className="court" data-state={state} aria-hidden="true">
      <div ref={host} className="court-canvas" />
      {state === "still" && (
        <picture>
          <source media="(max-width: 819px), (max-aspect-ratio: 1/1)" srcSet="/court-phone.jpg" />
          <img src="/court.jpg" alt="" />
        </picture>
      )}
    </div>
  );
}
