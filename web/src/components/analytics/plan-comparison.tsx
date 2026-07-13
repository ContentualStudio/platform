import { SectionHeading } from "@/components/analytics/section-heading";
import { TierCard, type Tier } from "@/components/analytics/tier-card";
import { UpgradeBanner } from "@/components/analytics/upgrade-banner";
import type { Plan } from "@/components/analytics/data";

const TIERS: Tier[] = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    badgeClass: "bg-control text-muted-foreground",
    cta: "Upgrade to Creator",
    features: [
      { label: "Follower count", included: true },
      { label: "Top 3 posts (by views)", included: true },
      { label: "Weekly growth snapshot", included: true },
      { label: "Growth graph (7-day only)", included: false },
      { label: "Full recent-post performance", included: false },
      { label: "90-day history", included: false },
    ],
  },
  {
    id: "creator",
    name: "Creator",
    price: "$12",
    badgeClass: "bg-accent/15 text-accent",
    cta: "Upgrade to Pro",
    features: [
      { label: "Follower count + all metrics", included: true },
      { label: "Top & recent posts (full list)", included: true },
      { label: "Weekly & monthly growth", included: true },
      { label: "Growth graph (7 / 30 / 90-day)", included: true },
      { label: "Full recent-post performance", included: true },
      { label: "90-day history", included: true },
    ],
  },
];

export function PlanComparison({
  plan,
  onUpgrade,
}: {
  plan: Plan;
  onUpgrade: () => void;
}) {
  return (
    <section>
      <SectionHeading
        subtitle="Compare what's included at each tier."
        title="Your Plan"
      />
      <div className="mb-12 grid grid-cols-1 gap-6 md:grid-cols-2">
        {TIERS.map((tier) => (
          <TierCard
            current={tier.id === plan}
            key={tier.id}
            onUpgrade={onUpgrade}
            tier={tier}
          />
        ))}
      </div>
      <UpgradeBanner onUpgrade={onUpgrade} />
    </section>
  );
}
