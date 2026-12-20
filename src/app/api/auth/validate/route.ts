import { getSessionUser } from "@/lib/session";

/** Authentication is established only by the signed, httpOnly session cookie.
 * Browser storage values are display caches, never credentials. */
export async function POST() {
  const user = await getSessionUser();
  if (!user) return Response.json({ valid: false, error: "No active session" }, { status: 401 });
  return Response.json({ valid: true, user });
}
