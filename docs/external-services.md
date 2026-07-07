# External Services

The API reaches external vendors through shared Nest modules only:

- `StorageModule` wraps AWS S3 media operations.
- `EmailModule` wraps Resend transactional email.

Feature code should inject `StorageService` or `EmailService` instead of importing vendor SDKs or calling vendor APIs directly.

## Media Storage

Required environment variables:

```bash
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_S3_BUCKET_NAME=
AWS_S3_CDN_BASE_URL=https://cdn.example.com
AVATAR_MAX_BYTES=5242880
```

Media objects are stored under a per-user prefix:

```text
users/{userId}/{kind}/{timestamp}-{uuid}.{ext}
```

`StorageService` supports:

- `uploadUserMedia`
- `replaceAvatar`
- `resolveUrl`
- `deleteObject`
- `deleteByUserPrefix`

`replaceAvatar` validates JPEG, PNG, and WebP uploads against `AVATAR_MAX_BYTES`, uploads the replacement, and deletes the previous object when a previous key is provided.

## Transactional Email

Required environment variables:

```bash
RESEND_API_KEY=
RESEND_FROM_EMAIL=Contentual <login@example.com>
RESEND_REPLY_TO_EMAIL=
```

`EmailService` supports:

- `sendTransactionalEmail`
- `sendLoginCode`

Send methods return a success/failure result instead of throwing for vendor delivery failures, so callers can decide how to retry or surface the failure.
