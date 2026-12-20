/** Legacy UUID inventory endpoint is disabled. Marketplace stock is stored in
 * cms_content.cms-products and reconciled by the secure checkout workflow. */
export async function GET() {
  return Response.json({ ok: false, error: "Legacy inventory endpoint is disabled. Use Admin → Products." }, { status: 410 });
}
export async function PATCH() {
  return Response.json({ ok: false, error: "Legacy inventory mutations are disabled. Use Admin → Products." }, { status: 410 });
}
export async function POST() {
  return Response.json({ ok: false, error: "Legacy inventory mutations are disabled. Use Admin → Products." }, { status: 410 });
}
