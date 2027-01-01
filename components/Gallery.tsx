"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { photos } from "@/lib/site";

const SWIPE = 40;
/** Photos further from the middle than this are out of sight. */
const REACH = 3;

/** Photos standing in an arc over the court. The middle one opens full size. */
export function Gallery() {
  const count = photos.length;
  const [index, setIndex] = useState(0);
  const arc = useRef<HTMLDivElement>(null);
  const lightbox = useRef<HTMLDialogElement>(null);
  const pressedAt = useRef<number | null>(null);
  const swiped = useRef(false);
  const step = useCallback((by: number) => setIndex((was) => (was + by + count) % count), [count]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "ArrowLeft") step(-1);
      if (event.key === "ArrowRight") step(1);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [step]);

  /** Keyboard focus follows the middle photo, so it is never left on one that has moved away. */
  const followFocus = useCallback(() => {
    if (document.activeElement?.matches('.photo[data-middle="false"]')) arc.current?.querySelector<HTMLElement>('[data-middle="true"]')?.focus();
  }, []);
  useEffect(followFocus, [followFocus, index]);

  const swipe = {
    onPointerDown: (event: PointerEvent) => {
      pressedAt.current = event.clientX;
      swiped.current = false;
    },
    onPointerUp: (event: PointerEvent) => {
      const moved = event.clientX - (pressedAt.current ?? event.clientX);
      pressedAt.current = null;
      if (Math.abs(moved) < SWIPE) return;
      swiped.current = true;
      step(moved > 0 ? -1 : 1);
    },
  };

  const openOrBring = (i: number) => {
    // The click that ends a swipe isn't a press on the photo.
    if (swiped.current) swiped.current = false;
    else if (i === index) lightbox.current?.showModal();
    else setIndex(i);
  };

  const photo = photos[index];
  const controls = (
    <>
      <button type="button" onClick={() => step(-1)}>Previous</button>
      <button type="button" onClick={() => step(1)}>Next photo</button>
    </>
  );

  return (
    <>
      <div ref={arc} className="arc rise" {...swipe}>
        {photos.map(({ src, caption, alt }, i) => {
          // Shortest way round from the middle photo.
          let offset = (i - index + count) % count;
          if (offset > count / 2) offset -= count;
          const away = Math.abs(offset);
          const middle = offset === 0;
          return (
            <button
              key={src}
              type="button"
              className="photo"
              data-middle={middle}
              tabIndex={middle ? 0 : -1}
              aria-hidden={!middle}
              aria-label={`Enlarge: ${caption}`}
              onClick={() => openOrBring(i)}
              style={{
                transform: `translateX(${Math.sign(offset) * (away ? 30 + away * 42 : 0)}%) translateZ(${middle ? 60 : -away * 190}px) rotateY(${-offset * 24}deg)`,
                zIndex: 10 - away,
                opacity: away > REACH ? 0 : 1,
                visibility: away > REACH ? "hidden" : undefined,
                "--dim": away * 0.18,
              } as CSSProperties}
            >
              <Image src={src} alt={alt} fill draggable={false} loading={away < 2 ? "eager" : "lazy"} sizes="(max-width: 819px) 120vw, 760px" />
              <span>{caption}</span>
            </button>
          );
        })}
      </div>

      <div className="gallery-bar">
        <div>
          <h1 className="headline">
            <span className="line"><span>Feel the</span></span>{" "}
            <span className="line lime"><span>game.</span></span>
          </h1>
          <p className="small">
            <span role="status">{photo.caption}, {index + 1} of {count}.</span>
            {photos.some(({ preview }) => preview) && " 3D previews for now."}
          </p>
        </div>
        <div className="gallery-controls">
          {controls}
          <button type="button" onClick={() => lightbox.current?.showModal()}>Enlarge</button>
        </div>
      </div>

      <dialog ref={lightbox} className="lightbox" aria-label="Photo" onClose={followFocus} {...swipe} onClick={(event) => event.target === event.currentTarget && !swiped.current && lightbox.current?.close()}>
        <div className="lightbox-photo">
          <Image key={photo.src} src={photo.src} alt={photo.alt} fill draggable={false} loading="eager" sizes="100vw" />
        </div>
        <div className="lightbox-bar">
          <p>{photo.caption}, {index + 1} of {count}</p>
          <div className="gallery-controls">
            {controls}
            <button type="button" onClick={() => lightbox.current?.close()}>Close</button>
          </div>
        </div>
      </dialog>
    </>
  );
}
