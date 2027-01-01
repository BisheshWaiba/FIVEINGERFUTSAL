import type { Metadata } from "next";
import { Gallery } from "@/components/Gallery";

export const metadata: Metadata = {
  title: "Gallery | Five Finger Futsal",
  description: "See the Five Finger Futsal court: the turf, the goal, the covered roof and the parking.",
};

export default function GalleryPage() {
  return (
    <main className="gallery">
      <Gallery />
    </main>
  );
}
