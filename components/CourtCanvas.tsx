"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Court, View } from "@/lib/court/scene";

type Props = { view: View; onCourt: (court: Court | null) => void };

/** If the 3D code can't be downloaded, the picture simply stays. */
const LiveCourt = dynamic(() => import("./LiveCourt").catch(() => ({ default: () => <div className="court-canvas" /> })));

/** A picture of the court that is there at once, with the live 3D court fading in over it. Without WebGL, or when the visitor is saving data, the picture stays. */
export function CourtCanvas({ view, onCourt }: Props) {
  const latestView = useRef(view);
  /** The stop where the 3D took over. Its picture is kept, so later stops don't download theirs. */
  const [liveFrom, setLiveFrom] = useState<View | null>(null);
  const picture = liveFrom ?? view;

  useEffect(() => {
    latestView.current = view;
  }, [view]);

  const onState = useCallback((live: boolean) => setLiveFrom(live ? latestView.current : null), []);

  return (
    <div className="court" data-state={liveFrom ? "live" : "still"} aria-hidden="true">
      <picture>
        <source media="(max-width: 819px), (max-aspect-ratio: 1/1)" srcSet={`/court/${picture}-phone.webp`} />
        <img src={`/court/${picture}.webp`} alt="" data-view={picture} fetchPriority="high" />
      </picture>
      <LiveCourt view={view} onCourt={onCourt} onState={onState} />
    </div>
  );
}
