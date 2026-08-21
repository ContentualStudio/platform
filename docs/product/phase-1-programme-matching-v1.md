# Phase 1 programme matching v1

**Status:** Approved for implementation — one-programme launch release
**Algorithm version:** `phase-1-v1`
**Authoritative ticket:** [ClickUp `86cb0uz4h`](https://app.clickup.com/t/86cb0uz4h)
**Superseded design history:** ClickUp `86cadfewy` (do not implement its CMS condition/priority model)
**Implementation plan:** `docs/superpowers/plans/2026-08-21-one-programme-matching.md`

This document is the implementation-ready source of truth for deterministic
programme matching. It describes the release that ships one published
programme, **First Take** (`first-take`), and the versioned decision-tree
engine that will carry additional programmes later without a rewrite.

---

## 1. Release contract

The launch release matches on a single explicit catch-all leaf.

- Exactly one programme ships: title `First Take`, permanent slug `first-take`.
- Every complete, schema-valid Stage 1 + Stage 2 profile matches that leaf.
- There is no unmatched state, waitlist, holding screen, alternate programme,
  or implicit fallback. A profile either fails schema validation or receives
  `first-take`.
- Assignment happens when Stage 2 is completed. The Welcome Page CTA starts an
  already-assigned programme; it never performs matching.
- Matching runs once per user. A completed setup returns its stored assignment
  and is never re-evaluated against the current tree.
- If `first-take` is absent from the published programme mirror, the completion
  request fails loudly and persists neither setup completion nor assignment.
- Legacy catalogue entries (`15-day-jumpstart`, `30-day-foundation`,
  `30-day-growth`) and any other synthetic programme are excluded from
  production matching configuration.
- Additional programmes and conditional branches arrive under a new algorithm
  version, inserted above the catch-all leaf defined in §3.

The engine is generic and ordered so that this release is a configuration, not
a special case: the same evaluator serves a tree with conditional branches.

---

## 2. Persisted answer options (exact API enums)

Regenerated from the current API schemas. Matching compares against these
strings exactly. Do not invent synonyms or collapse Stage 1 and Stage 2
platform labels into one raw value.

### 2.1 Stage 1 — `api/src/profile/profile.schemas.ts`

| Field | Type | Exact options / constraints |
|-------|------|-----------------------------|
| `name` | string | trimmed, 1–120 chars (required for a complete Stage 1 parse) |
| `userType` | enum | `Independent Creator`, `Business Owner`, `Marketing Manager` |
| `region` | string | trimmed, 2–56 chars |
| `timezone` | string | must be in `Intl.supportedValuesOf("timeZone")` |
| `platforms` | enum[] | min 1 of: `Instagram`, `TikTok`, `YouTube`, `LinkedIn`, `X / Twitter`, `Facebook` |
| `experienceLevel` | enum | `Just getting started (0 to 3 months)`, `Consistent Beginner (3 to 6 months)`, `Intermediate (6 to 18 months)`, `Experienced 2+ years`, `On-and-off` |
| `postingFrequency` | enum | `Daily`, `A few times a week`, `Weekly`, `A few times a month`, `Rarely` |
| `mainGoal` | enum | `Grow my audience`, `Be more consistent`, `Improve my content`, `Increase engagement`, `Build my business` |
| `biggestChallenge` | enum | `Staying consistent`, `Running out of ideas`, `Finding time`, `Editing content`, `Growing an audience` |

### 2.2 Stage 2 — `api/src/challenge-setup/challenge-setup.schemas.ts`

| Field | Type | Exact options / constraints |
|-------|------|-----------------------------|
| `platforms` | enum[] | min 1, max 2 of: `Instagram`, `TikTok`, `YouTube`, `LinkedIn`, `Facebook`, `X (Twitter)`, `Pinterest`, `Other` |
| `postingGoal` | enum | `Daily`, `5 times per week`, `3–4 times per week`, `1–2 times per week`, `Just getting started` |
| `weeklyCommitment` | int | 1–7 (days per week) |
| `nicheDefined` | enum | `Yes`, `Partially`, `Not yet` |
| `contentType` | enum | `Educational`, `Entertainment`, `Lifestyle`, `Business`, `Personal Brand`, `Product Reviews`, `Tutorials`, `Vlogs`, `Other` |
| `followerRange` | enum | `0–100`, `101–500`, `501–1,000`, `1,001–5,000`, `5,001–10,000`, `10,000+` |
| `instagramConnected` | boolean | |
| `milestone` | string | trimmed, max 500 chars |

An earlier revision of this document listed `availableDays` and
`sawTestimonial` as Stage 2 fields. Neither exists in the current schema, so
neither is persisted, validated, or available to matching. `availableDays`
remains named in the plan's constraints only to record that weekday identities
are a scheduling concern and are not a matcher input.

Code must import the option lists from the two schema modules. Matching
configuration never restates these strings.

### 2.3 Platform label difference

Stage 1 persists **`X / Twitter`**. Stage 2 persists **`X (Twitter)`**.

For `phase-1-v1` these remain **two separate signals**. Both are validated,
neither is compared to the other, and neither affects selection. Normalizing
them into one signal is a versioned product change, not an implementation
detail.

Stage 2 also offers `Pinterest` and `Other`, which Stage 1 does not.

---

## 3. Decision tree

### 3.1 Evaluation model

The tree is an ordered list of conditional branches followed by exactly one
required catch-all leaf. Evaluation is first-match-wins by array order. There
is no scoring, weighting, confidence, randomization, or tie-break policy.

`phase-1-v1` has **no conditional branches**.

### 3.2 Leaves

```text
leafId: first-take-catch-all
programmeSlug: first-take
condition: every complete, schema-valid Stage 1 + Stage 2 profile
precedence: final catch-all after all future conditional branches
```

### 3.3 Result contract

Every evaluation returns the selected programme slug plus the audit metadata
persisted alongside the assignment:

| Field | `phase-1-v1` value |
|-------|--------------------|
| `programmeSlug` | `first-take` |
| `algorithmVersion` | `phase-1-v1` |
| `leafId` | `first-take-catch-all` |

### 3.4 Adding branches later

A future conditional branch is inserted **above** `first-take-catch-all`,
released under a new algorithm version, and accompanied by acceptance fixtures
covering each new leaf and each new boundary. The catch-all is never removed:
it is what guarantees no unmatched state.

---

## 4. Programme slug registry

### 4.1 Slug generation and lock rule

1. Product supplies the approved programme title.
2. Engineering derives a candidate slug: lowercase, spaces → hyphens, strip
   non-alphanumeric characters except hyphens
   (example: `First Take` → `first-take`).
3. Product may adjust the slug **only before first publication** in Payload.
4. After first publish, the slug is **permanently locked**. Renaming breaks
   the CMS ↔ matcher contract.

### 4.2 Launch registry

| # | Approved title | Locked slug | Payload publication | Tree leaf ID | Product owner |
|---|----------------|-------------|---------------------|--------------|---------------|
| 1 | First Take | `first-take` (confirmed / locked) | Published (local seed + mirror) | `first-take-catch-all` | Product (client response, see §8) |

No other title or slug is part of this release. Additional programmes enter
this registry only after their titles are approved and their Payload documents
are published.

---

## 5. Field classification for `phase-1-v1`

Every current Stage 1 and Stage 2 field is **validated but ignored by
selection in `phase-1-v1`**. Completion requires all of them to parse; none of
them changes the selected leaf, because the only leaf is the catch-all.

| Field | Source | Classification |
|-------|--------|----------------|
| `stage1.name` | Stage 1 | validated, ignored by selection in `phase-1-v1` |
| `stage1.userType` | Stage 1 | validated, ignored by selection in `phase-1-v1` |
| `stage1.region` | Stage 1 | validated, ignored by selection in `phase-1-v1` |
| `stage1.timezone` | Stage 1 | validated, ignored by selection in `phase-1-v1` |
| `stage1.platforms` | Stage 1 | validated, ignored by selection in `phase-1-v1` |
| `stage1.experienceLevel` | Stage 1 | validated, ignored by selection in `phase-1-v1` |
| `stage1.postingFrequency` | Stage 1 | validated, ignored by selection in `phase-1-v1` |
| `stage1.mainGoal` | Stage 1 | validated, ignored by selection in `phase-1-v1` |
| `stage1.biggestChallenge` | Stage 1 | validated, ignored by selection in `phase-1-v1` |
| `stage2.platforms` | Stage 2 | validated, ignored by selection in `phase-1-v1` |
| `stage2.postingGoal` | Stage 2 | validated, ignored by selection in `phase-1-v1` |
| `stage2.weeklyCommitment` | Stage 2 | validated, ignored by selection in `phase-1-v1`; it is the days-per-week signal reserved for future branches |
| `stage2.nicheDefined` | Stage 2 | validated, ignored by selection in `phase-1-v1` |
| `stage2.contentType` | Stage 2 | validated, ignored by selection in `phase-1-v1` |
| `stage2.followerRange` | Stage 2 | validated, ignored by selection in `phase-1-v1` |
| `stage2.instagramConnected` | Stage 2 | validated, ignored by selection in `phase-1-v1` |
| `stage2.milestone` | Stage 2 | validated, ignored by selection in `phase-1-v1` |
| `programme.track` | CMS presentation | presentation metadata only; never a user answer and never a classifier |

Any of these fields may become a classifier in a later release **only** through
a versioned product change that adds a branch under a new algorithm version.
Timezone stays a scheduling input for Day 1 anchoring, which is independent of
matching.

---

## 6. Assignment lifecycle

1. **Stage 1** is saved on the profile. Steps may be saved individually.
2. **Stage 2** is saved on the challenge setup. Partial saves stay partial and
   never invoke matching.
3. **Stage 2 completion** validates both stages against their schemas, runs the
   tree, resolves the selected slug against the published programme mirror, and
   writes completion, slug, leaf ID, algorithm version, and timestamps
   atomically.
4. **Welcome Page** presents the assigned programme's authored content.
5. **Begin Programme** records the start, anchors Day 1 to the user's next
   local day, and emits the existing one-time `programme.started` Content
   Engine event. Matching itself emits no event.
6. **After completion**, the Content Engine may recommend a later programme.
   That recommendation is a new decision, never a rematch of the initial
   assignment.

The initial assignment is immutable. Repeat and concurrent completion requests
return the stored assignment unchanged.

---

## 7. Failure semantics

A missing published mirror row for a configured slug is a deployment or
content defect, not a user-facing condition:

- The completion request fails with `500` and code
  `PROGRAMME_CONTENT_UNAVAILABLE`.
- No completion timestamp, assignment, or audit metadata is written; the whole
  transaction rolls back.
- The failure is logged with the slug, algorithm version, and leaf ID.
- A pre-deploy verifier checks that every slug reachable from the matching
  configuration is published, so this condition is caught before release.

Incomplete or stale Stage 1 data fails with `400` / `INCOMPLETE_STAGE1`;
incomplete or stale Stage 2 data fails with `400` / `INCOMPLETE_STAGE2`. In
both cases the matcher and the availability reader are never reached.

---

## 8. Acceptance fixtures

Automated coverage uses complete, schema-valid profiles spanning:

- an independent creator who is just getting started;
- an experienced business owner with a large following;
- a marketing manager using several Stage 1 and Stage 2 platforms;
- `weeklyCommitment` at its minimum (1) and maximum (7);
- every Stage 2 follower-range option at least once across the table.

Every fixture expects the same result — `first-take` /
`first-take-catch-all` / `phase-1-v1` — which is the executable statement of
the release contract in §1. Fixtures live in
`api/src/challenge-setup/programmes/programme.test.ts`.

---

## 9. Out of scope for this version

- Additional programme titles or slugs.
- CMS-authored matching conditions, priorities, scoring, or tie-breaks.
- Conditional branches and field cut-offs of any kind.
- Normalizing Stage 1 `X / Twitter` against Stage 2 `X (Twitter)`.
- Experience-based selection, multi-match priority policy, unmatched behaviour,
  and rematching an initial assignment.
- Content Engine rules that recommend a next programme after First Take
  completion.
- Client-side matching decisions.
- Using placeholder catalogue programmes as match outcomes.

---

## 10. Approval record

| Role | Name | Date | Decision |
|------|------|------|----------|
| Product | Client response `matching-at-one-programme.md` | 2026-08-21 | Approved — launch with First Take only |
| Engineering | Pull-request review for this implementation | 2026-08-21 | Approved on merge |

Content sign-off is carried by the First Take Payload publication itself: the
mirror row for `first-take` must exist and be published before the Welcome
Page can serve authored content.
