/**
 * Browser-facing api origin. In deployed environments this points at a path on
 * the web origin (`/api-proxy`, rewritten to the api in `next.config.ts`) so
 * Better Auth's session cookie is set first-party on the web domain — a cookie
 * set on a separate api host is invisible to Server Components, which is what
 * bounced every post-login navigation back to `/auth/sign`.
 */
export const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL;

/**
 * Server-side api origin. Server Components already forward the cookie header
 * by hand, so they skip the proxy hop and call the api directly. Falls back to
 * the public url for local development, where both run on `localhost` and are
 * therefore same-site anyway.
 */
export const serverApiBaseUrl = process.env.API_ORIGIN ?? apiBaseUrl;

export async function apiFetch(path: string, init?: RequestInit) {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    ...init,
  });

  const rawPayload = await response.json().catch(() => ({}));

  return { response, rawPayload };
}
