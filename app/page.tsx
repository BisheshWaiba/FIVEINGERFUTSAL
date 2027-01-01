import { StopLink } from "@/components/SiteFrame";

export default function HomePage() {
  return (
    <main className="panel hero">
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
        <StopLink stop="Book" className="button">Book your court</StopLink>
        <StopLink stop="Facilities" className="button button-outline">Explore our facility</StopLink>
      </div>
    </main>
  );
}
