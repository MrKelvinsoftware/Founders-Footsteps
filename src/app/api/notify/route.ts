/** Public client-triggered notifications were removed because they allowed
 * arbitrary recipients and could be abused to send unsolicited email. Public
 * submissions now trigger a single server-side confirmation after persistence. */
export async function POST() {
  return Response.json({ ok: false, error: "Client-triggered notifications are disabled. Notifications are sent by verified server workflows." }, { status: 410 });
}
