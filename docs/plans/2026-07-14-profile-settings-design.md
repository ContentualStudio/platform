# Avatar-triggered profile and settings design

## Scope

Implement the `contentual_update` profile flow as an authenticated production surface. The top-right avatar opens the handoff's two-action Profile/Logout menu. Profile navigates to `/settings/profile`; the settings shell exposes Profile, Linked accounts, Your journey, Notifications, and Account as URL-addressable sections.

The current backend can support profile identity, region/timezone, avatar storage, theme (client-owned), and logout. Those are wired end to end. Linked accounts, journey history, notification persistence, billing, referrals, export, and deletion do not yet have complete domain APIs, so their tabs render the handoff structure with explicit empty/coming-soon states and links to currently available flows where useful. They do not display fabricated user data.

## Architecture

`ProfileModule` remains the owner of user-facing profile data. `UserProfileEntity` gains nullable `bio` and `avatarKey` columns. A migration adds both columns. `PATCH /profile/me` validates and updates display name, bio, region, and timezone. `POST /profile/me/avatar` accepts a multipart `file`, validates it through `StorageService`, uploads it to the existing user prefix, persists its CDN URL on the Better Auth user row, stores the object key on the profile row, and removes the previous object. `DELETE /profile/me/avatar` clears the image and deletes the stored object when present.

The web app extends its shared Zod response contract, uses a focused `profile.service.ts` for reads and writes, and refreshes the App Router after mutations so the server-loaded persistent header receives current data. The settings route is a server component that validates the section slug and supplies the cached authenticated profile to a client settings experience. The avatar menu uses the existing Radix popover primitives and existing logout cleanup path.

## UI and responsive behavior

The menu follows the handoff: 44px avatar trigger, 200px menu, 16px radius, right aligned with an 8px offset, Profile and destructive Logout rows, 150ms motion, and light/dark surfaces. Settings uses the existing Contentual tokens, the Settings eyebrow and 32px title, an orange-underlined tab row, compact inputs, pill actions, and restrained section spacing. Tabs scroll horizontally inside their own container on narrow screens so the page itself never overflows. Reduced-motion users receive no decorative transitions.

## Error handling and tests

API schema tests cover accepted and rejected profile updates. Service tests cover identity/profile persistence, avatar replacement, failed upload safety, and avatar removal. Web pure-contract tests cover settings section parsing and profile payload validation; browser verification covers the interactive menu, routing, form, responsive layout, and dark theme. All mutations are authenticated and derive ownership only from the session user.
