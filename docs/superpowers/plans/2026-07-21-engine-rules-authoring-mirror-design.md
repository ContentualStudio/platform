# Content Engine Rule Authoring and Mirror Design

## Scope

ClickUp ticket `86camqcva` replaces the placeholder Payload `engine-rules.rules` JSON field with a controlled v1 rule authoring experience and projects published rules into the app Postgres mirror. The Content Engine vocabulary package remains the only source of event, condition, operator, effect, and dedupe tokens.

This design also adds the two missing authoring catalogues approved during planning:

- `engine-badges`, for valid `award_badge` targets;
- `engine-call-types`, for valid `prompt_call` targets.

Programmes continue to come from the existing `programmes` collection. Badge and call-type definitions are mirrored into app Postgres so future effect handlers can resolve those references locally. The evaluator and effect execution logic remain separate tickets; this ticket creates and validates the data they consume.

## Decisions

- Conditions are a flat list with AND semantics. Nested Boolean groups and OR are out of scope for v1.
- A condition's field selector is grouped into event-payload fields and allowlisted user attributes. The stored normalized condition includes `source`, even though the editor presents one field dropdown.
- A custom Payload field component provides dependent field/operator/value controls. The persisted value remains an ordinary typed Payload array and is validated on the server; the UI is not the trust boundary.
- Rule documents use Payload drafts plus a separate `active` flag. Every published rule is mirrored, including inactive rules. Draft, unpublished, and deleted rules are absent from the mirror. The future evaluator filters `active = true`.
- `grant_call` remains in the shared vocabulary but is omitted from the normal effect dropdown and is explicitly rejected by publish validation with a v1-specific error.
- Programme, badge, and call-type effect parameters are stored as Payload relationships. The mirror normalizes them to stable source-document IDs.
- The mirror does not use foreign keys between independently synchronized content tables. That avoids sync-order failures and transient publish races; effect handlers will still validate target existence before executing.

## Payload collections

### Engine Rules

The `engine-rules` collection keeps `name`, `key`, and `description` and replaces the generic `rules` JSON field with:

- `triggerEvent`: select populated from `eventNames`;
- `conditions`: array of normalized `{ source, field, operator, value }` records, rendered by a custom condition builder;
- `effectType`: select populated only with effects whose catalogue metadata permits authoring;
- `programme`: conditional relationship for `suggest_programme` and `unlock_programme`;
- `badge`: conditional relationship to `engine-badges` for `award_badge`;
- `callType`: conditional relationship to `engine-call-types` for `prompt_call`;
- `message`: conditional textarea for `in-app-message`;
- `dedupeScope`: select populated from `dedupeScopes`;
- `active`: checkbox, defaulting to false so publishing and activation are deliberate separate actions.

The unique `key` is immutable after creation. Native effect-parameter fields use Payload conditional display logic. Relationship dropdowns show only published, active targets. The custom conditions component uses the selected trigger event and the shared catalogue to generate grouped field options, permitted operators, and a string, number, Boolean, or typed-list value editor.

### Badge and call-type catalogues

Both catalogues contain `name`, immutable unique `key`, `description`, and `active`, and support Payload drafts. Their publish hooks reuse the generic content mirror queue. Published catalogue rows are mirrored with the active flag so runtime consumers can distinguish a deactivated definition without calling Payload.

## Validation and normalization

Validation is implemented as framework-neutral functions with a thin Payload collection hook. On a publish attempt, the hook merges the incoming update with the original document and validates the complete rule.

Validation proves that:

1. `triggerEvent` parses through the shared event schema.
2. Every normalized condition passes the shared `validateCondition` function for that trigger.
3. Every condition value has the exact expected scalar or list type; no string-to-number or string-to-Boolean coercion occurs on the server.
4. `effectType` is known and authorable. `grant_call` produces the explicit message `grant_call is not available in v1`.
5. Exactly the parameter required by the selected effect is present and structurally valid. Messages are trimmed and must be non-empty.
6. `dedupeScope` parses through the shared schema.

Incomplete drafts remain saveable. They cannot be published and therefore cannot reach the mirror. Payload relationship validation and `filterOptions` enforce that selected programme, badge, and call-type documents exist and are eligible when the rule is published.

The projection layer produces evaluator-shaped data rather than copying Payload's form layout:

```ts
{
  triggerEvent: "task.completed",
  conditions: [
    { source: "event", field: "contentType", operator: "eq", value: "video" },
    { source: "user", field: "programmes_completed", operator: "gte", value: 2 },
  ],
  effectType: "award_badge",
  effectParams: { badgeSourceId: "17" },
  dedupeScope: "once_per_user",
  active: true,
}
```

## Mirror schema and synchronization

A forward-only TypeORM migration replaces the placeholder `engine_rules.rules` JSON column with typed top-level columns:

- `triggerEvent text`;
- `conditions jsonb`;
- `effectType text`;
- `effectParams jsonb`;
- `dedupeScope text`;
- `active boolean`.

The existing source envelope and primary key on `sourceDocumentId` remain. An index on `(triggerEvent, active)` supports the future evaluator's hot-path query. Two additional mirror tables, `engine_badges` and `engine_call_types`, use the same source envelope and contain `key`, `name`, `description`, and `active`.

Incremental publish, unpublish, and delete behavior stays in the existing durable Payload job queue. The generic mapping gains the three projections. Published inactive rules are upserted normally; only draft/unpublished/deleted rules are deleted. The authenticated per-collection backfill endpoint provides full reconstruction and uses the same projection functions as incremental sync, ensuring equivalent output.

The existing database roles remain the authorization boundary: the CMS mirror connection receives writer access and the API receives read-only access. The migration grants both roles the corresponding permissions on the new tables. App runtime code does not gain a Payload dependency.

## Error handling and observability

Invalid rule configuration fails the publish operation before a mirror job is queued. Sync failures continue to use Payload job retries and `content_mirror_sync_events`; a permanent projection error is recorded and rethrown so it remains visible to operators. A later valid republish or full backfill repairs drift.

## Testing

Tests cover three layers:

- Pure authoring logic: field grouping, operator filtering, typed values, all five supported effect parameter shapes, `grant_call`, and publish validation.
- Projection and orchestration: typed rule/catalogue rows, inactive rule synchronization, unpublish/delete removal, and incremental/backfill equivalence.
- Database integration: generated SQL, indexes and permissions, JSONB round trips, catalogue mirrors, and full replacement behavior.

Payload type generation and import-map generation are verified after schema and custom-component changes. Full workspace build and lint provide the final regression check.

## Explicitly deferred

- Reading and evaluating mirrored rules is owned by the evaluator ticket.
- Executing effects and validating runtime target availability is owned by the effect-handler ticket.
- Nested AND/OR groups, arbitrary expressions, and `grant_call` authoring are not part of v1.
- Seed content for the badge and call-type catalogues requires product-approved catalogue entries; the schema and authoring flow do not invent them.
