"use client";

const TESTIMONIAL =
  "88% of creators experience barriers to growing their creator business. Getting stuck is normal. Staying stuck doesn't have to be.";

export function TestimonialStep() {
  return (
    <div className="relative flex min-h-70 w-full flex-col items-center justify-center overflow-hidden px-4 py-10 text-center">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[url('/brand/testimonial-bg.png')] bg-[length:auto] bg-[center_bottom] bg-no-repeat opacity-80"
      />
      <div className="relative z-1 max-w-180">
        <h2 className="text-fluid-md font-extrabold uppercase italic leading-normal tracking-tight text-foreground">
          &ldquo;{TESTIMONIAL}&rdquo;
        </h2>
        <p className="mt-3 text-sm font-semibold uppercase tracking-widest text-muted">
          CreatorIQ
        </p>
      </div>
    </div>
  );
}
