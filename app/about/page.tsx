import type { Metadata } from "next";
import { StopLink } from "@/components/SiteFrame";
import { formatTime } from "@/lib/booking";
import { about, facility } from "@/lib/site";

export const metadata: Metadata = {
  title: "About us | Five Finger Futsal",
  description: "More than just a game. Get to know Five Finger Futsal: the court, the hall and the people who play here.",
};

export default function AboutPage() {
  const facts = [...about.facts, { label: "Open daily", value: `${formatTime(facility.opens * 60)} to ${formatTime(facility.closes * 60)}` }];
  return (
    <main className="panel about">
      <h1 className="headline">
        <span className="line"><span>More than</span></span>{" "}
        <span className="line lime"><span>just a game.</span></span>
      </h1>
      <p className="lead rise">{about.intro}</p>
      {about.story && <p className="rise">{about.story}</p>}
      <dl className="facts rise rise-2">
        {facts.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd className={value ? undefined : "unknown"}>{value || "To be confirmed"}</dd>
          </div>
        ))}
      </dl>
      <div className="actions rise rise-3">
        <StopLink stop="Facilities" className="button button-outline">Explore our facility</StopLink>
      </div>
      {facts.some(({ value }) => !value) && <p className="small rise rise-3">Preview details, still to be confirmed.</p>}
    </main>
  );
}
