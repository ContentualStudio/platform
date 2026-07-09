export const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL;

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
