"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { daysInMonth, formatMonths } from "@/lib/booking";
import { useCloseOutside } from "./TimePicker";

type Props = {
  /** Every day that can be requested, in order. */
  days: Date[];
  selected: number;
  /** Days with no free hour left. */
  isFull: (day: Date) => boolean;
  open: boolean;
  onOpen: (open: boolean) => void;
  onPick: (index: number) => void;
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
const monthOf = (day: Date) => new Date(day.getFullYear(), day.getMonth(), 1);

/** A button that opens a month calendar. Arrow keys move from day to day. */
export function DatePicker({ days, selected, isFull, open, onOpen, onPick }: Props) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [month, setMonth] = useState<Date | null>(null);
  /** The day the keyboard is on, as a place in `days`. */
  const [cursor, setCursor] = useState(selected);
  useCloseOutside(root, open, onOpen);

  useEffect(() => {
    if (open) root.current!.querySelector<HTMLElement>(`[data-day="${cursor}"]`)?.focus();
  }, [open, cursor]);

  const show = () => {
    setCursor(selected);
    setMonth(monthOf(days[selected]));
    onOpen(true);
  };

  const close = () => {
    onOpen(false);
    toggle.current?.focus();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (!open) return;
    if (event.key === "Escape") return close();
    const step = STEPS[event.key];
    if (!step || !(event.target as HTMLElement).dataset.day) return;
    event.preventDefault();
    const next = Math.min(days.length - 1, Math.max(0, cursor + step));
    setCursor(next);
    setMonth(monthOf(days[next]));
  };

  const first = days[0];
  const last = days[days.length - 1];
  const turn = (by: number) => month && setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1));

  return (
    <div ref={root} className="date-picker" onKeyDown={onKeyDown}>
      <button ref={toggle} type="button" className="more-dates" disabled={!first} aria-expanded={open} aria-controls={id} onClick={() => (open ? close() : show())}>
        <svg aria-hidden="true" width="17" height="17" viewBox="0 0 17 17" fill="none" stroke="var(--lime)" strokeWidth="2">
          <path d="M1.5 3.5h14v12h-14zM1.5 7.5h14M5 .5v4M12 .5v4" />
        </svg>
        More dates
      </button>
      <div id={id} className="calendar" role="group" aria-label="Choose a date" hidden={!open}>
        {open && month && first && last && (
          <>
            {/* The arrows are never truly disabled: that would drop the keyboard focus when the last month is reached. */}
            <div className="calendar-top">
              <button type="button" aria-label="Previous month" aria-disabled={month <= first} onClick={() => month > first && turn(-1)}>
                <Arrow d="M8 1L2 7l6 6" />
              </button>
              <b aria-live="polite">{formatMonths(month, month)}</b>
              <button type="button" aria-label="Next month" aria-disabled={month >= monthOf(last)} onClick={() => month < monthOf(last) && turn(1)}>
                <Arrow d="M2 1l6 6-6 6" />
              </button>
            </div>
            <div className="calendar-days">
              {WEEKDAYS.map((name) => <small key={name} aria-hidden="true">{name}</small>)}
              {daysInMonth(month).map((day, i) => {
                const index = days.findIndex((other) => other.getTime() === day.getTime());
                const full = index >= 0 && isFull(day);
                const label = day.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
                return (
                  <button
                    key={day.getTime()}
                    type="button"
                    style={i === 0 ? { gridColumnStart: day.getDay() + 1 } : undefined}
                    data-day={index >= 0 ? index : undefined}
                    data-full={full}
                    disabled={index < 0}
                    aria-disabled={full}
                    aria-pressed={index === selected}
                    aria-label={full ? `${label}, no free hours` : label}
                    onClick={() => {
                      if (full) return;
                      onPick(index);
                      close();
                    }}
                  >
                    {day.getDate()}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const Arrow = ({ d }: { d: string }) => (
  <svg aria-hidden="true" width="10" height="14" viewBox="0 0 10 14" fill="none" stroke="currentColor" strokeWidth="2.4">
    <path d={d} />
  </svg>
);
