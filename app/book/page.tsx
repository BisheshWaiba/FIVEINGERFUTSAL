import type { Metadata } from "next";
import { BookingForm } from "@/components/BookingForm";

export const metadata: Metadata = {
  title: "Book a court | Five Finger Futsal",
  description: "Choose a day, a start and a finish time, and send your court request to Five Finger Futsal.",
};

export default function BookPage() {
  return (
    <main className="panel booking">
      <h1 className="headline">
        <span className="line"><span>Claim your</span></span>{" "}
        <span className="line lime"><span>hour.</span></span>
      </h1>
      <p className="rise">Pick a day, then your start and finish.</p>
      <BookingForm />
    </main>
  );
}
