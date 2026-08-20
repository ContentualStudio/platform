# Phase 1 programme matching v1

**Status:** Draft — awaiting Product / Content / Engineering sign-off  
**Algorithm version (when encoded):** `phase-1-v1`  
**Authoritative ticket:** [ClickUp `86cb0uz4h`](https://app.clickup.com/t/86cb0uz4h)  
**Superseded design history:** ClickUp `86cadfewy` (do not implement its CMS condition/priority model)  
**Implementation plan:** `docs/superpowers/plans/2026-08-20-programme-matching.md`

This document is the implementation-ready source of truth for deterministic
programme matching. Code must not encode the decision tree until Product,
Content, and Engineering sign off on every section marked **REQUIRED** below.

---

## 1. Persisted answer options (exact API enums)

Copied from the current API schemas. Matching must compare against these
strings exactly. Do not invent synonyms or collapse Stage 1 and Stage 2
platform labels into one raw value.

### 1.1 Stage 1 — `api/src/profile/profile.schemas.ts`

| Field | Type | Exact options / constraints |
|-------|------|-----------------------------|
| `name` | string | trimmed, 1–120 chars (required for complete Stage 1 parse) |
| `userType` | enum | `Independent Creator`, `Business Owner`, `Marketing Manager` |
| `region` | string | trimmed, 2–56 chars |
| `timezone` | string | must be in `Intl.supportedValuesOf("timeZone")` |
| `platforms` | enum[] | min 1 of: `Instagram`, `TikTok`, `YouTube`, `LinkedIn`, `X / Twitter`, `Facebook` |
| `experienceLevel` | enum | `Just getting started (0–3 months)`, `Consistent beginner (3–6 months)`, `Intermediate (6–18 months)`, `Experienced (2+ years)`, `On-and-off` |
| `postingFrequency` | enum | `Daily`, `A few times a week`, `Weekly`, `A few times a month`, `Rarely` |
| `mainGoal` | enum | `Grow my audience`, `Be more consistent`, `Improve my content`, `Increase engagement`, `Build my business` |
| `biggestChallenge` | enum | `Staying consistent`, `Running out of ideas`, `Finding time`, `Editing content`, `Growing an audience` |

### 1.2 Stage 2 — `api/src/challenge-setup/challenge-setup.schemas.ts`

| Field | Type | Exact options / constraints |
|-------|------|-----------------------------|
| `platforms` | enum[] | min 1, max 2 of: `Instagram`, `TikTok`, `YouTube`, `LinkedIn`, `Facebook`, `X (Twitter)`, `Pinterest`, `Other` |
| `postingGoal` | enum | `Daily`, `5 times per week`, `3–4 times per week`, `1–2 times per week`, `Just getting started` |
| `weeklyCommitment` | int | 1–7 (days per week) |
| `availableDays` | enum[] | min 1 of: `Monday` … `Sunday` |
| `sawTestimonial` | boolean | |
| `nicheDefined` | enum | `Yes`, `Partially`, `Not yet` |
| `contentType` | enum | `Educational`, `Entertainment`, `Lifestyle`, `Business`, `Personal Brand`, `Product Reviews`, `Tutorials`, `Vlogs`, `Other` |
| `followerRange` | enum | `0–100`, `101–500`, `501–1,000`, `1,001–5,000`, `5,001–10,000`, `10,000+` |
| `instagramConnected` | boolean | |
| `milestone` | string | trimmed, max 500 chars |

### 1.3 Platform label mismatch (do not ignore)

Stage 1 persists **`X / Twitter`**.  
Stage 2 persists **`X (Twitter)`**.

These are different raw strings. The decision-tree matrix must state
explicitly whether Stage 1 and Stage 2 platform choices are:

- separate signals (never compared as equal without normalization), or
- the same signal after an approved normalization map.

Until Product decides, implementations must not silently treat them as equal.

Stage 2 also includes `Pinterest` and `Other`, which Stage 1 does not.

---

## 2. Programme slug registry

### 2.1 Slug generation and lock rule

1. Product supplies the **approved programme title**.
2. Engineering derives a candidate slug: lowercase, spaces → hyphens, strip
   non-alphanumeric characters except hyphens
   (example: `First Take` → `first-take`).
3. Product may adjust the slug **only before first publication** in Payload.
4. After first publish, the slug is **permanently locked**. Renaming breaks
   the CMS ↔ matcher contract.

Do not invent titles or slugs for unpublished programmes. Do not use
`30-day-foundation`, `15 Day Jumpstart`, `30 Day Growth`, or any synthetic /
placeholder catalogue entry as a matching outcome.

### 2.2 Phase 1 programmes (six required)

| # | Approved title | Candidate / locked slug | Payload publication | Tree leaf IDs | Product owner |
|---|----------------|-------------------------|---------------------|---------------|---------------|
| 1 | First Take | `first-take` (**confirmed / locked**) | Published (local seed + mirror) | **REQUIRED — TBD** | **REQUIRED — TBD** |
| 2 | **REQUIRED — TBD** | derived after title approval | **REQUIRED — TBD** | **REQUIRED — TBD** | **REQUIRED — TBD** |
| 3 | **REQUIRED — TBD** | derived after title approval | **REQUIRED — TBD** | **REQUIRED — TBD** | **REQUIRED — TBD** |
| 4 | **REQUIRED — TBD** | derived after title approval | **REQUIRED — TBD** | **REQUIRED — TBD** | **REQUIRED — TBD** |
| 5 | **REQUIRED — TBD** | derived after title approval | **REQUIRED — TBD** | **REQUIRED — TBD** | **REQUIRED — TBD** |
| 6 | **REQUIRED — TBD** | derived after title approval | **REQUIRED — TBD** | **REQUIRED — TBD** | **REQUIRED — TBD** |

Only row 1 is complete enough to appear in code. Encoding a six-slug registry
before Product fills rows 2–6 would invent outcomes the ticket forbids.

---

## 3. Decision tree matrix

**Status:** Not supplied.

Product must provide an exhaustive client decision tree. Engineering will
transcribe it into stable kebab-case node IDs without collapsing or
optimizing branches.

### 3.1 Required shape (to be filled)

For every **branch** node:

| Branch ID | Classifier (which field / normalized category) | Classifier outcome | Next node ID |
|-----------|------------------------------------------------|--------------------|--------------|
| … | … | every possible outcome listed | … |

For every **leaf** node:

| Leaf ID | Programme slug (must be one of the six) |
|---------|-----------------------------------------|
| … | … |

Rules:

- An explicit Product catch-all branch is allowed if named and listed.
- An implicit implementation fallback is **not** allowed.
- Every classifier outcome must map to exactly one next node.
- Every leaf slug must be one of the six approved Phase 1 slugs.

### 3.2 Tree content

**REQUIRED — TBD by Product.** No branches or leaves are invented in this
draft.

---

## 4. Field classification for `phase-1-v1`

Until Product revises this table, Engineering proceeds with the ticket and
user-approved assumptions below.

| Field | Source | Classification | Notes |
|-------|--------|----------------|-------|
| `stage1.name` | Stage 1 | ignored-v1 | Required for schema completeness; not a branch |
| `stage1.userType` | Stage 1 | **REQUIRED — TBD** | |
| `stage1.region` | Stage 1 | **REQUIRED — TBD** | |
| `stage1.timezone` | Stage 1 | **REQUIRED — TBD** | |
| `stage1.platforms` | Stage 1 | **REQUIRED — TBD** | See §1.3 label mismatch |
| `stage1.experienceLevel` | Stage 1 | **REQUIRED — TBD** | Current placeholder matcher uses beginner values for First Take only |
| `stage1.postingFrequency` | Stage 1 | **REQUIRED — TBD** | |
| `stage1.mainGoal` | Stage 1 | **REQUIRED — TBD** | |
| `stage1.biggestChallenge` | Stage 1 | **REQUIRED — TBD** | |
| `stage2.platforms` | Stage 2 | **REQUIRED — TBD** | See §1.3 |
| `stage2.postingGoal` | Stage 2 | **REQUIRED — TBD** | |
| `stage2.weeklyCommitment` | Stage 2 | normalization (assumed) | **Days-per-week signal** for matching (ticket) |
| `stage2.availableDays` | Stage 2 | ignored-v1 | Weekday identities are scheduling-only; must not affect match |
| `stage2.sawTestimonial` | Stage 2 | **REQUIRED — TBD** | |
| `stage2.nicheDefined` | Stage 2 | **REQUIRED — TBD** | |
| `stage2.contentType` | Stage 2 | **REQUIRED — TBD** | |
| `stage2.followerRange` | Stage 2 | **REQUIRED — TBD** | |
| `stage2.instagramConnected` | Stage 2 | **REQUIRED — TBD** | |
| `stage2.milestone` | Stage 2 | **REQUIRED — TBD** | Free text; likely ignored-v1 unless Product says otherwise |
| `programme.track` | CMS presentation | ignored-v1 | **Presentation-only.** Not a user answer. Must not drive selection |

### 4.1 Resolved assumptions (Engineering + user)

- `weeklyCommitment` is the days-per-week matching signal.
- Specific identities in `availableDays` do **not** affect matching.
- `track` is **presentation-only** (not a tree branch).

### 4.2 Still open

- Which Stage 1 / Stage 2 fields are `branch` vs `normalization` vs
  `ignored-v1` for every field marked TBD above.
- Whether Stage 1 and Stage 2 platform arrays are one signal after
  normalization (§1.3).

---

## 5. Acceptance fixtures

**Status:** Not supplied.

Product must provide one complete, schema-valid Stage 1 + Stage 2 profile for:

- every tree leaf;
- every numeric / category boundary (value immediately on each side);
- every option in any grouped enum branch (not one representative per group).

Fixture table template (rows will be copied unchanged into automated tests):

| Fixture ID | Stage 1 (complete JSON) | Stage 2 (complete JSON) | Expected leaf ID | Expected programme slug |
|------------|-------------------------|-------------------------|------------------|-------------------------|
| **REQUIRED — TBD** | … | … | … | one of the six |

No fixture may expect `30-day-foundation`, Jumpstart, Growth, or any
synthetic slug.

---

## 6. Out of scope for this version

- CMS-authored matching conditions, priorities, scoring, or tie-breaks.
- Generic rules DSL or generic fallback programme.
- Rematching or backfilling already assigned users without separate Product
  approval.
- Client-side matching decisions.
- Using incomplete or placeholder catalogue programmes as match outcomes.

---

## 7. Sign-off

| Role | Name | Date | Decision |
|------|------|------|----------|
| Product | | | Pending |
| Content | | | Pending |
| Engineering | | | Pending — draft prepared; tree not encoded |

**Do not start implementation Tasks 2–10 of the matching plan until all three
rows are approved and every REQUIRED gap in §§2–5 is filled.**

---

## 8. Missing Product inputs (blocker list)

Engineering stops after this draft. The following must be supplied before the
decision tree is implemented:

1. **Five remaining Phase 1 programme titles** (and optional slug adjustments
   before first publish). Only **First Take** / `first-take` is confirmed.
2. **Payload publication plan** for each of the six programmes (when each
   slug will exist as published mirror content).
3. **Exhaustive decision tree**: every branch ID, classifier, classifier
   outcome → next node, and every leaf ID → slug.
4. **Field classification** for every Stage 1 and Stage 2 field
   (`branch` / `normalization` / `ignored-v1`), beyond the resolved
   `weeklyCommitment`, `availableDays`, and `track` assumptions.
5. **Platform signal decision**: how `X / Twitter` (Stage 1) relates to
   `X (Twitter)` (Stage 2), and whether Stage 1/Stage 2 platforms are one
   signal or two.
6. **Numeric/category boundary semantics** for every classifier that uses
   ranges or ordered enums.
7. **Complete acceptance fixtures**: one profile per leaf and per boundary /
   enum option, with expected leaf ID and programme slug.
8. **Product owners** named for each programme row in §2.2.
9. **Sign-off** from Product, Content, and Engineering on this document.

Until then, the placeholder scorer remains non-authoritative production
behaviour, and no `phase-1-v1` tree code should ship.
