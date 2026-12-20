/** Legacy quote endpoint retired. Current checkout validates stock, creates a
 * temporary reservation and initializes Paystack through /api/marketplace/initialize. */
export async function POST() {
  return Response.json({ ok: false, error: "This checkout endpoint has been retired. Refresh your cart and use the secure checkout flow." }, { status: 410 });
}
