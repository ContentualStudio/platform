# Profile Settings Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the avatar-triggered profile/settings flow with real profile and avatar API integration.

**Architecture:** Extend the existing Nest `ProfileModule` and TypeORM profile model, then consume the authenticated contract from a URL-addressable Next settings surface. Reuse Radix popovers, the App Router refresh path, the existing theme provider, auth logout, and S3 storage.

**Tech Stack:** NestJS, TypeORM/Postgres, Zod, AWS S3, Next.js App Router, React 19, Radix Popover, Tailwind CSS.

## Global Constraints

- Preserve the unrelated existing change in `web/next-env.d.ts`.
- Match `/Users/codelawd/Downloads/contentual_update/index.html` for menu/settings layout and copy.
- Never fabricate user-specific linked-account, journey, notification, billing, referral, or privacy data.
- Write and run a failing behavior test before each production behavior.

---

### Task 1: Profile update contract and persistence

**Files:**
- Modify: `api/src/profile/profile.schemas.ts`
- Modify: `api/src/profile/profile.schemas.test.ts`
- Modify: `api/src/profile/entities/user-profile.entity.ts`
- Create: `api/src/database/migrations/1784058000000-ProfileSettings.ts`
- Modify: `api/src/profile/profile.service.ts`
- Create: `api/src/profile/profile.service.test.ts`

**Interfaces:**
- Produces: `profileUpdateSchema`, `ProfileUpdateInput`, `ProfileService.updateProfile(user, input)`.

- [ ] Add schema tests that accept trimmed display name/bio/region/timezone and reject empty name, oversized bio, and invalid timezone.
- [ ] Run `yarn workspace @contentual/api test` and confirm the new tests fail because the contract does not exist.
- [ ] Add nullable `bio` and `avatarKey` columns plus the matching migration.
- [ ] Implement the schema and `updateProfile`, updating the Better Auth user name and profile fields for the session user.
- [ ] Run `yarn workspace @contentual/api test` and confirm the schema/service tests pass.

### Task 2: Authenticated avatar lifecycle

**Files:**
- Modify: `api/src/profile/profile.module.ts`
- Modify: `api/src/profile/profile.controller.ts`
- Modify: `api/src/profile/profile.service.ts`
- Modify: `api/src/profile/profile.service.test.ts`

**Interfaces:**
- Produces: `ProfileService.uploadAvatar(user, file)` and `ProfileService.removeAvatar(user)`; `POST /profile/me/avatar`; `DELETE /profile/me/avatar`.

- [ ] Add service tests proving upload persists the CDN URL/key, replacement supplies the old key, failure preserves the prior image, and removal clears image/key.
- [ ] Run the focused service test and confirm it fails because the avatar methods do not exist.
- [ ] Import `StorageModule`, inject `StorageService`, implement the service methods, and add multipart controller handling with `FileInterceptor`.
- [ ] Run the focused and full API tests; confirm all pass.

### Task 3: Shared web profile contract and settings routing

**Files:**
- Modify: `web/src/schemas/onboarding.schema.ts`
- Create: `web/src/schemas/profile.schema.test.ts`
- Create: `web/src/lib/settings.ts`
- Create: `web/src/lib/settings.test.ts`
- Create: `web/src/services/profile.service.ts`
- Create: `web/src/app/(protected)/settings/[section]/page.tsx`
- Create: `web/src/app/(protected)/settings/page.tsx`

**Interfaces:**
- Produces: `profileUpdateSchema`, `ProfileUpdate`, `parseSettingsSection`, `updateProfile`, `uploadAvatar`, and `removeAvatar`.

- [ ] Add tests for the expanded profile response/update contract and allowed settings slugs.
- [ ] Run `yarn workspace @contentual/web test` and confirm failure for missing contracts/helpers.
- [ ] Implement the contracts/helpers/service and redirect `/settings` to `/settings/profile`.
- [ ] Run web tests and confirm they pass.

### Task 4: Avatar menu and profile settings UI

**Files:**
- Modify: `web/src/components/dashboard/user-avatar.tsx`
- Modify: `web/src/components/dashboard/dashboard-header.tsx`
- Create: `web/src/components/dashboard/user-menu.tsx`
- Create: `web/src/components/settings/settings-shell.tsx`
- Create: `web/src/components/settings/profile-settings-form.tsx`
- Create: `web/src/components/settings/settings-placeholders.tsx`

**Interfaces:**
- Consumes: authenticated `ProfileResponse`, settings helpers, and profile service functions.

- [ ] Make `UserAvatar` support semantic button rendering without duplicating image/fallback logic.
- [ ] Build the 200px Profile/Logout Radix menu and reuse the existing logout cleanup path.
- [ ] Build the responsive URL tab shell and profile form with avatar upload/remove, validation, saving/error/success states, and `router.refresh()`.
- [ ] Render honest handoff-shaped states for unsupported tabs, plus real theme controls in Account.
- [ ] Run web lint, tests, and TypeScript build; fix all introduced failures.

### Task 5: Full verification

**Files:**
- Verify only.

- [ ] Run `yarn workspace @contentual/api test`.
- [ ] Run `yarn workspace @contentual/web test`.
- [ ] Run `yarn lint`.
- [ ] Run `yarn build`.
- [ ] Start the API/web apps and verify menu, settings routing, profile save, avatar validation, logout, light/dark themes, and 390px/1440px layouts in a real browser.
- [ ] Review `git diff --check`, `git diff --stat`, and `git status --short` before reporting completion.
