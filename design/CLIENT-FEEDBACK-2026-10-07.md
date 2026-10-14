# Client feedback — 7 October 2026 round

Source: Figma `Contentual.ai - Feedback` (file `tlf4tHXhSY6AjHIKTQK6um`, page "Feedback V1").
Frames are screenshots of the live site and of the `design/index.html` prototype, with
comments pinned on them. The updated prototype in `design/` is the design team's response.

Decisions taken with the product owner (14 Oct 2026):
- Dashboard keeps the **Daily cockpit** concept; the 3-concept switcher is removed.
- Planning is rebuilt as **Content Compass** UI on sample data (no niche-data backend yet),
  keeping the existing ideas/notes/outputs features under an "Ideas & Notes" tab.

Status: `[x]` done in `web/` · `[~]` partial / needs follow-up · `[ ]` open

## Global
- [x] `contentual.studio` wordmark on the landing page; browser tab title "Contentual.studio" (515:118)
- [~] Em dashes removed from all UI copy in `web/` (501:83). **Follow-up:** programme/lesson copy authored in the CMS still contains em dashes — needs a content pass.
- [x] Page titles unified at 32px (dashboard greeting, page headers, Programs, Analytics sections, Daily Tasks) (501:83, 510:99, 510:103, 510:104, 501:91)
- [x] Login collage: gaps between tiles are white throughout in light mode, black only in dark mode (510:106, 510:107)

## Login / landing (501:81)
- [x] Landing restored to the multi-image cover collage (from `landing-preview.html`)

## Onboarding & matching
- [x] Completion pop-up restyled (dark blurred backdrop, accent bar, white type, no card); copy "Thank You! Let's get your journey started. Welcome to Contentual." (501:85)
- [x] Welcome video card: background restored, heading "Welcome to Contentual" (501:86)
- [x] Static Cee behind the animation (501:82) — the prototype's fallback image; production hides its fallback once the Lottie loads
- [x] Cee no longer cropped on the statistic screen: lifted above the fixed background, and the step uses an opacity-only fade (501:89)
- [~] Lightbulb animation on match (510:92): `CeeMascot` supports an `idea` expression and the matching screen uses it. **Blocked on asset:** `web/public/brand/cee/cee_idea.json` was never delivered; until it exists Cee falls back to the "yes" nod.
- [x] Matching screen background + glow behind Cee
- [x] Recommendations: title "Here are some suggested challenges for you based on your unique profile" at platform scale (510:93)
- [x] Recommendations: selector carousel — matched programme centred, eligible alternatives either side, arrows + dots; "Get Started" acts on the focused programme (510:93)

## Programme landing (510:96, 510:97) — prototype Sample 3
- [x] Difficulty and experience level chips on the cover image
- [x] Removed the old split orange video banner and "Track your daily tasks / View Here" block
- [x] Fact tiles with icons (target, clock, list)
- [x] "How it works" as orange 1-2-3 steps, each a summary paragraph + bullets
- [x] Video as a thumbnail with "Watch our breakdown video to get started!" header above; loads Vimeo on play
- [x] Closing CTA "Start your programme" / "Get Started"

## Dashboard — active programme (501:83, 501:84)
- [x] Concept switcher removed; Daily cockpit only
- [x] "Up next" under "Today's task"; Weekly momentum under the check-in
- [x] Programme history moved to the bottom
- [x] Green on completed days — now driven by logged outcomes (Done / Skipped / Not logged / Rest) instead of the calendar
- [x] "Cee AI" on one line in the sidebar; "COMING SOON" capitalised

## Dashboard — no programme (510:101)
- [x] Sample tabs and old hero/insight/"Browse Popular Challenges" blocks removed
- [x] Image-backed feature card with eyebrow, title, subtitle and the CTA kept
- [x] "Choose Your First Programme" vs "Choose Your Next Programme" from the user's programme history
- [x] Explore / Setup / Guide rows tick off once visited; "Connect your accounts" ticks from the real Instagram connection
- [x] "Programmes to get you started": up to 3 startable programmes from the eligible list

## Programs (0:1, 510:99, 510:103, 510:104, 510:105)
- [x] "All Programmes" tab after Achievements; when no programme is active it is the only (first) tab instead of a redirect
- [x] Overview: "How the programme works" with orange 1-2-3 icons (510:99)
- [x] Overview + Achievements: "Potential Achievements" using the yellow enamel badge artwork (510:99)
- [x] Daily Tasks: title "Daily Tasks", legible tile text, green completed state from logged outcomes, day-type label (Push/Protect/Recharge) on each tile (510:104, Sept 23)
- [x] Studio (510:105): content no longer centred in a max-width column; aligned with other pages
- [~] Covers: new prototype covers mapped to `plateau-breaker`, `youtube-deep-dive`, `thirty-day-foundations`. **Follow-up:** other catalogue programmes still use the generic image until their artwork is chosen.

## Achievements (Sept 23, 430:48, 430:49)
- [x] Title "Potential Achievements"; "NEXT POSSIBLE BADGE" label; larger badge art
- [x] Day type shown in the date tiles ("Push", "Protect", "Recharge")

## Analytics (501:91)
- [x] Axis labels pinned at 10px

## Planning (510:114)
- [x] Content Compass tab (default) on sample data, clearly labelled as a preview: niche + Niche view / Me vs niche, platform and period filters, KPI tiles, topic compass radar with biggest gaps, winning formats, rising topics, hooks, engagement heatmap with best slots, opportunity gaps. Existing outputs/notes/ideas live under "Ideas & Notes".
- [ ] **Follow-up:** niche analysis backend to replace `web/src/components/planning/compass/compass-data.ts`; Compass signals on idea cards depend on it.
