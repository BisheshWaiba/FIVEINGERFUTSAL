"use client";

import { useEffect, useId, useRef, type RefObject } from "react";

export type TimeOption = { value: number; label: string; unavailable?: "booked" | "past" };

type Props = {
  name: string;
  value: string | null;
  selected: number | null;
  options: TimeOption[];
  open: boolean;
  invalid?: boolean;
  onOpen: (open: boolean) => void;
  onPick: (value: number) => void;
};

/** Closes an open picker when the visitor presses anywhere outside it. */
export function useCloseOutside(root: RefObject<HTMLElement | null>, open: boolean, onOpen: (open: boolean) => void) {
  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) onOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [root, open, onOpen]);
}

/** A button that opens a grid of times to choose from. */
export function TimePicker({ name, value, selected, options, open, invalid, onOpen, onPick }: Props) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  useCloseOutside(root, open, onOpen);

  useEffect(() => {
    if (!open) return;
    const list = root.current!;
    (list.querySelector<HTMLElement>('[aria-pressed="true"]') ?? list.querySelector<HTMLElement>(".times button:enabled"))?.focus();
  }, [open]);

  const close = () => {
    onOpen(false);
    toggle.current?.focus();
  };

  return (
    <div ref={root} className="picker" onKeyDown={(event) => event.key === "Escape" && open && close()}>
      <button ref={toggle} type="button" className="picker-button" data-picker={name} data-invalid={invalid} aria-expanded={open} aria-controls={id} onClick={() => onOpen(!open)}>
        <span>
          <small>{name}</small>
          {value ?? "Select"}
        </span>
        <svg aria-hidden="true" width="14" height="9" viewBox="0 0 14 9" fill="none" stroke="var(--lime)" strokeWidth="2.4">
          <path d="M1 1l6 6 6-6" />
        </svg>
      </button>
      <div id={id} className="times" role="group" aria-label={`${name} time`} hidden={!open}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            disabled={!!option.unavailable}
            data-state={option.unavailable}
            aria-pressed={option.value === selected}
            aria-label={option.unavailable ? `${option.label}, ${option.unavailable}` : undefined}
            onClick={() => {
              onPick(option.value);
              close();
            }}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
