import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { SiteFrame } from "@/components/SiteFrame";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], display: "swap", variable: "--font-archivo" });

export const metadata: Metadata = {
  title: "Five Finger Futsal | Book your indoor futsal court",
  description:
    "Experience the game at its best. Bring your team, book your slot and make every match count at Five Finger Futsal.",
};

export const viewport: Viewport = { themeColor: "#101411", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={archivo.variable}>
      <body>
        <SiteFrame>{children}</SiteFrame>
      </body>
    </html>
  );
}
