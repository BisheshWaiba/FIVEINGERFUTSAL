"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { features, type FeatureId } from "@/lib/site";
import { useCourt } from "./SiteFrame";

/** The list of features. Picking one opens its text and walks the camera over to it. */
export function FacilityTour() {
  const { court, labelLayer } = useCourt();
  const [selected, setSelected] = useState<FeatureId | null>(null);
  const tags = useRef(new Map<FeatureId, HTMLElement>());

  useEffect(() => court?.focusOn(selected), [court, selected]);
  useEffect(() => () => court?.focusOn(null), [court]);

  useEffect(() => {
    if (!court || !labelLayer) return;
    court.setTags(tags.current);
    return () => court.setTags(new Map());
  }, [court, labelLayer]);

  return (
    <>
      <ul className="features rise rise-2" onKeyDown={(event) => event.key === "Escape" && setSelected(null)}>
        {features.map(({ id, name, text }) => (
          <li key={id}>
            <button type="button" aria-expanded={selected === id} aria-controls={`about-${id}`} onClick={() => setSelected(selected === id ? null : id)}>
              {name}
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="var(--lime)" strokeWidth="2.4">
                <path d="M1 7h12" />
                <path d="M7 1v12" />
              </svg>
            </button>
            <p id={`about-${id}`} hidden={selected !== id}>
              {text}
            </p>
          </li>
        ))}
      </ul>
      {court &&
        labelLayer &&
        createPortal(
          // Shortcuts for the pointer; the list above does the same for keyboards and screen readers.
          features.map(({ id, name }) => (
            <button
              key={id}
              type="button"
              className="tag"
              tabIndex={-1}
              ref={(el) => {
                if (el) tags.current.set(id, el);
                else tags.current.delete(id);
              }}
              onClick={() => setSelected(id)}
            >
              {name}
            </button>
          )),
          labelLayer,
        )}
    </>
  );
}
