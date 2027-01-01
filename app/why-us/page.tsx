import type { Metadata } from "next";
import { Reviews } from "@/components/Reviews";
import { StopLink } from "@/components/SiteFrame";
import { features, featuresConfirmed, reasons, reviews, type Reason } from "@/lib/site";

export const metadata: Metadata = {
  title: "Why us | Five Finger Futsal",
  description: "Why teams play at Five Finger Futsal: quick booking, bright lights, a roof overhead and room for everyone.",
};

const ICONS: Record<Reason["icon"], string> = {
  clock: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M12 7v5l3.5 2",
  light: "M4 5h16l-2 5H6zM8 14l-2 6M12 14v6M16 14l2 6",
  roof: "M2 12l10-8 10 8M5 10v10h14V10",
  seats: "M5 4v9h5V4M14 4v9h5V4M3 13h18M5 13v7M19 13v7",
};

export default function WhyUsPage() {
  // A reason built on a feature goes when the feature does.
  const shown = reasons.filter(({ needs }) => !needs || features.some(({ id }) => id === needs));
  return (
    <main className="why">
      <h1 className="headline">
        <span className="line"><span>Why play</span></span>{" "}
        <span className="line lime"><span>here?</span></span>
      </h1>
      <ul className="reasons rise rise-2">
        {shown.map(({ name, text, icon, stop }) => (
          <li key={name}>
            <svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d={ICONS[icon]} />
            </svg>
            <div>
              <h2>{stop ? <StopLink stop={stop}>{name}</StopLink> : name}</h2>
              <p>{text}</p>
            </div>
            {stop && (
              <svg aria-hidden="true" className="reason-arrow" width="20" height="16" viewBox="0 0 20 16" fill="none" stroke="currentColor" strokeWidth="2.6">
                <path d="M1 8h16M11 2l6 6-6 6" />
              </svg>
            )}
          </li>
        ))}
      </ul>
      {reviews.length > 0 && <Reviews />}
      {!featuresConfirmed && <p className="small rise rise-3">Preview list, still to be confirmed.</p>}
    </main>
  );
}
