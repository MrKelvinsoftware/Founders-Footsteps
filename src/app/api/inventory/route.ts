/** Legacy UUID inventory workflow disabled. Marketplace inventory is managed
 * exclusively by the CMS catalogue and marketplace reservation service. */
export async function GET() {
  return Response.json({ ok: false, error: "Legacy inventory endpoint is disabled. Use the current marketplace catalogue." }, { status: 410 });
}
export async function POST() {
  return Response.json({ ok: false, error: "Legacy inventory mutations are disabled." }, { status: 410 });
}
export async function PATCH() {
  return Response.json({ ok: false, error: "Legacy inventory mutations are disabled." }, { status: 410 });
}
