# Environment settings

Use each service's `.env.example` to start local development. Store deployed secrets in the matching Railway environment. Staging values describe how to configure that environment when provisioned. Use separate Postgres databases, secrets and test-mode integrations in staging. This reference contains variable names only.

| Service | Development | Staging | Production |
| --- | --- | --- | --- |
| API | Local API and app Postgres. Localhost origins and test credentials. | Staging app Postgres, staging web origin and API callback URL. Use test credentials. | Production app Postgres, live web origin and API callback URL. Use live credentials for enabled integrations. |
| CMS | Local Payload Postgres. Set the app mirror URL to the local app Postgres when testing publishes. | Separate Payload Postgres, staging public CMS URL, and a mirror role restricted to staging app Postgres. | Production Payload Postgres, live CMS URL and a restricted mirror role for production app Postgres. |
| Web | `NEXT_PUBLIC_API_URL=http://localhost:3001`. Use the same auth secret as the local API. | Set the public API URL to the staging web origin with `/api-proxy`. Set `API_ORIGIN` to the staging API and match its auth secret. | Set the public API URL to the live web origin with `/api-proxy`. Set `API_ORIGIN` to the live API and match its auth secret. |

## API

| Variable | Development | Staging and production |
| --- | --- | --- |
| `DATABASE_URL` | Required, local app Postgres | Required, environment app Postgres |
| `BETTER_AUTH_SECRET` | Required, shared with web | Required, unique per environment and shared with web |
| `WEB_ORIGIN` | Defaults to `http://localhost:3000` | Required, web origin without a path |
| `API_PUBLIC_URL`, `BETTER_AUTH_URL` | Set for custom URLs. Defaults to `http://localhost:3001`. | At least one required. `API_PUBLIC_URL` takes precedence and can use the web API proxy for browser callbacks. |
| `BETTER_AUTH_TRUSTED_ORIGINS` | Optional comma-separated origins | Set if browser traffic needs origins beyond the defaults |
| `PORT` | Defaults to `3001` | Railway supplies the port |
| `DATABASE_SSL` | Defaults to `false` | Enable if required by the database connection |
| `TYPEORM_SYNCHRONIZE`, `TYPEORM_LOGGING` | Off by default. SQL logging is useful locally. | Keep synchronization off and use migrations. Enable SQL logging only for troubleshooting. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional pair for Google sign-in | Set together and register the environment's redirect URL |
| `AUTH_EMAIL_OTP_EXPIRES_SECONDS`, `AUTH_EMAIL_OTP_ALLOWED_ATTEMPTS`, `AUTH_EMAIL_OTP_RESEND_WINDOW_SECONDS`, `AUTH_EMAIL_OTP_RESEND_MAX` | Optional OTP tuning | Defaults unless an environment needs different limits |
| `ADMIN_AUTH_SECRET`, `ADMIN_SESSION_HOURS`, `ADMIN_AUTH_RESEND_MAX`, `ADMIN_AUTH_LOOKUP_MAX` | Admin secret and optional admin auth tuning | Set a distinct admin secret for admin sign-in. Other values have defaults. |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `RESEND_REPLY_TO_EMAIL` | Optional for local email delivery | Set the key and verified From address for email. Reply-To is optional. |
| `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_S3_BUCKET_NAME`, `AWS_S3_CDN_BASE_URL` | Configure when testing media storage | Use the environment's media storage and CDN for uploads and playback |
| `AVATAR_MAX_BYTES` | Defaults to 5 MiB | Same default |
| `POSTHOG_API_KEY`, `POSTHOG_HOST` | Optional analytics | Use the intended environment's analytics project and host |
| `INSTAGRAM_APP_ID`, `INSTAGRAM_APP_SECRET`, `INSTAGRAM_TOKEN_ENCRYPTION_KEY` | Optional as a group for Instagram OAuth | Configure together when Instagram is enabled. Keep encryption keys stable for existing credentials. |
| `INSTAGRAM_TOKEN_KEY_ID`, `INSTAGRAM_HTTP_TIMEOUT_MS`, `INSTAGRAM_OAUTH_STATE_TTL_MS`, `INSTAGRAM_DELETION_SLA_DAYS` | Optional Instagram tuning | Defaults unless explicitly configured |
| `INSTAGRAM_GRAPH_BASE_URL`, `INSTAGRAM_OAUTH_BASE_URL`, `INSTAGRAM_TOKEN_EXCHANGE_URL` | Optional endpoint overrides for controlled tests | Leave unset for normal Meta endpoints |
| `DAILY_LOCAL_SWEEP_ENABLED`, `DAILY_LOCAL_SWEEP_POLL_MS`, `DAILY_LOCAL_SWEEP_HOUR` | Sweep off by default | Enable where tasks and Instagram sync should run. Polling and local hour have defaults. |
| `BADGE_COOLDOWN_WORKER_ENABLED`, `BADGE_COOLDOWN_POLL_MS` | Worker enabled by default | Same defaults |
| `PROGRAMME_MATCHING_ROLLOUT`, `PROGRAMME_MATCHING_ADMIN_TOKEN`, `PROGRAMME_MATCHING_ADMIN_ACTOR` | Rollout defaults to shadow. Admin credentials are optional. | Set the rollout mode deliberately. Set credentials only where using the matching admin endpoint. |
| `CONTENT_ENGINE_ADMIN_TOKEN`, `CONTENT_ENGINE_BACKFILL_WORKER`, `CONTENT_ENGINE_BACKFILL_POLL_MS` | Optional admin token. Worker settings have defaults. | Set the token for content-engine administration. Worker settings have defaults. |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_CREATOR`, `STRIPE_PRICE_PRO` | Test-mode credentials and prices when testing billing | Staging uses test mode. Production uses live-mode keys, webhook and prices. |
| `STRIPE_PRICE_CREATOR_FOUNDING`, `STRIPE_ALPHA_COUPON_ID`, `STRIPE_PORTAL_CONFIGURATION_ID` | Optional test-mode offer and portal IDs | Set the correct IDs for the Stripe mode and enabled features |
| `BILLING_FOUNDING_OFFER_ENABLED`, `BILLING_FOUNDING_COHORT_CAP`, `BILLING_ALPHA_OFFER_ENABLED`, `BILLING_ALPHA_DISCOUNT_PERCENT`, `BILLING_ALPHA_DISCOUNT_MONTHS`, `BILLING_REFERRAL_ENABLED`, `BILLING_REFERRAL_LINK_BASE`, `BILLING_RETURN_PATH` | Optional billing policy overrides | Defaults unless the environment requires a specific offer or redirect |
| `TEST_DATABASE_URL`, `DEMO_DATABASE_URL` | For integration tests and demo scripts. Target disposable databases. | Leave unset in deployed services |

## CMS

| Variable | Development | Staging and production |
| --- | --- | --- |
| `DATABASE_URL` | Required, local Payload Postgres | Required, environment Payload Postgres |
| `PAYLOAD_SECRET` | Required, local signing secret | Required, unique per environment |
| `APP_MIRROR_DATABASE_URL` | Needed for content sync | Required at server startup. Use the restricted mirror role in the matching app database. |
| `APP_MIRROR_DATABASE_SSL` | Off by default | Enable if required by the app mirror connection |
| `PAYLOAD_PUBLIC_SERVER_URL` | Local CMS URL | Required at server startup. Use the environment's public CMS URL. |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_S3_BUCKET_NAME`, `AWS_S3_CDN_BASE_URL` | Optional as a group. Local uploads otherwise use disk. | Required at server startup. Use the environment's media credentials, bucket and CDN. |
| `AWS_REGION` | Region for configured media storage | Use the region of the environment's media storage |
| `AWS_S3_ENDPOINT`, `AWS_S3_FORCE_PATH_STYLE` | Optional for a compatible custom endpoint | Leave unset unless the storage provider requires them |
| `PAYLOAD_ADMIN_EMAIL` | Example-only placeholder. The app does not use it to create an admin. | Unset |
| `FIRST_TAKE_RESOURCE_MEDIA_IDS` | Optional JSON map for the First Take seed command | Supply only for the seed command when resource IDs are available |
| `PAYLOAD_SCHEMA_COMMAND`, `NEXT_PHASE` | CLI and framework flags | Managed by the package scripts and Next.js |

## Web

| Variable | Development | Staging and production |
| --- | --- | --- |
| `BETTER_AUTH_SECRET` | Required, same as the API | Required, same as the matching API |
| `NEXT_PUBLIC_API_URL` | Required, local API URL | Required at build and available at startup. Use the matching web origin with `/api-proxy`. |
| `API_ORIGIN` | Optional unless using the proxy | Required for `/api-proxy`. Use the matching API origin. |
| `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST` | Optional analytics key and host | Set the environment's publishable key and host at build time |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Optional pair for distributed rate limits | Set together for the environment's Redis instance |
| `NEXT_RUNTIME` | Managed by Next.js | Managed by Next.js |

`NODE_ENV` is managed by the start command or hosting environment. `PORT` can also override the CMS's local default. `YARN_IGNORE_PATH` is a Railway build setting on all three services.

## Error reporting

Railway supplies `RAILWAY_ENVIRONMENT_NAME`. Set `ERROR_REPORTING_ENVIRONMENT` on the API and during the web build only when an explicit environment label is needed. Local builds default to `local`.

Set `POSTHOG_PROJECT_ID` and `POSTHOG_ERROR_TRACKING_TOKEN` on the deployed web build to publish source maps to PostHog EU. The token needs Error Tracking write access and must stay server-only. The build integration removes browser maps after upload.

## Pull request gate

Require **API and CMS tests and migrations** on `main` in GitHub's branch protection or branch ruleset. Require pull requests for changes to that branch if direct pushes are currently allowed. The workflow runs on all PRs and merge queue checks. Its PostgreSQL databases exist only for that run.

The client repository's production deploy still uses direct pushes to `main`. Move production changes through PRs before enforcing the pull request rule there.
