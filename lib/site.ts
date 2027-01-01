export const siteName = "Five Finger Futsal";

/** Every stop on the site, in order. Only Home is built so far. */
export const stops = ["Home", "About Us", "Facilities", "Pricing", "Book", "Gallery", "Why Us", "Contact"] as const;
export type Stop = (typeof stops)[number];

export const headerStops: Stop[] = ["Home", "About Us", "Facilities", "Pricing", "Gallery", "Contact"];
