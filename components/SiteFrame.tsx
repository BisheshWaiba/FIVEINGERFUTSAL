"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Court, View } from "@/lib/court/scene";
import { headerStops, siteName, stopHref, stops, type StopName } from "@/lib/site";
import { CourtCanvas } from "./CourtCanvas";

type FrameValue = {
  court: Court | null;
  /** Sits exactly over the court, for labels the court keeps in place. */
  labelLayer: HTMLElement | null;
  notify: (message: string) => void;
};

/** Where the camera goes for each page. */
const VIEWS: Record<string, View> = { "/about": "about", "/facilities": "facilities", "/pricing": "pricing", "/book": "book", "/gallery": "gallery", "/why-us": "why", "/contact": "contact" };

const Frame = createContext<FrameValue>({ court: null, labelLayer: null, notify: () => {} });

/** The live 3D court (null while it loads and on devices that can't run it) and the layer for its labels. */
export const useCourt = () => useContext(Frame);

type StopLinkProps = { stop: StopName; className?: string; children?: ReactNode; current?: "page" | "step"; label?: string };

/** Goes to a stop. */
export function StopLink({ stop, className, children = stop, current, label }: StopLinkProps) {
  return (
    <Link href={stopHref(stop)} className={className} aria-current={current} aria-label={label}>
      {children}
    </Link>
  );
}

type OutsideLinkProps = { href: string; missing: string; className?: string; children: ReactNode };

/** Opens WhatsApp, a call or a map. While `href` is empty, says what is missing instead of doing nothing. */
export function OutsideLink({ href, missing, className, children }: OutsideLinkProps) {
  const { notify } = useContext(Frame);
  if (!href) return <button type="button" className={className} onClick={() => notify(missing)}>{children}</button>;
  const newTab = href.startsWith("http") ? { target: "_blank", rel: "noopener" } : {};
  return <a href={href} className={className} {...newTab}>{children}</a>;
}

/** Everything that stays on screen between stops: the court, header, bottom bar and menu. */
export function SiteFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const view = VIEWS[pathname] ?? "home";
  const menu = useRef<HTMLDialogElement>(null);
  const [court, setCourt] = useState<Court | null>(null);
  const [labelLayer, setLabelLayer] = useState<HTMLElement | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => court?.goTo(view), [court, view]);

  useEffect(() => {
    setNotice("");
    menu.current?.close();
  }, [pathname]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const isCurrent = (name: StopName) => stopHref(name) === pathname;
  const index = stops.findIndex((stop) => isCurrent(stop.name));
  const next = stops.at(index + 1);

  return (
    <Frame value={{ court, labelLayer, notify: setNotice }}>
      <div className="screen" data-view={view}>
        <CourtCanvas view={view} onCourt={setCourt} />
        <div className="shade" />
        <div ref={setLabelLayer} className="court-labels" aria-hidden="true" />

        <header className="top">
          <Link href="/" className="logo" aria-label={`${siteName}, home`}>
            <svg aria-hidden="true" width="38" height="38" viewBox="0 0 38 38" fill="none">
              <path d="M4 16v18h30V16" stroke="currentColor" strokeWidth="3" />
              <path d="M6 20V11M12.5 20V6M19 20V3M25.5 20V6M32 20V11" stroke="var(--lime)" strokeWidth="4.5" strokeLinecap="round" />
            </svg>
            <span>
              Five Finger
              <br />
              Futsal
            </span>
          </Link>

          <nav className="links" aria-label="Main">
            {headerStops.map((name) => (
              <StopLink key={name} stop={name} current={isCurrent(name) ? "page" : undefined} />
            ))}
          </nav>

          <div className="top-actions">
            <StopLink stop="Book" className="button button-small">
              Book now
            </StopLink>
            <button type="button" className="menu-button" aria-label="Open menu" aria-haspopup="dialog" onClick={() => menu.current?.showModal()}>
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                <path d="M3 8h18M3 16h12" />
              </svg>
            </button>
          </div>
        </header>

        {children}

        <p className="notice" role="status" data-show={notice !== ""}>
          {notice}
        </p>

        <nav className="bottom" aria-label="Court tour">
          <svg className="minimap" aria-hidden="true" width="104" height="60" viewBox="-26 -15 52 30">
            <g fill="none" stroke="currentColor" strokeOpacity=".55" strokeWidth=".7">
              <path d="M-20-10h40v20h-40zM0-10v20M-20-6a6 6 0 0 1 0 12M20-6a6 6 0 0 0 0 12" />
              <circle r="3" />
            </g>
            <g className="marker">
              <path d="M0 0l9-4.5v9z" fill="var(--lime)" fillOpacity=".4" />
              <circle r="1.9" fill="var(--lime)" />
            </g>
          </svg>
          <div className="stops">
            {stops.map(({ name }, i) => (
              <div key={name} data-passed={i <= index}>
                <StopLink stop={name} label={name} current={isCurrent(name) ? "step" : undefined}>
                  <span>{name}</span>
                </StopLink>
              </div>
            ))}
          </div>
          <StopLink stop={next?.name ?? "Home"} className="next">
            {next?.name ?? "Back to kick-off"}
            <svg aria-hidden="true" width="14" height="18" viewBox="0 0 14 18" fill="none" stroke="var(--lime)" strokeWidth="2.4">
              <path d={next ? "M7 1v15M1 10l6 6 6-6" : "M7 17V2M1 8l6-6 6 6"} />
            </svg>
          </StopLink>
        </nav>

        <dialog ref={menu} className="menu" aria-label="Menu" onClick={(event) => (event.target as Element).closest("nav a, nav button") && menu.current?.close()}>
          <button type="button" className="menu-close" onClick={() => menu.current?.close()}>
            Close
          </button>
          <nav aria-label="Mobile">
            {stops.map(({ name }) => (
              <StopLink key={name} stop={name} current={isCurrent(name) ? "page" : undefined} />
            ))}
          </nav>
        </dialog>
      </div>
    </Frame>
  );
}
