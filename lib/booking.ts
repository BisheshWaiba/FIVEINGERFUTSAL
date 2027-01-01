import { facility, siteName } from "./site.ts";

/* Times are minutes after midnight. Starts are on the hour, finishes every half hour. */

/** Days in the quick row. The calendar reaches the rest. */
export const DAYS_SHOWN = 7;
/** How many months ahead a day can be requested. */
const MONTHS_AHEAD = 12;
const MIN_LENGTH = 60;
const STEP = 30;

export type HourState = "open" | "booked" | "past";
export type Hour = { start: number; state: HourState };
export type Booking = { day: Date; start: number; finish: number; name: string; phone: string };

export const formatTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

export const formatDay = (day: Date) => day.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

/** "January 2027", or "Jan to Feb 2027" when the days run into another month. */
export function formatMonths(from: Date, to: Date): string {
  if (from.getMonth() === to.getMonth()) return from.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  return `${from.toLocaleDateString("en-GB", { month: "short" })} to ${to.toLocaleDateString("en-GB", { month: "short", year: "numeric" })}`;
}

export const daysInMonth = (month: Date): Date[] =>
  Array.from({ length: new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate() }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1));

/** Every day that can be requested: today up to the same date `MONTHS_AHEAD` months on, or that month's last day if it is shorter. */
export function upcomingDays(now: Date): Date[] {
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + MONTHS_AHEAD + 1, 0);
  const last = new Date(monthEnd.getFullYear(), monthEnd.getMonth(), Math.min(now.getDate(), monthEnd.getDate()));
  const days: Date[] = [];
  for (let i = 0; ; i++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    if (day > last) return days;
    days.push(day);
  }
}

/** Where the quick row starts so that it includes day number `index`, moving a week at a time. */
export const rowStart = (index: number, total: number) => Math.max(0, Math.min(index - (index % DAYS_SHOWN), total - DAYS_SHOWN));

const dateKey = (day: Date) =>
  `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;

/** Every opening hour of a day and whether it can still be requested. */
export function hoursOf(day: Date, now: Date, venue = facility): Hour[] {
  const booked = venue.booked[dateKey(day)] ?? [];
  return Array.from({ length: venue.closes - venue.opens }, (_, i) => {
    const hour = venue.opens + i;
    const startsAt = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour);
    return { start: hour * 60, state: booked.includes(hour) ? "booked" : startsAt <= now ? "past" : "open" };
  });
}

/** Finish times that fit after `start` without running into a booked hour or closing time. */
export function finishTimes(hours: Hour[], start: number): number[] {
  let end = start;
  while (hours.some((hour) => hour.start === end && hour.state === "open")) end += 60;
  const times: number[] = [];
  for (let time = start + MIN_LENGTH; time <= end; time += STEP) times.push(time);
  return times;
}

/** How much of an hour a booking covers, from 0 to 1. */
export const covered = (hour: Hour, start: number | null, finish: number | null) =>
  start === null || finish === null || hour.start < start ? 0 : Math.min(1, Math.max(0, (finish - hour.start) / 60));

export function requestMessage({ day, start, finish, name, phone }: Booking): string {
  return [
    `Hi ${siteName}, I'd like to book the court.`,
    "",
    `Date: ${day.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}`,
    `Time: ${formatTime(start)} to ${formatTime(finish)}`,
    `Name: ${name.trim()}`,
    `Phone: ${phone.trim()}`,
  ].join("\n");
}

export const whatsappLink = (number: string, message: string) => `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
