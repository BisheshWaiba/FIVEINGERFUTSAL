"use client";

import { useState } from "react";
import { reviews } from "@/lib/site";

/** One customer review at a time. */
export function Reviews() {
  const [index, setIndex] = useState(0);
  const { quote, name, rating } = reviews[index];
  return (
    <figure className="review rise rise-3">
      <div aria-live="polite">
        <blockquote>{quote}</blockquote>
        <figcaption>
          {name}
          {rating && `, ${rating} out of 5`}
        </figcaption>
      </div>
      {reviews.length > 1 && (
        <button type="button" onClick={() => setIndex((index + 1) % reviews.length)}>
          Next review
        </button>
      )}
    </figure>
  );
}
