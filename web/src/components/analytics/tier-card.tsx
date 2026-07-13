import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TierFeature {
  label: string;
  included: boolean;
}

export interface Tier {
  id: "free" | "creator";
  name: string;
  price: string;
  badgeClass: string;
  cta: string;
  features: TierFeature[];
}

export function TierCard({
  tier,
  current,
  onUpgrade,
}: {
  tier: Tier;
  current: boolean;
  onUpgrade: () => void;
}) {
  return (
    <div
      className={cn(
        "rounded-[36px] bg-surface p-8",
        current && "ring-2 ring-accent",
      )}
    >
      <span
        className={cn(
          "mb-4 inline-block rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-wide",
          tier.badgeClass,
        )}
      >
        {tier.name}
      </span>
      <p className="mb-2 text-[28px] font-extrabold text-foreground">
        {tier.name}
      </p>
      <p className="mb-6 text-[15px] text-muted">
        <span className="font-bold text-foreground">{tier.price}</span> / month
      </p>
      <ul className="mb-6 flex flex-col gap-3">
        {tier.features.map((feature) => (
          <li
            className={cn(
              "flex items-center gap-3 text-sm",
              feature.included
                ? "text-foreground"
                : "text-muted line-through decoration-muted/40",
            )}
            key={feature.label}
          >
            {feature.included ? (
              <Check aria-hidden className="size-4 flex-shrink-0 text-success" />
            ) : (
              <X aria-hidden className="size-4 flex-shrink-0 text-muted" />
            )}
            <span>
              <span className="sr-only">
                {feature.included ? "Included: " : "Not included: "}
              </span>
              {feature.label}
            </span>
          </li>
        ))}
      </ul>
      {current ? (
        <div className="w-full rounded-full bg-control px-9 py-3.5 text-center text-base font-semibold text-muted-foreground">
          Current plan
        </div>
      ) : (
        <button
          className="w-full rounded-full bg-primary px-9 py-3.5 text-base font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          onClick={onUpgrade}
          type="button"
        >
          {tier.cta}
        </button>
      )}
    </div>
  );
}
