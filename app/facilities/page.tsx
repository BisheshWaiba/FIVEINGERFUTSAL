import type { Metadata } from "next";
import { features, featuresConfirmed } from "@/lib/site";

export const metadata: Metadata = {
  title: "Facilities | Five Finger Futsal",
  description: "See what is at Five Finger Futsal, from the turf and the floodlights to everything around the court.",
};

export default function FacilitiesPage() {
  return (
    <main className="panel facilities">
      <h1 className="headline">
        <span className="line"><span>Step</span></span>{" "}
        <span className="line lime"><span>inside.</span></span>
      </h1>
      <ul className="features rise rise-2">
        {features.map(({ id, name, text }) => (
          <li key={id}>
            <h2>{name}</h2>
            <p>{text}</p>
          </li>
        ))}
      </ul>
      {!featuresConfirmed && <p className="small rise rise-3">Preview list, still to be confirmed.</p>}
    </main>
  );
}
