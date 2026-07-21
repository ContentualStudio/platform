# Content Engine Vocabulary Design

## Scope

Ticket `86cadfev6` introduces the closed v1 language used by Content Engine rules. This change delivers a framework-neutral workspace package containing event payload schemas, condition field metadata, operators, effect types, dedupe scopes, comparison logic, condition validation, and the typed user-attribute resolver boundary.

Payload's current free-form `EngineRules.rules` editor is unchanged. A later authoring-UI ticket will import the catalogue and replace that field with controlled inputs. The API evaluator, event emitter, and matching-specific field catalogue are also later tickets; they will consume this package rather than redefining tokens.

## Architecture

The package lives at `packages/content-engine-vocabulary` and is registered as a root workspace. It uses TypeScript const tuples as the canonical token definitions and derives Zod enums and TypeScript unions from them. It builds to CommonJS with declarations so the Nest API can consume it, while Next/Payload can bundle it when the authoring ticket is ready.

Event schemas are strict Zod objects. Their readable-field metadata is declared alongside each schema because UI consumers need stable field types without depending on Zod internals. All event payloads include `userId`, following the event-emission ticket. Event-specific fields follow that ticket's payload list.

User attributes use these canonical keys: `subscription_status`, `user_type`, `experience_level`, `is_founding_creator`, `lifetime_task_completions`, and `programmes_completed`. The package exposes one typed map containing type metadata and a resolver for every key. Resolvers can only obtain values through an injected `AppPostgresUserAttributeReader`; actual SQL belongs to the future evaluator integration because four source models do not exist yet.

## Validation and comparison

Field types are `string`, `number`, and `boolean`. Equality and membership support all three. Ordering supports numbers only; string fields are intentionally treated as free text because neither the rule ticket nor event ticket defines ordered string semantics.

`compareConditionValue` validates the expected value shape before comparison. Invalid operator/type/value combinations return a structured invalid result rather than throwing on the evaluator hot path. Missing actual values produce a valid evaluation result of `false`.

`validateCondition` verifies the source, event field or user-attribute field, operator compatibility, and expected value. Event fields are scoped to their selected event, preventing a condition from reading a field declared by another event.

## Testing

Tests snapshot the exact closed vocabularies, exercise every event schema, verify effect authoring flags, cover the complete operator/type matrix, reject cross-event fields, and prove that the six user resolvers delegate only through the injected app-Postgres reader boundary.
