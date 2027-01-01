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

export type FeatureId = "turf" | "lights" | "changing" | "parking" | "refreshments";

/** What the building offers. Delete a line and it leaves the page and the 3D hall. TODO: keep only what is really there. */
export const features: { id: FeatureId; name: string; text: string }[] = [
  { id: "turf", name: "Artificial turf", text: "Even bounce and grip for quick feet." },
  { id: "lights", name: "Floodlights", text: "Clear sight of the ball at any hour." },
  { id: "changing", name: "Changing rooms", text: "Arrive in work clothes, leave fresh." },
  { id: "parking", name: "Parking", text: "Park up and walk straight in." },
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

/** Gallery photos, in order. Files are in public/gallery. `alt` describes the picture for people who can't see it. */
export const photos: { src: string; caption: string; alt: string }[] = [
  { src: "/gallery/full-court.jpg", caption: "Full court", alt: "The whole court under its curved roof, seen from the corner" },
  { src: "/gallery/ready-to-shoot.jpg", caption: "Ready to shoot", alt: "A ball on the turf in front of the goal" },
  { src: "/gallery/beside-the-goal.jpg", caption: "Beside the goal", alt: "Looking across the goal mouth from beside the net, with a ball on the line" },
  { src: "/gallery/goal-end.jpg", caption: "Goal end", alt: "The red and white goal and the penalty area from midfield" },
  { src: "/gallery/facing-the-goal.jpg", caption: "Facing the goal", alt: "The goal straight on, in a patch of sunlight" },
  { src: "/gallery/parking.jpg", caption: "Parking", alt: "The parking area beside the court, with a motorbike parked in it" },
  { src: "/gallery/parking-entrance.jpg", caption: "Way in", alt: "The entrance to the parking area, leading to the side of the court" },
];

export type Reason = { name: string; text: string; icon: "clock" | "light" | "roof"; needs?: FeatureId; stop?: StopName };

/** Why play here. A reason with `needs` is left out when that feature is not in the list above. One with `stop` links there. */
export const reasons: Reason[] = [
  { name: "Book in a minute", text: "Pick a day, pick an hour, send it.", icon: "clock", stop: "Book" },
  { name: "Play after dark", text: "Bright, even light for late kick-offs.", icon: "light", needs: "lights" },
  { name: "Rain never wins", text: "A roof overhead, whatever the season.", icon: "roof" },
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
  /** Street address as a visitor would write it. */
  address: "Gothatar Marg, Kageshwari Manohara 44600",
  /** Phone number with country code, for example "+977 980 000 0000". */
  phone: "",
  /** In Google Maps: find your place, Share, Embed a map, then copy only the link inside src="...". */
  mapEmbed: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3532!2d85.3714373!3d27.7095266!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x39eb1b003f0183c9%3A0xe31f7a79afe9c33e!2sFive%20Finger%20Futsal%20%26%20Cricket!5e0!3m2!1sen!2snp",
  /** Opens Google Maps with the route to the court. */
  directions: "https://www.google.com/maps/dir/?api=1&destination=27.7095266%2C85.3714373&destination_place_id=ChIJyYMBPwAb6zkRPsPpr3l6H-M",
  /** Full links to your pages. One without a link is left out. */
  social: [
    { name: "Facebook", url: "" },
    { name: "Instagram", url: "" },
    { name: "TikTok", url: "" },
  ],
};
