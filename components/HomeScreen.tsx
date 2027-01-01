"use client";

import { useEffect, useRef, useState } from "react";
import { CourtCanvas } from "./CourtCanvas";
import { headerStops, siteName, stops, type Stop } from "@/lib/site";

export function HomeScreen() {
  const menu = useRef<HTMLDialogElement>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  // Until the other stops are built, their buttons say so instead of doing nothing.
  const go = (stop: Stop) => {
    menu.current?.close();
    setNotice(stop === "Home" ? "" : stop === "Book" ? "Online booking is coming soon." : `${stop} is coming soon.`);
  };

  return (
    <div className="screen">
      <CourtCanvas />
      <div className="shade" />

      <header className="top">
        <button type="button" className="logo" onClick={() => go("Home")} aria-label={`${siteName}, home`}>
          <svg aria-hidden="true" width="38" height="38" viewBox="0 0 38 38" fill="none">
            <path d="M4 16v18h30V16" stroke="currentColor" strokeWidth="3" />
            <path d="M6 20V11M12.5 20V6M19 20V3M25.5 20V6M32 20V11" stroke="var(--lime)" strokeWidth="4.5" strokeLinecap="round" />
          </svg>
          <span>
            Five Finger
            <br />
            Futsal
          </span>
        </button>

        <nav className="links" aria-label="Main">
          {headerStops.map((stop) => (
            <button key={stop} type="button" onClick={() => go(stop)} aria-current={stop === "Home" ? "page" : undefined}>
              {stop}
            </button>
          ))}
        </nav>

        <div className="top-actions">
          <button type="button" className="button button-small" onClick={() => go("Book")}>
            Book now
          </button>
          <button type="button" className="menu-button" aria-label="Open menu" aria-haspopup="dialog" onClick={() => menu.current?.showModal()}>
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
              <path d="M3 8h18M3 16h12" />
            </svg>
          </button>
        </div>
      </header>

      <main className="hero">
        <p className="label rise">The home of futsal</p>
        <h1 className="headline">
          <span className="line"><span>Your game.</span></span>{" "}
          <span className="line"><span>Your court.</span></span>{" "}
          <span className="line lime"><span>Your moment.</span></span>
        </h1>
        <p className="lead rise rise-2">
          Experience the game at its best. Bring your team, book your slot and make every match count.
        </p>
        <div className="actions rise rise-3">
          <button type="button" className="button" onClick={() => go("Book")}>
            Book your court
          </button>
          <button type="button" className="button button-outline" onClick={() => go("Facilities")}>
            Explore our facility
          </button>
        </div>
      </main>

      <p className="notice" role="status" data-show={notice !== ""}>
        {notice}
      </p>

      <nav className="bottom" aria-label="Court tour">
        <svg className="minimap" aria-hidden="true" width="104" height="60" viewBox="-26 -15 52 30">
          <g fill="none" stroke="currentColor" strokeOpacity=".55" strokeWidth=".7">
            <path d="M-20-10h40v20h-40zM0-10v20M-20-6a6 6 0 0 1 0 12M20-6a6 6 0 0 0 0 12" />
            <circle r="3" />
          </g>
          <path d="M-.7 0l9-4.5v9z" fill="var(--lime)" fillOpacity=".4" />
          <circle cx="-.7" r="1.9" fill="var(--lime)" />
        </svg>
        <div className="stops">
          {stops.map((stop) => (
            <button key={stop} type="button" onClick={() => go(stop)} aria-label={stop} aria-current={stop === "Home" ? "step" : undefined}>
              <span>{stop}</span>
            </button>
          ))}
        </div>
        <button type="button" className="next" onClick={() => go("About Us")}>
          About Us
          <svg aria-hidden="true" width="14" height="18" viewBox="0 0 14 18" fill="none" stroke="var(--lime)" strokeWidth="2.4">
            <path d="M7 1v15M1 10l6 6 6-6" />
          </svg>
        </button>
      </nav>

      <dialog ref={menu} className="menu" aria-label="Menu">
        <button type="button" className="menu-close" onClick={() => menu.current?.close()}>
          Close
        </button>
        <nav aria-label="Mobile">
          {stops.map((stop) => (
            <button key={stop} type="button" onClick={() => go(stop)} aria-current={stop === "Home" ? "page" : undefined}>
              {stop}
            </button>
          ))}
        </nav>
      </dialog>
    </div>
  );
}
