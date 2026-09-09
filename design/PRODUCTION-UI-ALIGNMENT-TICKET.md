# [Production UI Alignment] As a Contentual user, I want the production interface to match the approved responsive design

## Overview

Update the production Contentual interface to match the approved design export across authentication, onboarding, programme setup, the protected application shell, Home, Programs, Analytics, Studio, Cee, and Journey settings. Preserve existing working product behavior and real data integrations while replacing outdated layouts and placeholders with the designed responsive, interactive states.

Sources:

- `design/PRODUCTION-UI-UPDATE-AUDIT.md` — production comparison and prioritized gap analysis
- `design/index.html` — executable visual and interaction reference
- `design/DESIGN-HANDOFF.md` — client feedback, responsive matrix, and fidelity requirements
- `design/DESIGN-MANIFEST.json` — required states, responsive behavior, and implementation checklist
- Current production implementation under `web/src`, with supporting behavior reviewed under `api/src` and `cms/src`

## Functional Requirements

### UI Components

#### Responsive application shell

- Provide persistent access to Home, Programs, Analytics, Planning, and Studio at every supported viewport.
- At the approved mobile/tablet breakpoint, replace the hidden desktop sidebar with the designed fixed five-item bottom navigation.
- Include route-aware active states, orange focus/selection treatment, dark-theme treatment, safe-area spacing, and sufficient content clearance above the bottom navigation.
- Use compact responsive page gutters instead of desktop padding on narrow screens.
- Align the desktop sidebar width and page geometry with the final approved design and update loading skeletons to prevent layout shift.

#### Active Home dashboard

- Replace the older challenge-summary layout with the designed daily execution dashboard.
- Include the interactive week/day selector and clear completed, active, upcoming, and unavailable day states.
- Show the current task with its title, instructions or checklist, progress, status, and primary action.
- Include a daily outcome check-in, optional reflection, save state, success or celebration feedback, streak, and programme progress.
- Include “Up next” and weekly momentum summaries.
- Use the approved concept 1 + 3 hybrid: Daily cockpit's task/check-in workflow with Momentum board's compact week/status presentation and hierarchy.
- Present dates before programme status, then “Up next” and weekly momentum before the task/check-in row.
- Gate the completed check-in until the task checklist is finished; keep skipped available as an explicit alternative.
- Do not expose the design-comparison switcher in production.

#### Studio

- Replace the generic Studio placeholder with the designed Studio home and Browse Library surfaces.
- Show programme context, recommended “For You” lessons, a browse entry point, and contextual task-to-lesson nudges.
- Provide lesson cards with authored title, summary, format, platform/topic context, availability, and matched or premium status where supported.
- Support the approved skill, platform, topic, and format filtering model, including clear filters and result count.
- Include loading, error, empty-results, unavailable-content, locked/premium, and populated states.
- Open video, reading, and downloadable-resource lessons in the appropriate accessible detail dialog or mobile sheet.
- Provide working media/resource actions and a clear upgrade path when premium gating is enabled.
- Use real authored CMS content and do not ship the prototype’s sample lesson data as production content.

#### Cee

- Replace the generic Cee placeholder with the approved animated “Coming soon” screen.
- Use the supplied Cee animation, “Meet Cee.” presentation, radial accent treatment, and approved passive copy.
- Remove language and controls that promise or imply AI planning, prompting, chat, or coaching functionality in V1.
- Use “Cee” as the navigation label unless the existing “Cee AI” naming is explicitly retained by product.

#### Onboarding and programme setup

- Replace the small static character image in onboarding and challenge setup with the approved Cee animation at the designed responsive scale.
- Align progress indicators, content width, spacing, and responsive layout with the export.
- Add current social-platform marks to platform selection rows while preserving truthful “Coming soon” availability.
- Replace the posting-commitment number grid with the designed decrement/current-value/increment stepper.
- Prevent selection of more posting weekdays than the chosen weekly commitment and explain the limit accessibly.
- Replace the rotating blank testimonial with the single approved CreatorIQ quote and illustrated background.
- Replace the generic matching spinner with the animated two-stage matching experience and the “personalised programme is ready” transition.
- Add Cee and the supplied challenge artwork to the recommendation state while preserving real programme information and assignment behavior.
- Retain validation, disabled, submitting, error, back, and reduced-motion states throughout the flow.

#### Journey settings and achievements

- Apply the larger designed profile identity, bio, social marks, follower statistics, and actions treatment.
- Add the Bronze, Silver, Gold, Platinum, and Champion progression rail and champion artwork.
- Add the achievement summary and recently unlocked area.
- Render the full 30-badge catalogue grouped and filterable by Consistency, Programme, Growth, Community, and Marketplace.
- Use the refreshed medal artwork already supplied to production.
- Display marketplace badges with missing final artwork as explicit pending states.
- Distinguish earned, locked, and pending badges without inventing earned counts, XP, dates, or recent unlocks when data is unavailable.
- Use the designed responsive badge grid: five columns at wide sizes, three at tablet sizes, and two on compact screens.

#### Programs task integration

- Extend Daily Tasks checklist rows with contextual actions supported by the task type, including “Add to idea list,” “View examples,” and “Add post link.”
- Route “Add to idea list” to an appropriate Planning workflow with relevant task context.
- Route “View examples” to the Studio lesson linked to the programme task.
- Only render “Add post link” when a real input and persistence workflow are available.
- After completing an eligible task, show an accessible, dismissible nudge to the related Studio lesson.
- Preserve the existing Overview, Daily Tasks, and Achievements tab structure, real programme content, and responsive task states.

#### Authentication

- Use approved Contentual.ai naming in the login heading instead of “Log in to Cee.”
- Allow login and signup routes to start on their designed initial collage image and quote while preserving the approved diagonal tile-flip sequence.
- Keep the existing approved imagery, favicon, quote styling, six-second motion timing, responsive split layout, and reduced-motion behavior.
- Show only authentication providers that are genuinely configured. Facebook and Apple controls must not be added as non-functional design-only buttons.
- Preserve email-code and Google authentication loading, validation, retry, legal-link, and account-switch states.

#### Empty Home dashboard

- Match the designed first-use Home hierarchy of challenge setup, insights entry point, and popular challenges.
- Remove or deliberately reposition the additional analytics snapshot that currently interrupts this hierarchy after product confirms whether it remains required.
- Ensure all displayed challenge and connection actions navigate to working destinations and are not decorative controls.

#### Analytics

- Preserve the existing real Instagram connection, empty/error states, growth states, tabs, performance cards, and plan comparison until the V1 platform decision changes.
- Display the connected account identity and handle from real account data.
- Make KPI names and values appropriate to the connected platform rather than hard-coded to the contradictory YouTube example in the export.
- Do not relabel Instagram data as YouTube data or expose unsupported platform analytics.

#### Cross-cutting visual and interaction quality

- Preserve the approved light/dark color system, Contentual orange accent, typography scale, spacing rhythm, card radii, shadows, and motion character.
- Provide default, hover, focus, pressed, disabled, loading, empty, error, locked, pending, premium, connected, disconnected, and success states wherever the design or workflow requires them.
- Use real product data or honest unavailable states; do not replace missing data with prototype statistics or simulated product functionality.
- Avoid horizontal overflow and clipped content across the complete supported viewport matrix.
- Respect reduced-motion preferences for auth tiles, Cee, the welcome sequence, programme matching, dashboard transitions, and celebrations.
- Preserve semantic headings, accessible names, keyboard navigation, visible focus, dialog focus management, and mobile touch targets.

### Behavior

- Changing a dashboard day refreshes the displayed task and activity state without losing already saved work.
- Completing or skipping a task uses the existing production outcome workflow and reflects the persisted result after navigation or reload.
- Checklist progress and daily reflection survive the intended navigation/reload boundary once their persistence scope is approved.
- A saved daily check-in shows clear success feedback and any approved celebration without blocking the next action.
- Dashboard task, check-in, reflection, streak, and progress state remain consistent as the user moves between days and product routes.
- Studio filters can be combined, cleared, and recovered after an empty or failed result.
- Opening and closing lesson details preserves Studio browse context and restores focus to the initiating control.
- Programme task links open the correct Planning or Studio destination with enough context to continue the workflow.
- Onboarding and programme setup maintain existing validation and do not permit impossible combinations such as more posting days than the weekly commitment.
- Unsupported platforms, auth providers, premium content, achievement values, and Cee features are represented truthfully and cannot be activated accidentally.
- Theme, responsive navigation, and route-active states remain correct across client-side navigation.

### Navigation

- Desktop and mobile navigation provide working links to Home, Programs, Analytics, Planning, and Studio.
- Cee remains reachable from the approved app navigation location but does not appear as an active V1 tool.
- Dashboard task CTAs route to the relevant task, programme, Planning, or Studio destination.
- Studio supports direct links to a lesson when opened from a programme task or nudge.
- Closing a lesson dialog or mobile sheet returns the user to the prior Studio context.
- Back navigation during onboarding and programme setup preserves valid previously entered answers.
- The welcome-video handoff continues to the first-use Home state at the approved point in the onboarding/programme journey.
- Authentication links continue to switch correctly between login and signup without losing error-state clarity.

## Acceptance Criteria

- A user can navigate between all five primary application areas at every supported viewport, including 360px-wide screens.
- The desktop sidebar is replaced by the approved mobile bottom navigation at the final agreed breakpoint, and page content is never obscured by it.
- The protected shell, its loading skeletons, and route content do not shift unexpectedly when user data loads.
- An active-programme user sees the designed daily dashboard workflow rather than the old summary-only dashboard.
- Dashboard day selection, task state, checklist, completion or skip, check-in, reflection, streak, progress, “Up next,” and weekly momentum states are represented.
- Persisted task outcomes remain correct after navigation and reload.
- The dashboard ships as the single approved concept 1 + 3 hybrid with no comparison-only controls.
- Studio no longer renders a generic placeholder and provides home, browse, filters, lesson detail, loading, error, empty, and gated-content states.
- Studio lessons and task links use real authored data, and no prototype sample lesson is presented as production content.
- Cee renders as the approved passive animated “Coming soon” experience with no V1 AI functionality or misleading AI promise.
- Onboarding and challenge setup use the approved Cee animation, platform marks, responsive progress treatment, posting commitment stepper, weekday limit, proof screen, matching state, and recommendation artwork.
- The full Journey badge catalogue is visible with category filters and correct earned, locked, or pending treatment; unavailable gamification data is never fabricated.
- Programme task actions navigate to working Planning, Studio, or post-link workflows and are hidden when their backing workflow is unavailable.
- Authentication uses Contentual.ai naming, route-appropriate collage starting states, and only supported authentication providers.
- The first-use Home page matches the approved hierarchy after the extra analytics snapshot decision is resolved.
- Analytics labels and account identity reflect real connected-platform data; the UI never presents Instagram data as YouTube data.
- Light and dark themes use the approved orange selected, focus, pressed, and toggle states throughout the updated surfaces.
- The UI has no horizontal scrolling, clipped controls, or unreadable card layouts at 360×800, 390×844, 430×932, 600×960, 820×1180, 1024×768, 1366×768, 1440×900, and 1920×1080.
- All updated controls are keyboard accessible, have visible focus and accessible names, and meet the minimum mobile touch-target requirement.
- Motion-heavy experiences provide a reduced-motion alternative without preventing task completion or navigation.
- Loading, error, empty, disabled, success, locked, pending, premium, connected, and disconnected states are visually verified wherever applicable.
- Final light- and dark-theme screenshots at every required viewport have been compared directly with the approved export before the ticket is closed.

## Notes

### Existing foundations to preserve

- The production design tokens and most shared light/dark treatments are already aligned; this ticket does not call for a wholesale design-system rewrite.
- Task listing and complete/skip operations already exist.
- CMS lessons, programme/module lesson relationships, lesson attachments, and task-to-lesson references already exist in the content model and mirrored data.
- Gamification level, streak, and achievement records already exist in storage.
- The approved auth, Cee, programme-cover, social-platform, and badge assets are already present in production.
- Planning and the baseline Programs and Analytics layouts are substantially aligned and should receive targeted integration updates only.

### Data and service dependencies

- Dashboard parity requires persisted task outcomes to be readable with the task list or through a dedicated progress read capability.
- Product must define whether task checklist steps are local-only or durable.
- Daily outcome and reflection need a persistence contract if they must survive navigation or reload.
- Studio needs an authenticated lesson catalogue/detail read capability.
- The lesson content model needs approved metadata for skill, platform, topic, format, premium, and matching filters, or the UI filter set must be reduced to supported data.
- Journey needs an authenticated read capability for level, streak, and earned achievement data.
- “Add post link” needs a defined field and persistence workflow.

### Open decisions

- **Welcome video placement:** handoff prose says after programme matching; executable design and current production place it after stage-one onboarding.
- **Analytics platform:** connected design examples are YouTube-specific, while the design empty state and production integration are Instagram-specific.
- **Primary Platform step:** production includes it; the current design does not.
- **Authentication providers:** design shows Google, Facebook, Apple, and email; production currently supports Google and email.
- **Desktop sidebar width:** confirm whether the design’s 240px rail or production’s 300px rail is final.
- **Empty Home analytics snapshot:** confirm whether the production-only snapshot remains.

### Suggested delivery sequence within this ticket

1. Responsive application shell and mobile navigation.
2. Cee placeholder plus onboarding and matching visual updates.
3. Active dashboard behavior and supporting activity data.
4. Studio content capability and Studio UI.
5. Journey catalogue and gamification reads.
6. Programs integrations, auth refinements, empty Home cleanup, and analytics decision updates.
7. Full responsive, theme, accessibility, state, and screenshot verification.
