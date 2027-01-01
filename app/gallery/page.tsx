import type { Metadata } from "next";
import { Gallery } from "@/components/Gallery";

export const metadata: Metadata = {
  title: "Gallery | Five Finger Futsal",
  description: "See the Five Finger Futsal court: the turf, the stand, the lights and the goal from every side.",
};

export default function GalleryPage() {
  return (
    <main className="gallery">
      <Gallery />
    </main>
  );
}
