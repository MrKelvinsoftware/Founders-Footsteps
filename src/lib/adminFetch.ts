/**
 * Authenticated fetch for admin API routes.
 * Automatically includes cookies so the server-side requireAdmin() check passes.
 * Use this everywhere you call /api/admin/* from client components.
 */
export async function adminFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const response = await fetch(input, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers as Record<string, string> | undefined),
    },
  });
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = await response.clone().json() as { error?: string; message?: string };
      message = body.error || body.message || message;
    } catch { /* keep status-based message */ }
    throw new Error(message);
  }
  return response;
}
