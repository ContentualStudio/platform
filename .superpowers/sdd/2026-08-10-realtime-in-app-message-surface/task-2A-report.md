# Task 2A Report

Date: 2026-08-10

## Summary

Implemented the Task 2A pending unread drain slice across API and web without changing the provider, toast, or bell surfaces.

## Files Changed

- `api/src/notifications/in-app-notification.types.ts`
- `api/src/notifications/notifications.controller.test.ts`
- `api/src/notifications/notifications.controller.ts`
- `api/src/notifications/notifications.in-app.service.test.ts`
- `api/src/notifications/notifications.schemas.ts`
- `api/src/notifications/notifications.service.ts`
- `web/src/hooks/use-in-app-notifications.test.ts`
- `web/src/hooks/use-in-app-notifications.ts`
- `web/src/schemas/notifications.schema.test.ts`
- `web/src/schemas/notifications.schema.ts`
- `web/src/services/notifications.service.test.ts`
- `web/src/services/notifications.service.ts`

## Red Evidence

### API red command

```bash
node --require ts-node/register --test src/notifications/notifications.in-app.service.test.ts src/notifications/notifications.controller.test.ts
```

Observed failures before implementation:

- `NotificationsController.getPendingInAppNotifications` did not exist
- `NotificationsService.listPendingInAppNotifications` did not exist

### Web red command

```bash
TS_NODE_COMPILER_OPTIONS='{"module":"commonjs","types":["node"]}' node --require ts-node/register --test src/services/notifications.service.test.ts src/schemas/notifications.schema.test.ts src/hooks/use-in-app-notifications.test.ts
```

Observed failures before implementation:

- `pendingInAppNotificationsResponseSchema` did not exist
- `fetchPendingInAppNotifications` did not exist
- `drainPendingInAppNotifications` did not exist
- pending rows were not folded into presentation hydration

## Green Evidence

### API green command

```bash
node --require ts-node/register --test src/notifications/notifications.in-app.service.test.ts src/notifications/notifications.controller.test.ts
```

Observed final output:

- `tests 9`
- `pass 9`
- `fail 0`
- exit code `0`

### Web green command

```bash
TS_NODE_COMPILER_OPTIONS='{"module":"commonjs","types":["node"]}' node --require ts-node/register --test src/services/notifications.service.test.ts src/schemas/notifications.schema.test.ts src/hooks/use-in-app-notifications.test.ts src/lib/in-app-notification-queue.test.ts src/lib/in-app-notifications.test.ts
```

Observed final output:

- `tests 26`
- `pass 26`
- `fail 0`
- exit code `0`

## Implementation Notes

- Added `GET /notifications/in-app/pending` with opaque cursor validation and oldest-first unread pagination.
- Kept the bounded inbox snapshot endpoint unchanged.
- Reused the existing in-app notification view mapping.
- Added web schema and service support for pending pages.
- Changed reconciliation to hold SSE events through snapshot plus pending drain, then replay in arrival order after a successful full reconciliation.
- Added repeated-cursor protection and failure handling that preserves current presentation state until a full drain succeeds.

## Commit Hash

This report is being written before the final commit is created, so the exact final hash is returned in the task response after commit creation.

## Concerns

- The API service treats a direct `null` cursor input as a terminal empty page for focused test symmetry; the HTTP contract still uses an omitted cursor for the first page and never needs a literal `null` query value.
