import { getSessionUser } from "@/lib/session";
import { initializeMarketplaceCheckout } from "@/lib/marketplaceOrders";
import { rateLimit, getClientIp } from "@/lib/rateLimit";
import { isSameOriginRequest, originFailure } from "@/lib/requestSecurity";
import { db } from "@/db";
import { cmsContent } from "@/db/schema";
import { eq } from "drizzle-orm";
import { DEFAULT_SERVICE_LAUNCH, normalizeServiceLaunch } from "@/lib/serviceLaunch";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return originFailure();
  const user = await getSessionUser();
  if (!user) return Response.json({ ok: false, error: "Sign in before placing an order." }, { status: 401 });
  if (!user.emailVerified) return Response.json({ ok: false, error: "Verify your email address before checkout." }, { status: 403 });

  try {
    if (await rateLimit(getClientIp(request), "marketplace-checkout-ip", 8, 10 * 60 * 1000) ||
        await rateLimit(user.id, "marketplace-checkout-user", 5, 10 * 60 * 1000)) {
      return Response.json({ ok: false, error: "Too many checkout attempts. Please wait before trying again." }, { status: 429 });
    }

    const [launchRow] = await db.select().from(cmsContent).where(eq(cmsContent.slug, "service-launch-config")).limit(1);
    const launch = launchRow?.content ? normalizeServiceLaunch(launchRow.content) : DEFAULT_SERVICE_LAUNCH;
    if (launch.site !== "live" || launch.marketplace !== "live") {
      return Response.json({ ok: false, error: "Marketplace checkout is not open yet." }, { status: 423 });
    }

    const body = await request.json() as {
      items?: Array<{ productId?: string; quantity?: number }>;
      region?: string; address?: string; idempotencyKey?: string;
    };
    if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 30 ||
        typeof body.region !== "string" || typeof body.address !== "string" || typeof body.idempotencyKey !== "string") {
      return Response.json({ ok: false, error: "Checkout details are incomplete." }, { status: 400 });
    }

    const result = await initializeMarketplaceCheckout({
      items: body.items.map((item) => ({ productId: String(item.productId ?? ""), quantity: Number(item.quantity) })),
      region: body.region,
      address: body.address,
      idempotencyKey: body.idempotencyKey,
      customer: { userId: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, phone: user.phone },
    }, new URL(request.url).origin);

    return Response.json({ ok: true, ...result });
  } catch (error) {
    console.error("[MARKETPLACE CHECKOUT] Initialization failed:", error instanceof Error ? error.message : "unknown error");
    return Response.json({ ok: false, error: error instanceof Error ? error.message : "Checkout could not be initialized." }, { status: 400 });
  }
}
