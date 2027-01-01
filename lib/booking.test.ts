import assert from "node:assert/strict";
import { test } from "node:test";
import { covered, finishTimes, formatTime, formatMonths, hoursOf, requestMessage, rowStart, upcomingDays, whatsappLink } from "./booking.ts";

const venue = { opens: 6, closes: 22, whatsapp: "", booked: { "2027-01-02": [10, 15] } };
const day = new Date(2027, 0, 2);
const earlier = new Date(2027, 0, 1, 12);

test("an hour is booked, past or open", () => {
  const states = (now: Date) => Object.fromEntries(hoursOf(day, now, venue).map((h) => [h.start / 60, h.state]));
  assert.equal(states(earlier)[10], "booked");
  assert.equal(states(earlier)[6], "open");
  const midday = states(new Date(2027, 0, 2, 12, 5));
  assert.equal(midday[12], "past");
  assert.equal(midday[13], "open");
  assert.equal(Object.keys(midday).length, 16);
});

test("finish times stop at the next booked hour", () => {
  const times = finishTimes(hoursOf(day, earlier, venue), 13 * 60).map(formatTime);
  assert.deepEqual(times, ["14:00", "14:30", "15:00"]);
});

test("finish times stop at closing time", () => {
  assert.deepEqual(finishTimes(hoursOf(day, earlier, venue), 21 * 60).map(formatTime), ["22:00"]);
});

test("a booked hour has no finish times", () => {
  assert.deepEqual(finishTimes(hoursOf(day, earlier, venue), 10 * 60), []);
});

test("a half-hour finish half fills the last hour", () => {
  const fill = (hour: number) => covered({ start: hour * 60, state: "open" }, 11 * 60, 13.5 * 60);
  assert.deepEqual([10, 11, 12, 13, 14].map(fill), [0, 1, 1, 0.5, 0]);
});

test("days run on across a month end", () => {
  assert.deepEqual(upcomingDays(new Date(2027, 0, 29, 23)).slice(0, 7).map((d) => d.getDate()), [29, 30, 31, 1, 2, 3, 4]);
});

test("bookings reach one month ahead", () => {
  const last = (now: Date) => upcomingDays(now).at(-1)!.toDateString();
  assert.equal(last(new Date(2027, 0, 2, 9)), new Date(2027, 1, 2).toDateString());
  assert.equal(last(new Date(2027, 0, 31, 23, 59)), new Date(2027, 1, 28).toDateString());
  assert.equal(last(new Date(2027, 11, 15)), new Date(2028, 0, 15).toDateString());
});

test("the row of days moves to the week with the chosen day", () => {
  assert.deepEqual([0, 6, 7, 20, 27, 31].map((index) => rowStart(index, 32)), [0, 0, 7, 14, 21, 25]);
});

test("the heading names both months when the days cross into a new one", () => {
  assert.equal(formatMonths(new Date(2027, 0, 2), new Date(2027, 0, 8)), "January 2027");
  assert.equal(formatMonths(new Date(2027, 0, 29), new Date(2027, 1, 4)), "Jan to Feb 2027");
});

test("the WhatsApp link carries the whole request", () => {
  const message = requestMessage({ day, start: 660, finish: 810, name: " Asha & Co ", phone: "9800000000" });
  const text = new URL(whatsappLink("9779800000000", message)).searchParams.get("text");
  assert.equal(text, message);
  assert.match(message, /Saturday,? 2 January 2027\nTime: 11:00 to 13:30\nName: Asha & Co\nPhone: 9800000000$/);
});
