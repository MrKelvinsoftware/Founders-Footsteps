/**
 * Legacy public logistics payment endpoint disabled.
 *
 * It accepted a client-supplied amount and booking details, which is not a
 * sufficient server-side quote or inventory reservation. Logistics bookings
 * now enter as enquiries; an admin reviews the shipment, issues an approved
 * quotation and creates the trackable shipment record. Do not re-enable this
 * endpoint until that dedicated server-side quote/payment workflow exists.
 */
export async function POST() {
  return Response.json({ ok: false, error: "Online logistics payment is temporarily unavailable. Submit a logistics enquiry so the team can confirm the route and quote." }, { status: 410 });
}
