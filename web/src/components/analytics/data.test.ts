import * as assert from "node:assert/strict";
import { test } from "node:test";
import {
  ANALYTICS_FIXTURE,
  defaultWindowFor,
  formatSignedPercent,
  growthSummaryLabel,
  periodChangePercent,
  snapshotKpis,
} from "./data";

test("signed percents keep the sign and one decimal place", () => {
  assert.equal(formatSignedPercent(15.3), "+15.3%");
  assert.equal(formatSignedPercent(-8.2), "-8.2%");
  assert.equal(formatSignedPercent(0), "0.0%");
});

test("period change is the delta as a percent of the previous value", () => {
  assert.equal(periodChangePercent(342, 12847)?.toFixed(1), "2.7");
  assert.equal(periodChangePercent(-25, 975)?.toFixed(1), "-2.5");
  assert.equal(periodChangePercent(0, 1000), 0);
  assert.equal(periodChangePercent(50, 50), null);
});

test("snapshot KPIs use Instagram metrics in the design order", () => {
  const kpis = snapshotKpis(ANALYTICS_FIXTURE.snapshot);

  assert.deepEqual(
    kpis.map((kpi) => kpi.id),
    ["impressions", "profileVisits", "engagementRate", "followers"],
  );
  assert.equal(kpis[0].title, "Total Impressions");
  assert.equal(kpis[3].title, "Followers");
  assert.equal(kpis[3].changePercent?.toFixed(1), "2.7");
  assert.ok(kpis.slice(0, 3).every((kpi) => kpi.changePercent === null));
});

test("the growth summary names the window and the follower change", () => {
  assert.equal(
    growthSummaryLabel(2647, 26, 30),
    "+2,647 followers in the last 30 days (+26.0%)",
  );
  assert.equal(
    growthSummaryLabel(-120, -4.1, 7),
    "-120 followers in the last 7 days (-4.1%)",
  );
  assert.equal(growthSummaryLabel(0, 0, 90), "No change in the last 90 days");
});

test("the default growth window is 30 days when allowed, else the longest", () => {
  assert.equal(defaultWindowFor([7, 30, 90]), 30);
  assert.equal(defaultWindowFor([7]), 7);
  assert.equal(defaultWindowFor([7, 90]), 90);
});
