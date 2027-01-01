import { facility, siteName } from "./site.ts";

/* Times are minutes after midnight. Starts are on the hour, finishes every half hour. */

export const DAYS_AHEAD = 7;
const MIN_LENGTH = 60;
const STEP = 30;

export type HourState = "open" | "booked" | "past";
export type Hour = { start: number; state: HourState };
export type Booking = { day: Date; start: number; finish: number; name: string; phone: string };

export const formatTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

export const formatDay = (day: Date) => day.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

export function upcomingDays(now: Date): Date[] {
  return Array.from({ length: DAYS_AHEAD }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + i));
}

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
