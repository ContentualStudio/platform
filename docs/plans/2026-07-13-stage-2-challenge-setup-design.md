# Stage 2 Challenge Setup Design

## Scope

Implement every behavior owned by ClickUp task `86cadfeup` while keeping the programme catalogue, programme content, and Instagram connection as local mocks. The mock boundaries must remain replaceable by the future Matching, Content Platform, and Instagram integrations.

## Data flow

The web questionnaire continues to persist one answer at a time so interrupted users can resume. Partial saves never complete Stage 2 and never run the matcher. The final **Finish & Match Me** action calls a dedicated completion endpoint. The API loads the authenticated user's saved Stage 2 row and Stage 1 profile, validates the complete required answer set, invokes the matcher with a combined Stage 1/Stage 2 input, and atomically records `setupCompletedAt`, `assignedProgrammeId`, and `programmeAssignedAt`. A failure before the transaction completes leaves saved answers intact and records no completion or assignment.

## Web behavior

The platform step caps selection at two in the component and schema, prevents a third choice, and displays a clear limit hint. Non-Instagram choices remain selectable and display **Coming soon**. The Instagram step preserves the current mock behavior, displays the saved connected/skipped state, and never blocks progression. Weekly commitment remains constrained to 1–7. Milestone is optional and blank is valid.

The first Back action returns to `/dashboard`; later Back actions move to the prior question. The page uses a route-level loading skeleton while server-loaded answers are pending. Field-level hints explain invalid or capped values, save/match errors preserve local answers, and the final action shows a spinner while matching. A successful final submission routes directly to `/challenge-setup/welcome`.

## Mock integration boundary

`matchProgramme` remains deterministic and local, but accepts a combined Stage 1/Stage 2 input. Programme content remains the current mock catalogue until the content platform is connected. No UI or orchestration code references programme names.

## Testing

API tests cover partial-save non-completion, full final validation, combined matcher input, atomic milestone assignment, fallback assignment, and failed matching. Web tests focus on pure selection and resume/navigation helpers where possible. The existing Node test runner import problem is corrected so regression tests execute before builds and lint verification.
