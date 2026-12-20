/**
 * Production schema changes are deployed only through reviewed SQL migrations
 * after backup and staging validation. A public HTTP migration trigger is
 * intentionally disabled to prevent accidental production schema mutation.
 */
export async function GET() {
  return Response.json({ ok: false, error: "HTTP-triggered database migrations are disabled. Apply the reviewed migration through the deployment process after a backup." }, { status: 410 });
}
export async function POST() {
  return Response.json({ ok: false, error: "HTTP-triggered database migrations are disabled." }, { status: 410 });
}
