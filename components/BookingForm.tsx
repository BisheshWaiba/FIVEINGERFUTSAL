"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { covered, DAYS_SHOWN, finishTimes, formatDay, formatMonths, formatTime, hoursOf, requestMessage, rowStart, upcomingDays, whatsappLink, type Hour } from "@/lib/booking";
import { facility, packages } from "@/lib/site";
import { DatePicker } from "./DatePicker";
import { useCourt } from "./SiteFrame";
import { TimePicker } from "./TimePicker";

type Field = "From" | "name" | "phone";

export function BookingForm() {
  const form = useRef<HTMLFormElement>(null);
  // The page is pre-rendered, so the dates are filled in on the visitor's device.
  const [now, setNow] = useState<Date | null>(null);
  const [dayIndex, setDayIndex] = useState(0);
  const [start, setStart] = useState<number | null>(null);
  const [finish, setFinish] = useState<number | null>(null);
  /** How long a booking runs until the visitor says otherwise, in minutes. */
  const [length, setLength] = useState(60);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [openPicker, setOpenPicker] = useState<"Day" | "From" | "To" | null>(null);
  const [invalid, setInvalid] = useState<Field | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const today = new Date();
    const firstOpen = upcomingDays(today).findIndex((day) => hoursOf(day, today).some((hour) => hour.state === "open"));
    // The pricing page passes on the length of the chosen package.
    const wanted = Number(new URLSearchParams(location.search).get("minutes"));
    if (packages.some(({ minutes }) => minutes === wanted)) setLength(wanted);
    setNow(today);
    setDayIndex(Math.max(0, firstOpen));
  }, []);

  const days = useMemo(() => (now ? upcomingDays(now) : []), [now]);
  const day = days[dayIndex];
  const firstShown = rowStart(dayIndex, days.length);
  const row = days.slice(firstShown, firstShown + DAYS_SHOWN);
  const hours = useMemo(() => (day && now ? hoursOf(day, now) : []), [day, now]);

  const clearMessage = () => {
    setMessage("");
    setInvalid(null);
  };

  const pickDay = (index: number) => {
    setDayIndex(index);
    setStart(null);
    setFinish(null);
    clearMessage();
  };

  const pickStart = (time: number) => {
    const times = finishTimes(hours, time);
    setStart(time);
    setFinish(times.includes(time + length) ? time + length : times[0]);
    clearMessage();
  };

  const toggleDay = useCallback((open: boolean) => setOpenPicker((was) => (open ? "Day" : was === "Day" ? null : was)), []);
  const toggleFrom = useCallback((open: boolean) => setOpenPicker((was) => (open ? "From" : was === "From" ? null : was)), []);
  const toggleTo = useCallback((open: boolean) => setOpenPicker((was) => (open ? "To" : was === "To" ? null : was)), []);

  const fail = (field: Field, text: string) => {
    setInvalid(field);
    setMessage(text);
    form.current?.querySelector<HTMLElement>(field === "From" ? '[data-picker="From"]' : `[name="${field}"]`)?.focus();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!day || start === null || finish === null) return fail("From", "Choose your start and finish times first.");
    // The page may have been open for a while, so check the hour hasn't started since.
    if (hoursOf(day, new Date()).find((hour) => hour.start === start)?.state !== "open") {
      setNow(new Date());
      setStart(null);
      setFinish(null);
      return fail("From", "That start time has passed. Choose another.");
    }
    if (!name.trim()) return fail("name", "Add your name so we know who is playing.");
    if (!/^\d{7,15}$/.test(phone.replace(/[\s()+-]/g, ""))) return fail("phone", "Add a contact number we can reach you on.");

    setInvalid(null);
    if (!facility.whatsapp) return setMessage("Online requests aren't switched on yet, so nothing has been sent.");
    window.open(whatsappLink(facility.whatsapp, requestMessage({ day, start, finish, name, phone })), "_blank", "noopener");
    setMessage("Press send in WhatsApp to finish. It's booked once we reply to confirm.");
  };

  return (
    <>
      <form ref={form} className="booking-form rise rise-2" noValidate onSubmit={submit}>
        <div className="day-choice">
          <b>{row.length ? formatMonths(row[0], row[row.length - 1]) : "\u00a0"}</b>
          <DatePicker
            days={days}
            selected={dayIndex}
            isFull={(date) => !!now && !hoursOf(date, now).some((hour) => hour.state === "open")}
            open={openPicker === "Day"}
            onOpen={toggleDay}
            onPick={pickDay}
          />
          <div className="days" role="group" aria-label="Day">
            {Array.from({ length: DAYS_SHOWN }, (_, i) => (
              <button key={i} type="button" disabled={!row[i]} aria-pressed={!!row[i] && firstShown + i === dayIndex} aria-label={row[i] && formatDay(row[i])} onClick={() => pickDay(firstShown + i)}>
                <small>{row[i]?.toLocaleDateString("en-GB", { weekday: "short" }) ?? "\u00a0"}</small>
                {row[i]?.getDate() ?? "\u00a0"}
              </button>
            ))}
          </div>
        </div>

        <div className="pair pickers">
          <TimePicker
            name="From"
            value={start === null ? null : formatTime(start)}
            selected={start}
            options={hours.map((hour) => ({ value: hour.start, label: formatTime(hour.start), unavailable: hour.state === "open" ? undefined : hour.state }))}
            open={openPicker === "From"}
            invalid={invalid === "From"}
            onOpen={toggleFrom}
            onPick={pickStart}
          />
          <TimePicker
            name="To"
            value={finish === null ? null : formatTime(finish)}
            selected={finish}
            options={start === null ? [] : finishTimes(hours, start).map((time) => ({ value: time, label: formatTime(time) }))}
            open={openPicker === "To"}
            onOpen={(open) => (open && start === null ? fail("From", "Choose your start time first.") : toggleTo(open))}
            onPick={(time) => {
              setFinish(time);
              if (start !== null) setLength(time - start);
              clearMessage();
            }}
          />
        </div>

        <div className="pair">
          <label>
            Your name
            <input name="name" autoComplete="name" value={name} aria-invalid={invalid === "name"} onChange={(event) => { setName(event.target.value); clearMessage(); }} />
          </label>
          <label>
            Contact number
            <input name="phone" type="tel" autoComplete="tel" value={phone} aria-invalid={invalid === "phone"} onChange={(event) => { setPhone(event.target.value); clearMessage(); }} />
          </label>
        </div>

        <button type="submit" className="button">
          {day && start !== null && finish !== null ? `Request ${formatDay(day)}, ${formatTime(start)} to ${formatTime(finish)}` : "Request a court"}
        </button>
        <p className="form-message" role="status" data-active={message !== ""}>
          {message || (length > 60 && start === null ? `Pick your start and the finish is set ${length} minutes later.` : "We confirm the time and price when we reply.")}
        </p>
      </form>
      <CourtTimes hours={hours} start={start} finish={finish} />
    </>
  );
}

/** Shows the day on the 3D court: one zone per hour, with the chosen time raised. */
function CourtTimes({ hours, start, finish }: { hours: Hour[]; start: number | null; finish: number | null }) {
  const { court, labelLayer } = useCourt();
  const labels = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    court?.setZones(hours.map((hour) => ({ open: hour.state === "open", filled: covered(hour, start, finish) })));
  }, [court, hours, start, finish]);

  useEffect(() => {
    if (!court || !labelLayer || !hours.length) return;
    court.setLabels(labels.current.filter((label) => label !== null));
    return () => court.setLabels([]);
  }, [court, labelLayer, hours.length]);

  if (!court || !labelLayer) return null;
  return createPortal(
    hours.map((hour, i) => {
      const filled = covered(hour, start, finish);
      const half = filled > 0 && filled < 1;
      const state = filled === 1 ? "yours" : hour.state;
      return (
        <div key={hour.start} ref={(el) => void (labels.current[i] = el)} data-state={state} data-half={half}>
          <div>
            <b>{formatTime(half ? hour.start + 30 : hour.start)}</b>
            <span>{{ yours: "Yours", open: "Open", booked: "Booked", past: "Past" }[state]}</span>
          </div>
        </div>
      );
    }),
    labelLayer,
  );
}
