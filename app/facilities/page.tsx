import type { Metadata } from "next";
import { FacilityTour } from "@/components/FacilityTour";
import { featuresConfirmed } from "@/lib/site";

export const metadata: Metadata = {
  title: "Facilities | Five Finger Futsal",
  description: "Walk around the Five Finger Futsal hall in 3D and see what is there, from the turf to the touchline.",
};

export default function FacilitiesPage() {
  return (
    <main className="panel facilities">
      <h1 className="headline">
        <span className="line"><span>Walk the</span></span>{" "}
        <span className="line lime"><span>building.</span></span>
      </h1>
      <FacilityTour />
      {!featuresConfirmed && <p className="small rise rise-3">Preview list, still to be confirmed.</p>}
    </main>
  );
}
