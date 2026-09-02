# Production UI Update Audit

**Audit date:** 1 September 2026  
**Design source:** `design/index.html` and `design/DESIGN-HANDOFF.md`  
**Production source:** `web/src`, with `api/src` and `cms/src` checked where a UI state depends on data

## Executive summary

The production app already carries the current Contentual visual foundation, most shared assets, the core onboarding questions, the programme flow, the baseline Programs and Analytics pages, and the Planning workspace. It does not need a wholesale visual rewrite.

The largest remaining differences are concentrated in four areas:

1. The protected app has no mobile navigation once the desktop sidebar disappears.
2. The active dashboard is still the older summary layout and does not contain the designed daily-task workflow.
3. Studio is a generic placeholder instead of the designed lesson library.
4. Cee is a generic, AI-promising placeholder instead of the approved passive branded “coming soon” screen.

Onboarding, programme matching, Journey achievements, authentication, and programme task cards are partially aligned but still need targeted updates. Planning and most of the general design system are already close to the current export.

This was a source-code comparison. Final implementation should still be verified with side-by-side screenshots at every viewport in the handoff matrix.

## Priority definitions

- **P0 — release blocker:** the production experience is unusable at a supported size, is a placeholder for a designed V1 surface, or contradicts an explicit V1 product statement.
- **P1 — high:** a prominent user journey is visually or behaviorally incomplete.
- **P2 — medium:** a smaller fidelity issue, enhancement, or item that first needs a product/design decision.

## Required production updates

| ID | Priority | Surface | Current production state | Required update | Dependency |
|---|---|---|---|---|---|
| UI-01 | P0 | Protected app shell | Sidebar is hidden below `md`; there is no replacement navigation. Shell padding remains `p-10` at all sizes. | Add the designed fixed five-item mobile bottom navigation, safe bottom spacing, compact mobile gutters, active orange treatment, dark mode, focus states, and route-aware selection. Hide the sidebar at the design threshold of 920px. | Frontend only. |
| UI-02 | P0 | Active Home dashboard | `ActiveChallenge` shows a calendar, challenge summary, analytics snapshot, streak, and progress ring. | Replace it with the designed daily workflow: week/day selection, task state, task checklist, task CTA, daily outcome check-in, optional reflection, saved/celebration state, streak/progress, “Up next,” and weekly momentum. | Task APIs partly exist; read-state and reflection support are missing. See data notes. |
| UI-03 | P0 | Studio | `/studio` is a generic `SectionPlaceholder`. | Build the Studio home and Browse Library: programme context, “For You,” cards, skill/platform/topic/format filters, result counts, empty/loading/error states, lesson modal or sheet, video/reading/downloadable-resource bodies, premium gate, and task-to-lesson nudge. | CMS lessons exist, but the production read API and several filter fields do not. |
| UI-04 | P0 | Cee | `/dashboard/cee-ai` promises future “AI-assisted planning” with a generic icon. Sidebar calls it “Cee AI.” | Replace it with the approved animated Cee screen: “Coming soon,” “Meet Cee.”, passive V1 copy, radial accent treatment, and no functional AI affordance or promise. Rename the nav item to “Cee” unless product explicitly keeps the old label. | Frontend only; Cee Lottie assets and a Cee component already exist. |
| UI-05 | P1 | Programme matching and recommendation | Matching is a simple spinner and generic copy. Recommendation has a flat orange icon header. | Use animated Cee, the two-stage matching progress, transition to “Your personalised programme is ready,” then show the recommendation with Cee and the supplied challenge artwork. Preserve loading and reduced-motion states. | Frontend only for the visual sequence; keep existing assignment calls. |
| UI-06 | P1 | Onboarding and challenge setup frame | Both flows use an 80px static PNG. Platform rows are text-only. | Use the approved Cee Lottie at the designed responsive sizes, restore the wider progress geometry, and add current platform marks to every platform choice. Keep “Coming soon” labels truthful to production availability. | Frontend only. |
| UI-07 | P1 | Challenge setup controls | Posting commitment is a 1–7 button grid; selected weekdays are not capped by that commitment. | Change the commitment control to the designed minus/current-value/plus stepper. Prevent users from selecting more days than the chosen weekly commitment and explain the limit accessibly. | Frontend behavior only. |
| UI-08 | P1 | Challenge setup testimonial | A rotating library of quotes appears on a blank background. | Use the single approved CreatorIQ quote and supplied illustrated background from the export. Retain responsive contrast and reduced-motion handling. | Frontend only. |
| UI-09 | P1 | Journey settings | Profile is compact; level is a generic unavailable card; only 8 locked badges appear in a fixed four-column grid. | Apply the larger profile/stats treatment, add the Bronze → Silver → Gold → Platinum → Champion tier rail and champion artwork, add the achievements summary/recent strip, and render the full 30-badge catalogue with category filters and earned/locked/pending treatments. Use 5/3/2-column responsive behavior. | Catalogue/assets are ready. Real XP, levels, recent unlocks, and earned state need a read API. |
| UI-10 | P1 | Programs daily tasks | Tasks and checklist rows exist, but rows only display title/type and a status mark. | Add the designed contextual actions such as “Add to idea list,” “View examples,” and “Add post link.” On relevant completion, show the Studio lesson nudge and route to the matching lesson. Do not render actions when the backing workflow is unavailable. | Requires Planning/Studio integration and task-to-lesson data already present in CMS/task mirrors. |
| UI-11 | P2 | Authentication | Approved imagery and diagonal flip motion are present, but both routes start on the same collage frame. Login says “Log in to Cee.” Signup only exposes Google and email. | Change login copy to the approved Contentual.ai wording and let auth mode choose its designed initial image/quote state. Add Facebook and Apple only if those providers are actually supported; otherwise reconcile the export instead of shipping fake buttons. | Product/auth capability decision for Facebook and Apple. |
| UI-12 | P2 | Empty Home dashboard | The production first-use Home inserts an additional analytics snapshot between the two hero cards and popular challenges. | Remove or deliberately reposition that extra snapshot to match the export; the “View Your Insights” hero already supplies the designed analytics entry point. | Product confirmation recommended because this appears to be an intentional earlier addition. |
| UI-13 | P2 | Desktop shell geometry | Production sidebar is 300px; the current design uses a fixed 240px rail. | Return the desktop rail to 240px and validate page gutters from 921–1920px, unless the wider rail was explicitly approved after the export. Update skeleton geometry with the shell. | Design/product confirmation if 300px was intentional. |
| UI-14 | P2 | Analytics identity and KPI labels | Production is correctly wired to Instagram data. The latest export shows a YouTube handle/KPIs in the connected state while its own empty state still says “Connect Instagram.” | Do not blindly port the YouTube copy. Decide the V1 platform source first. Then make the account handle and KPI labels data-driven for that platform while keeping the designed layout and state treatments. | Product decision plus analytics API support for any platform beyond Instagram. |

## Detailed notes by surface

### 1. Global shell and responsive behavior

Design reference: `.sidebar`, `.home-content`, `.mobile-app-nav`, and the media rules at `max-width: 920px` in `design/index.html`.

Production files:

- `web/src/components/dashboard/protected-shell.tsx`
- `web/src/components/dashboard/sidebar.tsx`
- `web/src/components/dashboard/shell-skeletons.tsx`

The most serious current defect is navigational rather than cosmetic: at widths below 768px the production sidebar disappears and no route navigation remains. The export switches from a 240px fixed sidebar to a five-route floating bottom bar at 920px. The mobile bar covers Home, Programs, Analytics, Planning, and Studio; content reserves space above it.

Acceptance details:

- Account for device safe-area insets and never cover page actions.
- Keep all five labels visible at 360px without horizontal overflow.
- Use `aria-current="page"`, visible keyboard focus, and at least a 44px effective touch target.
- Match the dark translucent surface and orange active state.
- Reduce content padding progressively rather than carrying desktop `p-10` onto compact screens.
- Update the shell skeleton at the same time so loading does not shift the layout.

### 2. Active dashboard

Design reference: `#dashboardScreen`, its three dashboard variants, and the `applyDashboardVariant`, `showDashboardDay`, `toggleDashboardStep`, `selectDashboardOutcome`, and `saveDashboardActivity` functions in `design/index.html`.

Production files:

- `web/src/app/(protected)/(app)/dashboard/page.tsx`
- `web/src/components/dashboard/active-challenge.tsx`
- `web/src/components/dashboard/challenge-calendar.tsx`

The current production component reflects an older dashboard. The current export is a daily execution surface, not just a progress summary. Build one shared state model first, then render the selected layout around that model.

The export contains three layouts for comparison: **Daily cockpit**, **Visual focus**, and **Momentum board**. A production release normally should not expose a design-comparison control unless that is intentional. Pending a final selection, implement the shared workflow and use Daily cockpit as the default because it is the balanced base layout. Preserve the other two as variants only if product wants the live switcher shipped.

Data support found:

- `GET /programme-tasks` returns authored tasks.
- `POST /programme-tasks/:taskId/complete` and `/skip` persist final task outcomes.
- Task records can already reference `lessonId`.

Data support still needed for full parity:

- Return the current user’s persisted task outcomes with the task list or via a progress endpoint. Production currently derives calendar progress from dates, not recorded outcomes.
- Define whether the UI checklist is merely local progress or durable per-step progress. The current API stores only complete/skip at task level.
- Add a durable daily check-in/reflection contract if “Great / Average / Rough” and the optional note must survive navigation.
- Decide whether dashboard layout preference is a local preference or whether only one final concept ships.

### 3. Studio

Design reference: `#studioScreen`, `#studioBrowseScreen`, the lesson dialog, task nudge, and the Studio data/filter functions in `design/index.html`.

Production file: `web/src/app/(protected)/(app)/studio/page.tsx`.

The repository is better prepared than the placeholder suggests:

- Payload has a `lessons` collection with title, slug, summary, rich-text body, and ordered attachments.
- Lessons are mirrored into the API database as `studio_lessons`.
- Programmes and modules reference lessons.
- Programme tasks can reference a lesson.

The missing pieces are a production lesson read endpoint and enough authored metadata for the designed catalogue. The export filters by skill, platform, topic, and format and has premium/matched states; those fields are not present in the current Lesson collection. Add them to the content model or consciously derive a smaller supported filter set. Do not hard-code the prototype’s ten sample lessons as production truth.

### 4. Cee

Design reference: `#ceeScreen` and `.cee-pg` in `design/index.html`.

Production files:

- `web/src/app/(protected)/(app)/dashboard/cee-ai/page.tsx`
- `web/src/components/dashboard/sidebar.tsx`
- existing Cee animation component and `/web/public/brand/cee/*.json`

The correction is small but product-significant. The handoff explicitly says Cee has no AI functionality in V1. The current production copy implies the opposite. Use the approved passive text and animation, with no prompt box, CTA, mocked chat, or implied functionality.

### 5. Onboarding and programme setup

Production files:

- `web/src/components/onboarding/onboarding-flow.tsx`
- `web/src/components/onboarding/platforms-step.tsx`
- `web/src/components/challenge-setup/challenge-setup-flow.tsx`
- `number-stepper-step.tsx`, `weekday-step.tsx`, `testimonial-step.tsx`
- `loading-screen.tsx`, `recommendation-screen.tsx`

The question order and most selection styling are already close. Updates should focus on character scale/motion, platform marks, the commitment control, the proof screen, and the matching/recommendation bridge.

Keep production availability honest. The design visually includes all major platform marks, but production currently treats only Instagram as live. Brand icons should be added without making unsupported platforms look connectable.

The production flow also contains a separate Primary Platform step that is absent from the current export. Because it may be required by the assignment model, do not remove it based on a visual diff alone. Product/design should either approve the extra production step or add it back to the source-of-truth design.

### 6. Journey and achievements

Design reference: `#settingsJourney` in `design/index.html` and `design/assets/badges/`.

Production file: `web/src/components/settings/journey-settings.tsx`.

All completed medal artwork is already copied to `web/public/brand/badges/`, including the five level medals. The current production catalogue uses only eight assets. Build the full 30-item catalogue from the export:

- Consistency: 8
- Programme: 6
- Growth: 10
- Community: 3
- Marketplace: 3 pending artwork

The API already stores `user_level`, `user_streak`, and `user_achievement`, but the gamification module has no authenticated read endpoint. Until that endpoint exists, the frontend may safely render the exact full catalogue in locked/pending states; it must not invent “7/30,” XP, earned dates, or recent unlocks from the prototype.

### 7. Programs integration

Production file: `web/src/components/programs/programs-view.tsx`.

Overview, Daily Tasks, and Achievements match the baseline structure. The current export adds small workflow links and a completion-triggered Studio nudge. Implement actions through real destinations:

- “Add to idea list” should open or prefill the appropriate Planning idea workflow.
- “View examples” should open the task’s linked Studio lesson.
- “Add post link” needs a real field and persistence contract, not a decorative button.
- Completing a task with a linked lesson should make the nudge accessible and dismissible.

### 8. Authentication

Production files:

- `web/src/components/auth/auth-flow.tsx`
- `web/src/components/auth/auth-collage.tsx`
- `web/src/components/auth/email-auth-screen.tsx`
- `web/src/components/auth/signup-start-screen.tsx`

The approved creator imagery, quote library, diagonal tile flip, six-second timing, Contentual favicon, and responsive removal of the collage are already present. The remaining work is narrow: approved Contentual.ai copy, route-specific starting imagery/quote, and a decision about unsupported provider buttons.

### 9. Analytics

The production Analytics implementation has the real Instagram connection and metrics contract and broadly matches the export’s cards, growth states, tabs, and plan comparison. The design source is internally inconsistent: its connected header and KPI set are YouTube-specific, while its empty state still requests Instagram. Treat this as an unresolved design decision, not a front-end defect to “fix” by changing labels.

Once the V1 source platform is confirmed, the connected header should display the real connected account/handle and the platform-appropriate KPI set.

## Already aligned or close enough for targeted QA

These areas do not currently justify a design-driven rebuild:

- Core light/dark color tokens, orange accent, foreground/background/surface hierarchy, and most control states.
- Landing-page structure.
- Auth split layout, approved imagery, quote tiles, and flip motion.
- Stage-one onboarding question content and submission flow.
- Welcome video visual treatment and controls.
- Programme intro/welcome page.
- Programs Overview, Daily Tasks, and Achievements baseline layout.
- Analytics connection/error/empty states, performance cards, tabs, and plan comparison structure, subject to the platform decision above.
- Planning output library, notes, and idea workspace.
- Settings tabs other than Journey.
- Current Cee, social-platform, programme-cover, auth, and badge asset bundles.

“Aligned” here means the source structure and intended behavior are close; it is not a substitute for screenshot comparison.

## Source-of-truth conflicts to resolve

These contradictions should be decided before the relevant production code is changed:

1. **Welcome video placement.** `DESIGN-HANDOFF.md` says it appears after programme matching. The executable design calls it immediately after stage-one onboarding, and production currently follows that executable behavior. Keep production as-is unless product explicitly chooses the handoff prose.
2. **Analytics platform.** The connected design is YouTube-specific while the design’s empty state and production integration are Instagram-specific.
3. **Primary Platform step.** Production includes it; the current design does not.
4. **Auth providers.** Design shows Google, Facebook, Apple, and email; production supports Google and email.
5. **Dashboard concept switcher.** Confirm whether the comparison switcher itself ships or whether one dashboard concept is selected for production.

## Recommended implementation order

1. Fix the responsive shell and mobile navigation first; it affects every protected route and every later screenshot review.
2. Replace the Cee placeholder and complete the onboarding/matching visual updates; these are largely frontend-only and reuse assets already in production.
3. Build the active dashboard state model and daily workflow, using current task APIs while the missing read/check-in contracts are added.
4. Add the Studio API/content metadata, then implement Studio and its task/programme integrations.
5. Expand Journey to the full catalogue and tier layout; connect real earned/XP data once the gamification read endpoint exists.
6. Finish the auth, empty-dashboard, sidebar-width, and analytics decision items.
7. Run the full responsive and interaction acceptance pass.

## Final acceptance checklist

- Verify light and dark themes at 360×800, 390×844, 430×932, 600×960, 820×1180, 1024×768, 1366×768, 1440×900, and 1920×1080.
- Confirm no horizontal overflow, clipped controls, or navigation hidden behind the bottom bar.
- Confirm orange selected, focus, pressed, and toggle states throughout both themes.
- Confirm keyboard order, visible focus, accessible names, dialog focus management, and 44px mobile touch targets.
- Confirm reduced-motion behavior for auth tiles, Cee, welcome video, dashboard celebrations, and matching transitions.
- Confirm task completion, skip, check-in, reflection, filters, dismissals, and lesson navigation survive the intended navigation/reload boundary.
- Confirm empty, loading, error, locked, pending, premium, connected, and disconnected states use real production capabilities and never imply unavailable functionality.
- Compare production screenshots directly against the export before closing each surface.

## Primary file map

| Surface | Design anchor | Main production target |
|---|---|---|
| App shell | `.sidebar`, `.mobile-app-nav` | `web/src/components/dashboard/protected-shell.tsx`, `sidebar.tsx` |
| Empty Home | `#homeScreen` | `web/src/app/(protected)/(app)/dashboard/page.tsx` |
| Active Home | `#dashboardScreen` | `web/src/components/dashboard/active-challenge.tsx` |
| Programs | `#programsScreen` | `web/src/components/programs/programs-view.tsx` |
| Analytics | `#analyticsScreen` | `web/src/components/analytics/*` |
| Planning | `#planningScreen` | `web/src/components/planning/*` |
| Studio | `#studioScreen`, `#studioBrowseScreen` | `web/src/app/(protected)/(app)/studio/page.tsx` plus new Studio components |
| Cee | `#ceeScreen` | `web/src/app/(protected)/(app)/dashboard/cee-ai/page.tsx` |
| Journey | `#settingsJourney` | `web/src/components/settings/journey-settings.tsx` |
| Auth | `#loginScreen`, `#signupScreen` | `web/src/components/auth/*` |
| Onboarding | `#onboardingScreen` | `web/src/components/onboarding/*` |
| Challenge setup | `#challengeSetupScreen` and recommendation states | `web/src/components/challenge-setup/*` |
