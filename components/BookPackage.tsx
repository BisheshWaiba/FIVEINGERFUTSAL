"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, type MouseEvent } from "react";
import { useCourt } from "./SiteFrame";

/** Takes the shot on the 3D court, then opens booking with this package's length. */
export function BookPackage({ name, minutes }: { name: string; minutes: number }) {
  const { court } = useCourt();
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const href = `/book?minutes=${minutes}`;

  useEffect(() => () => clearTimeout(timer.current), []);

  const shoot = (event: MouseEvent) => {
    // Opening in a new tab, or a second press, skips the show.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const wait = court?.shoot() ?? 0;
    if (!wait) return;
    event.preventDefault();
    timer.current = setTimeout(() => router.push(href), wait);
  };

  return (
    <Link href={href} className="button button-small" aria-label={`Book now, ${name}`} onClick={shoot}>
      Book now
    </Link>
  );
}
