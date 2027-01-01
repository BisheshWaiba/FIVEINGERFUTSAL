export const siteName = "Five Finger Futsal";

/** Every stop on the site, in order. A stop without an address isn't built yet. */
export const stops = [
  { name: "Home", href: "/" },
  { name: "About Us" },
  { name: "Facilities", href: "/facilities" },
  { name: "Pricing", href: "/pricing" },
  { name: "Book", href: "/book" },
  { name: "Gallery" },
  { name: "Why Us" },
  { name: "Contact" },
] as const satisfies { name: string; href?: string }[];

export type StopName = (typeof stops)[number]["name"];

export const stopHref = (name: StopName): string | undefined => {
  const stop: { name: string; href?: string } | undefined = stops.find((s) => s.name === name);
  return stop?.href;
};

export const headerStops: StopName[] = ["Home", "About Us", "Facilities", "Pricing", "Gallery", "Contact"];

export type FeatureId = "turf" | "lights" | "changing" | "parking" | "seats" | "refreshments";

/** What the building offers. Delete a line and it leaves the page and the 3D hall. TODO: keep only what is really there. */
export const features: { id: FeatureId; name: string; text: string }[] = [
  { id: "turf", name: "Artificial turf", text: "Even bounce and grip for quick feet." },
  { id: "lights", name: "Floodlights", text: "Clear sight of the ball at any hour." },
  { id: "changing", name: "Changing rooms", text: "Arrive in work clothes, leave fresh." },
  { id: "parking", name: "Parking", text: "Park up and walk straight in." },
  { id: "seats", name: "Spectator seats", text: "A proper view for whoever came along." },
  { id: "refreshments", name: "Refreshments", text: "Cold drinks for half-time and after." },
];

/** Set to true once the list above is right. Until then the page says it is a preview. */
export const featuresConfirmed: boolean = false;

/**
 * Court packages. TODO: replace with the real ones. `price` is shown exactly as written, for example "Rs 1,500".
 * While any price is empty the page says the packages are a preview.
 */
export const packages: { name: string; minutes: number; hours: string; text: string; price: string }[] = [
  { name: "Off-peak", minutes: 60, hours: "daytime", text: "Weekday games before the rush.", price: "" },
  { name: "Prime time", minutes: 60, hours: "evening", text: "The classic night match.", price: "" },
  { name: "Double session", minutes: 120, hours: "any open time", text: "Training blocks and mini tournaments.", price: "" },
];

export const facility = {
  /** Opening and closing hour, 24-hour clock. TODO: replace with the real hours. */
  opens: 6,
  closes: 22,
  /** WhatsApp number with country code, digits only, for example "9779800000000". Booking requests are off while this is empty. */
  whatsapp: "",
  /** Hours already taken, by date: { "2027-01-15": [18, 19] } marks 18:00 to 20:00 as booked. */
  booked: {} as Record<string, number[]>,
};
