import type { Metadata } from "next";
import { BookPackage } from "@/components/BookPackage";
import { packages } from "@/lib/site";

export const metadata: Metadata = {
  title: "Pricing | Five Finger Futsal",
  description: "Court packages at Five Finger Futsal. Pick the one that suits your game and go straight to booking.",
};

export default function PricingPage() {
  return (
    <main className="panel pricing">
      <h1 className="headline">
        <span className="line"><span>Pick a game.</span></span>{" "}
        <span className="line lime"><span>Take the shot.</span></span>
      </h1>
      <ul className="packages rise rise-2">
        {packages.map(({ name, minutes, hours, text, price }) => (
          <li key={name}>
            <div>
              <h2>{name}</h2>
              <p>{minutes} min, {hours}</p>
              <p className="package-text">{text}</p>
            </div>
            <div>
              <p className={price ? "price" : "small"}>{price || "Price to be confirmed"}</p>
              <BookPackage name={name} minutes={minutes} />
            </div>
          </li>
        ))}
      </ul>
      {packages.some(({ price }) => !price) && <p className="small rise rise-3">Preview packages, still to be confirmed.</p>}
    </main>
  );
}
