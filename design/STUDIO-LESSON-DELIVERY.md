# Studio lesson delivery

The production lesson dialog follows `index.html` (lesson dialog, renderLesson, lesson-loading and mobile sheet styles). It fetches `/studio/lessons/:slug` as the current user; the library remains mounted behind the dialog. Article bodies validate the Lexical tree before rendering supported text formatting, headings, lists/checklists, links, media, relationships and horizontal rules without inserting raw HTML. Malformed or unresolved content shows the inline retry state; invalid Vimeo references refetch the lesson inside the existing dialog. Vimeo embeds suppress title/byline/portrait/badge controls and expose ready/error/timeout retry states. PDF lessons preview the authored media URL and download its PDF bytes with inline retry on failure.

## Deployment

1. Run the API migration `1792400000000-LessonTemplateUrl` before deploying the updated API/CMS. It adds a nullable `templateUrl` mirror column.
2. Deploy CMS sync and run the existing lessons collection backfill, or republish lessons, so populated template media URLs reach the mirror. Older rows remain readable and show a retryable unavailable-template state until reprojected.
3. Configure the Vimeo account's embed privacy allowlist for the production and preview app domains. Domain restrictions and full branding removal require the appropriate Vimeo account settings; URL parameters alone cannot enforce them.
4. Configure the media CDN to allow GET requests from the app origin (CORS) and serve PDFs with `application/pdf`. The CMS already generates CDN-fronted URLs in production. Local media URLs resolve against `PAYLOAD_PUBLIC_SERVER_URL` during projection.

The lesson detail API withholds body, Vimeo reference, template media ID and template URL when locked. Public media URLs are bearer links after authorized delivery, consistent with the existing public Payload CDN configuration. The upgrade link uses the existing account billing flow and preserves the lesson query parameter in the prior history entry so browser Back reopens it.
