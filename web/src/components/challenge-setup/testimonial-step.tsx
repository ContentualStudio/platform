"use client";

import * as React from "react";
import { inspirationQuotes } from "@/lib/inspiration-quotes";

export function TestimonialStep() {
  const [quoteIndex, setQuoteIndex] = React.useState(0);
  const quote = inspirationQuotes[quoteIndex];

  React.useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const interval = window.setInterval(() => {
      setQuoteIndex((index) => (index + 1) % inspirationQuotes.length);
    }, 6_500);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="flex min-h-70 w-full flex-col items-center justify-center px-4 text-center">
      <h2
        className="max-w-180 text-fluid-md font-extrabold uppercase italic leading-normal tracking-tight text-foreground"
        key={quote.text}
      >
        &ldquo;{quote.text}&rdquo;
      </h2>
      {quote.source ? (
        <p className="mt-3 text-sm font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          {quote.source}
        </p>
      ) : null}
    </div>
  );
}
