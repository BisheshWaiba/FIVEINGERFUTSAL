export const siteName = "Five Finger Futsal";

/** Every stop on the site, in order. */
export const stops = [
  { name: "Home", href: "/" },
  { name: "About Us", href: "/about" },
  { name: "Facilities", href: "/facilities" },
  { name: "Pricing", href: "/pricing" },
  { name: "Book", href: "/book" },
  { name: "Gallery", href: "/gallery" },
  { name: "Why Us", href: "/why-us" },
  { name: "Contact", href: "/contact" },
] as const;

export type StopName = (typeof stops)[number]["name"];

export const stopHref = (name: StopName) => stops.find((stop) => stop.name === name)!.href;

export const headerStops: StopName[] = ["Home", "About Us", "Facilities", "Pricing", "Gallery", "Contact"];

export const about = {
  intro: "A court made for quick feet and close matches. Walk in with your team, play under lights, stay for the talk afterwards.",
  /** Your own story in two or three sentences: when you opened, who plays here. Hidden while empty. */
  story: "",
  /** TODO: fill in the real values. Opening hours are added from `facility` below. While any is empty the page says the details are a preview. */
  facts: [
    { label: "Courts", value: "" },
    { label: "Court size", value: "" },
    { label: "Turf type", value: "" },
  ],
};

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

/**
 * Gallery photos, in order. TODO: put real photos in public/gallery and list them here without `preview`.
 * While any photo is a preview the page says so. `alt` describes the picture for people who can't see it.
 */
export const photos: { src: string; caption: string; alt: string; preview?: boolean }[] = [
  { src: "/gallery/kick-off.jpg", caption: "Kick-off spot", alt: "3D preview: a ball on the centre line in close-up grass", preview: true },
  { src: "/gallery/stand.jpg", caption: "The stand", alt: "3D preview: lime seats spelling Five Finger across the stand", preview: true },
  { src: "/gallery/net.jpg", caption: "Back of the net", alt: "3D preview: the ball hitting the net, seen from behind the goal", preview: true },
  { src: "/gallery/hall.jpg", caption: "Floodlit hall", alt: "3D preview: the whole court under the floodlights", preview: true },
  { src: "/gallery/centre-circle.jpg", caption: "Centre circle", alt: "3D preview: the centre circle from above", preview: true },
  { src: "/gallery/from-the-goal.jpg", caption: "From the goal", alt: "3D preview: looking up the court from inside the goal", preview: true },
  { src: "/gallery/corner.jpg", caption: "Corner view", alt: "3D preview: the court and stand from the corner", preview: true },
];

export type Reason = { name: string; text: string; icon: "clock" | "light" | "roof" | "seats"; needs?: FeatureId; stop?: StopName };

/** Why play here. A reason with `needs` is left out when that feature is not in the list above. One with `stop` links there. */
export const reasons: Reason[] = [
  { name: "Book in a minute", text: "Pick a day, pick an hour, send it.", icon: "clock", stop: "Book" },
  { name: "Play after dark", text: "Bright, even light for late kick-offs.", icon: "light", needs: "lights" },
  { name: "Rain never wins", text: "A roof overhead, whatever the season.", icon: "roof" },
  { name: "Bring everyone", text: "Seats for the friends who came to shout.", icon: "seats", needs: "seats" },
];

/** Real customer reviews only, in their own words. `rating` is out of 5. Nothing shows while the list is empty. */
export const reviews: { quote: string; name: string; rating?: number }[] = [];

export const facility = {
  /** Opening and closing hour, 24-hour clock. TODO: replace with the real hours. */
  opens: 6,
  closes: 22,
  /** WhatsApp number with country code, digits only, for example "9779800000000". Booking requests are off while this is empty. */
  whatsapp: "",
  /** Hours already taken, by date: { "2027-01-15": [18, 19] } marks 18:00 to 20:00 as booked. */
  booked: {} as Record<string, number[]>,
};

/**
 * How to reach you. TODO: fill in the real details. Opening hours and the WhatsApp number are in `facility` above.
 * While anything here is empty the page says the details are a preview.
 */
export const contact = {
  /** Street address as a visitor would write it. Also used for directions. */
  address: "",
  /** Phone number with country code, for example "+977 980 000 0000". */
  phone: "",
  /** In Google Maps: find your place, Share, Embed a map, then copy only the link inside src="...". */
  mapEmbed: "",
  /** Full links to your pages. One without a link is left out. */
  social: [
    { name: "Facebook", url: "" },
    { name: "Instagram", url: "" },
    { name: "TikTok", url: "" },
  ],
};
