"use client";

import { useEffect, useRef, useState } from "react";

/** The live 3D court. Falls back to a still image without WebGL or when the visitor is saving data. */
export function CourtCanvas() {
  const host = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "live" | "still">("loading");

  useEffect(() => {
    const el = host.current!;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) {
      setState("still");
      return;
    }

    let cancelled = false;
    let destroy: (() => void) | undefined;
    const canvas = document.createElement("canvas");

    import("@/lib/court/scene")
      .then(({ createCourt }) => {
        if (cancelled) return;
        el.append(canvas);
        destroy = createCourt(canvas, { onReady: () => setState("live"), onLost: () => setState("still") });
      })
      .catch((error) => {
        console.error("3D court could not start", error);
        canvas.remove();
        if (!cancelled) setState("still");
      });

    return () => {
      cancelled = true;
      destroy?.();
      canvas.remove();
    };
  }, []);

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
