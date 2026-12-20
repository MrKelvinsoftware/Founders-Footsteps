import "server-only";
import { randomBytes } from "node:crypto";
import { db } from "@/db";
import { cmsContent, marketplaceReservations, orderStatusEvents, payments, submissions } from "@/db/schema";
import { and, eq, gt, inArray, isNull, lt, sql } from "drizzle-orm";
import { mergeCatalogueContent } from "@/lib/catalogue";
import { generateOrderNumber, generateTrackingNumber } from "@/lib/otp";
import { sendOrderConfirmation, sendEmail, escapeHtml, getPublicSiteUrl } from "@/lib/email";
import type { Product } from "@/lib/products";

const PRODUCTS_SLUG = "cms-products";
const SETTINGS_SLUG = "site-settings";
const HOLD_MINUTES = 15;
const SHIPPING_RATES: Record<string, number> = {
  "Greater Accra": 0, Ashanti: 45, Western: 60, Eastern: 40, Central: 35,
  Northern: 80, Volta: 55, "Upper East": 90, "Upper West": 95,
  Bono: 65, "Bono East": 70, Ahafo: 60, Savannah: 85,
  "North East": 90, Oti: 60, "Western North": 65,
};

export type ReservationItem = {
  productId: string;
  name: string;
  quantity: number;
  price: number;
  image: string;
};

type CustomerSnapshot = {
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
};

type CheckoutInput = {
  items: Array<{ productId: string; quantity: number }>;
  region: string;
  address: string;
  idempotencyKey: string;
  customer: CustomerSnapshot;
};

type PaystackTransaction = {
  reference?: string;
  status?: string;
  amount?: number;
  currency?: string;
  customer?: { email?: string };
  paid_at?: string;
  gateway_response?: string;
};

function paystackSecret(): string {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret || !/^sk_(test|live)_/.test(secret)) throw new Error("PAYSTACK_SECRET_KEY is not configured correctly.");
  return secret;
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function asReservationItems(value: unknown): ReservationItem[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is ReservationItem => !!item && typeof item === "object" &&
    typeof (item as ReservationItem).productId === "string" &&
    typeof (item as ReservationItem).name === "string" &&
    Number.isSafeInteger((item as ReservationItem).quantity) &&
    Number.isFinite((item as ReservationItem).price));
}

function reservedQuantities(reservations: Array<{ items: unknown }>): Map<string, number> {
  const totals = new Map<string, number>();
  for (const reservation of reservations) {
    for (const item of asReservationItems(reservation.items)) {
      totals.set(item.productId, (totals.get(item.productId) ?? 0) + item.quantity);
    }
  }
  return totals;
}

async function getQuoteFromTransaction(tx: any, input: CheckoutInput) {
  const [catalogueRow] = await tx.select().from(cmsContent).where(eq(cmsContent.slug, PRODUCTS_SLUG)).limit(1).for("update");
  if (!catalogueRow) throw new Error("The marketplace catalogue has not been configured yet.");
  const catalogue = mergeCatalogueContent(catalogueRow.content);
  const productMap = new Map(catalogue.map((product) => [product.id, product]));

  const [settingsRow] = await tx.select().from(cmsContent).where(eq(cmsContent.slug, SETTINGS_SLUG)).limit(1);
  const settings = (settingsRow?.content as Record<string, unknown>) ?? {};
  const freeDeliveryEnabled = settings.freeDeliveryEnabled !== false;
  const threshold = typeof settings.freeDeliveryThreshold === "number" && Number.isFinite(settings.freeDeliveryThreshold) && settings.freeDeliveryThreshold >= 0
    ? settings.freeDeliveryThreshold : 500;

  const activeHolds = await tx.select({ items: marketplaceReservations.items })
    .from(marketplaceReservations)
    .where(and(inArray(marketplaceReservations.status, ["reserved", "payment_review"]), gt(marketplaceReservations.expiresAt, new Date())));
  const reserved = reservedQuantities(activeHolds);

  const quantities = new Map<string, number>();
  for (const item of input.items) {
    const id = item.productId.trim();
    const quantity = Number(item.quantity);
    if (!id || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 50) throw new Error("One or more cart items are invalid.");
    quantities.set(id, (quantities.get(id) ?? 0) + quantity);
  }

  const items: ReservationItem[] = [];
  let subtotal = 0;
  for (const [productId, quantity] of quantities) {
    const product = productMap.get(productId);
    if (!product) throw new Error("A product in your cart is no longer available. Refresh your cart.");
    if (product.category === "machinery") throw new Error(`${product.name} requires a quotation and cannot be paid for through standard checkout.`);
    const stock = Number(product.inStock);
    if (!Number.isSafeInteger(stock) || stock < 0) throw new Error(`${product.name} does not have an admin-confirmed stock quantity.`);
    const available = Math.max(0, stock - (reserved.get(productId) ?? 0));
    if (available < quantity) throw new Error(available <= 0 ? `${product.name} is currently unavailable.` : `Only ${available} unit(s) of ${product.name} are available.`);
    const price = Number(String(product.price).replace(/,/g, ""));
    if (!Number.isFinite(price) || price <= 0) throw new Error(`The price for ${product.name} is invalid.`);
    subtotal += price * quantity;
    items.push({ productId, name: product.name, quantity, price: roundMoney(price), image: product.images?.[0] ?? "" });
  }

  subtotal = roundMoney(subtotal);
  const region = input.region.trim();
  if (!(region in SHIPPING_RATES)) throw new Error("Choose a valid delivery region.");
  const shipping = freeDeliveryEnabled && subtotal >= threshold ? 0 : SHIPPING_RATES[region];
  return { catalogueRow, catalogue, items, subtotal, shipping, total: roundMoney(subtotal + shipping), currency: "GHS" as const };
}

/** Creates a server-side stock hold, then initializes a hosted Paystack checkout. */
export async function initializeMarketplaceCheckout(input: CheckoutInput, requestOrigin: string) {
  if (!input.customer.userId || !input.customer.email || !input.customer.firstName) throw new Error("A verified customer session is required.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.customer.email) || input.customer.email.length > 254) throw new Error("The customer email is invalid.");
  if (input.address.trim().length < 8 || input.address.trim().length > 500) throw new Error("Enter a complete delivery address.");
  if (!/^[A-Za-z0-9_-]{16,100}$/.test(input.idempotencyKey)) throw new Error("Invalid checkout request key. Refresh and try again.");

  const reservation = await db.transaction(async (tx) => {
    // All reservation, payment finalization, expiry and admin stock writes lock
    // the catalogue row first. This keeps stock accounting serializable.
    const [existing] = await tx.select().from(marketplaceReservations)
      .where(eq(marketplaceReservations.idempotencyKey, input.idempotencyKey)).limit(1).for("update");
    if (existing) {
      if (existing.userId !== input.customer.userId) throw new Error("This checkout request key has already been used.");
      if (existing.status === "reserved" && existing.expiresAt > new Date() && existing.authorizationUrl) {
        return { existing: true, reference: existing.reference, authorizationUrl: existing.authorizationUrl, expiresAt: existing.expiresAt };
      }
      throw new Error("This checkout attempt has already been processed. Start a new checkout.");
    }

    const quote = await getQuoteFromTransaction(tx, input);
    const reference = generateOrderNumber();
    const expiresAt = new Date(Date.now() + HOLD_MINUTES * 60 * 1000);
    const [created] = await tx.insert(marketplaceReservations).values({
      reference,
      idempotencyKey: input.idempotencyKey,
      userId: input.customer.userId,
      customerEmail: input.customer.email.toLowerCase(),
      customerFirstName: input.customer.firstName.slice(0, 80),
      customerLastName: input.customer.lastName.slice(0, 80),
      customerPhone: input.customer.phone?.slice(0, 30) || null,
      deliveryRegion: input.region,
      deliveryAddress: input.address.trim(),
      items: quote.items,
      subtotal: quote.subtotal.toFixed(2),
      shipping: quote.shipping.toFixed(2),
      total: quote.total.toFixed(2),
      currency: "GHS",
      status: "reserved",
      expiresAt,
    }).returning();
    await tx.insert(payments).values({
      reference,
      amount: quote.total.toFixed(2),
      currency: "GHS",
      provider: "paystack",
      status: "pending",
      gatewayResponse: { reservationId: created.id },
    });
    return { existing: false, reference, expiresAt, total: quote.total, email: input.customer.email, items: quote.items };
  });

  if (reservation.existing) return reservation;

  const siteUrl = getPublicSiteUrl() || requestOrigin;
  let responseData: { status?: boolean; message?: string; data?: { authorization_url?: string; access_code?: string; reference?: string } };
  try {
    const secret = paystackSecret();
    const response = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        email: reservation.email,
        amount: Math.round(Number(reservation.total) * 100),
        currency: "GHS",
        reference: reservation.reference,
        callback_url: `${siteUrl}/payment/callback`,
        metadata: { kind: "marketplace_order", reservation_reference: reservation.reference },
      }),
      signal: AbortSignal.timeout(15_000),
    });
    responseData = await response.json();
    if (!response.ok || !responseData.status || !responseData.data?.authorization_url || responseData.data.reference !== reservation.reference) {
      throw new Error(responseData.message || "Paystack could not initialize checkout.");
    }
  } catch (error) {
    await expireMarketplaceReservation(reservation.reference, "initialization_failed");
    throw new Error(error instanceof Error ? error.message : "Payment initialization failed.");
  }

  await db.update(marketplaceReservations).set({
    authorizationUrl: responseData.data!.authorization_url!,
    accessCode: responseData.data!.access_code ?? null,
    updatedAt: new Date(),
  }).where(and(eq(marketplaceReservations.reference, reservation.reference), eq(marketplaceReservations.status, "reserved")));

  return { existing: false, reference: reservation.reference, authorizationUrl: responseData.data!.authorization_url!, expiresAt: reservation.expiresAt };
}

export async function verifyPaystackReference(reference: string): Promise<PaystackTransaction> {
  if (!/^[A-Za-z0-9_-]{8,100}$/.test(reference)) throw new Error("Invalid payment reference.");
  const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${paystackSecret()}` },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const result = await response.json() as { status?: boolean; message?: string; data?: PaystackTransaction };
  if (!response.ok || !result.status || !result.data) throw new Error(result.message || "Payment verification failed.");
  return result.data;
}

function applyStockDelta(products: Product[], itemList: ReservationItem[], direction: -1 | 1): Product[] {
  const delta = new Map<string, number>();
  for (const item of itemList) delta.set(item.productId, (delta.get(item.productId) ?? 0) + item.quantity * direction);
  const productIds = new Set(products.map((product) => product.id));
  for (const [productId, change] of delta) {
    if (change > 0 && !productIds.has(productId)) throw new Error(`Cannot restore stock because product ${productId} is missing from the catalogue.`);
  }
  return products.map((product) => {
    const change = delta.get(product.id);
    if (!change) return product;
    const stock = Number(product.inStock);
    if (!Number.isSafeInteger(stock) || stock + change < 0) throw new Error(`Stock reconciliation failed for ${product.name}.`);
    return { ...product, inStock: stock + change };
  });
}

/** Idempotent order finalizer shared by the browser callback and Paystack webhook. */
export async function finalizeMarketplacePayment(reference: string, transaction: PaystackTransaction) {
  if (transaction.reference !== reference || transaction.status !== "success") throw new Error("Paystack has not confirmed a successful payment.");

  const result = await db.transaction(async (tx) => {
    const [catalogueRow] = await tx.select().from(cmsContent).where(eq(cmsContent.slug, PRODUCTS_SLUG)).limit(1).for("update");
    if (!catalogueRow) throw new Error("Catalogue is unavailable for payment reconciliation.");
    const [reservation] = await tx.select().from(marketplaceReservations)
      .where(eq(marketplaceReservations.reference, reference)).limit(1).for("update");
    if (!reservation) throw new Error("No matching checkout reservation was found.");

    if (reservation.submissionId && ["paid", "payment_review", "refunded"].includes(reservation.status)) {
      const [existingSubmission] = await tx.select().from(submissions).where(eq(submissions.id, reservation.submissionId)).limit(1);
      const payload = (existingSubmission?.payload as Record<string, unknown>) ?? {};
      return { duplicate: true, submissionId: reservation.submissionId, trackingNumber: String(payload.trackingNumber || ""), status: reservation.status };
    }

    const expectedAmount = Math.round(Number(reservation.total) * 100);
    const actualAmount = Number(transaction.amount);
    const amountMatches = Number.isSafeInteger(actualAmount) && actualAmount === expectedAmount;
    const currencyMatches = transaction.currency === reservation.currency;
    const emailMatches = (transaction.customer?.email || "").trim().toLowerCase() === reservation.customerEmail.toLowerCase();
    const paymentValid = amountMatches && currencyMatches && emailMatches;
    const items = asReservationItems(reservation.items);
    if (!items.length) throw new Error("The reserved order items are missing.");

    const currentProducts = mergeCatalogueContent(catalogueRow.content);
    let stockCommitted = false;
    let stockProblem = "";
    const stillReserved = reservation.status === "reserved" && reservation.expiresAt > new Date();

    if (paymentValid) {
      if (stillReserved) {
        const activeHolds = await tx.select({ items: marketplaceReservations.items, reference: marketplaceReservations.reference })
          .from(marketplaceReservations)
          .where(and(inArray(marketplaceReservations.status, ["reserved", "payment_review"]), gt(marketplaceReservations.expiresAt, new Date())));
        const otherHolds = reservedQuantities(activeHolds.filter((hold) => hold.reference !== reference));
        const insufficient = items.find((item) => {
          const product = currentProducts.find((p) => p.id === item.productId);
          return !product || Number(product.inStock) - (otherHolds.get(item.productId) ?? 0) < item.quantity;
        });
        if (insufficient) stockProblem = `Stock for ${insufficient.name} changed during payment. Admin reconciliation is required.`;
        else stockCommitted = true;
      } else {
        const activeHolds = await tx.select({ items: marketplaceReservations.items })
          .from(marketplaceReservations)
          .where(and(inArray(marketplaceReservations.status, ["reserved", "payment_review"]), gt(marketplaceReservations.expiresAt, new Date())));
        const otherHolds = reservedQuantities(activeHolds);
        const insufficient = items.find((item) => {
          const product = currentProducts.find((p) => p.id === item.productId);
          return !product || Number(product.inStock) - (otherHolds.get(item.productId) ?? 0) < item.quantity;
        });
        if (insufficient) stockProblem = `Payment arrived after the stock hold expired. ${insufficient.name} needs admin reconciliation.`;
        else stockCommitted = true;
      }
    }

    const paymentReview = !paymentValid || !stockCommitted;
    let nextContent = catalogueRow.content as Record<string, unknown>;
    if (stockCommitted && !paymentReview) {
      const products = applyStockDelta(currentProducts, items, -1);
      nextContent = { ...nextContent, products };
      await tx.update(cmsContent).set({ content: nextContent, updatedAt: new Date() }).where(eq(cmsContent.id, catalogueRow.id));
    }

    const trackingNumber = generateTrackingNumber("MKT");
    const status = paymentReview ? "payment_review" : "pending";
    const paymentStatus = paymentReview ? "review" : "paid";
    const summary = items.map((item) => `${item.quantity} × ${item.name}`).join(", ");
    const payload = {
      kind: "marketplace_order",
      trackingNumber,
      orderNumber: trackingNumber,
      paymentReference: reference,
      paymentStatus,
      paymentVerified: true,
      items,
      delivery: { region: reservation.deliveryRegion, address: reservation.deliveryAddress },
      subtotal: Number(reservation.subtotal),
      shipping: Number(reservation.shipping),
      total: Number(reservation.total),
      currency: reservation.currency,
      stockCommitted,
      reconciliationNote: paymentReview ? (stockProblem || "Payment details require manual review.") : null,
    };
    const [created] = await tx.insert(submissions).values({
      type: "marketplace",
      userId: reservation.userId,
      status,
      total: reservation.total,
      currency: reservation.currency,
      firstName: reservation.customerFirstName,
      lastName: reservation.customerLastName,
      email: reservation.customerEmail,
      phone: reservation.customerPhone,
      summary,
      payload,
    }).returning();

    await tx.insert(orderStatusEvents).values({
      submissionId: created.id,
      fromStatus: null,
      toStatus: status,
      note: paymentReview ? (stockProblem || "Payment was received and requires admin review.") : "Payment verified by Paystack.",
      changedBy: null,
      isCustomerVisible: true,
    });
    await tx.update(marketplaceReservations).set({
      status: paymentReview ? "payment_review" : "paid",
      paymentVerifiedAt: new Date(),
      submissionId: created.id,
      expiresAt: paymentReview ? new Date(Date.now() + 24 * 60 * 60 * 1000) : reservation.expiresAt,
      updatedAt: new Date(),
    }).where(eq(marketplaceReservations.id, reservation.id));
    await tx.update(payments).set({
      submissionId: created.id,
      status: paymentReview ? "review" : "success",
      verifiedAt: new Date(),
      gatewayResponse: { reference, status: transaction.status, amount: transaction.amount, currency: transaction.currency, paymentValid, stockCommitted },
      updatedAt: new Date(),
    }).where(eq(payments.reference, reference));

    return { duplicate: false, submissionId: created.id, trackingNumber, status: paymentReview ? "payment_review" : "paid", email: reservation.customerEmail, name: `${reservation.customerFirstName || ""} ${reservation.customerLastName || ""}`.trim(), summary, total: Number(reservation.total), paymentReview };
  });

  if (!result.duplicate && result.email) {
    if (result.paymentReview) {
      const siteUrl = getPublicSiteUrl();
      await sendEmail({ to: result.email, subject: `Payment received — ${result.trackingNumber}`, html: `<p>Hello ${escapeHtml(result.name)},</p><p>We received your payment. Your order is undergoing a manual stock/payment review before fulfilment.</p><p><strong>Tracking reference:</strong> ${escapeHtml(result.trackingNumber)}</p>${siteUrl ? `<p><a href="${escapeHtml(siteUrl)}/track?tracking=${encodeURIComponent(result.trackingNumber)}">Track your order</a></p>` : ""}` }).catch(() => undefined);
    } else {
      await sendOrderConfirmation({ to: result.email, name: result.name, ref: result.trackingNumber, summary: result.summary, total: result.total, currency: "GHS", isOrder: true }).catch(() => undefined);
    }
  }
  return result;
}

/** Expires stale holds. Since stock is only decremented after successful payment,
 * expiry releases the hold by changing its state; it does not touch catalogue stock. */
export async function expireMarketplaceReservation(reference: string, reason = "expired"): Promise<boolean> {
  return db.transaction(async (tx) => {
    await tx.select({ id: cmsContent.id }).from(cmsContent).where(eq(cmsContent.slug, PRODUCTS_SLUG)).limit(1).for("update");
    const [reservation] = await tx.select().from(marketplaceReservations).where(eq(marketplaceReservations.reference, reference)).limit(1).for("update");
    if (!reservation || reservation.status !== "reserved") return false;
    await tx.update(marketplaceReservations).set({ status: "expired", updatedAt: new Date() }).where(eq(marketplaceReservations.id, reservation.id));
    await tx.update(payments).set({ status: reason === "initialization_failed" ? "failed" : "expired", updatedAt: new Date() }).where(and(eq(payments.reference, reference), eq(payments.status, "pending")));
    return true;
  });
}

export async function expireStaleMarketplaceReservations(limit = 100): Promise<number> {
  const stale = await db.select({ reference: marketplaceReservations.reference })
    .from(marketplaceReservations)
    .where(and(eq(marketplaceReservations.status, "reserved"), lt(marketplaceReservations.expiresAt, new Date())))
    .limit(Math.max(1, Math.min(limit, 500)));
  let count = 0;
  for (const row of stale) if (await expireMarketplaceReservation(row.reference)) count += 1;
  return count;
}

/** Restore stock exactly once after Paystack confirms a refund. */
export async function markMarketplaceRefunded(reference: string) {
  return db.transaction(async (tx) => {
    const [catalogueRow] = await tx.select().from(cmsContent).where(eq(cmsContent.slug, PRODUCTS_SLUG)).limit(1).for("update");
    const [reservation] = await tx.select().from(marketplaceReservations).where(eq(marketplaceReservations.reference, reference)).limit(1).for("update");
    if (!reservation) return { ok: false, error: "Reservation not found." };
    if (reservation.status === "refunded" || reservation.stockRestoredAt) return { ok: true, duplicate: true };

    // Only a successfully committed sale reduced catalogue stock. Payment-review
    // orders were held for manual review and never decremented stock.
    if (reservation.status === "paid" && !reservation.stockRestoredAt) {
      if (!catalogueRow) throw new Error("Catalogue row missing during refund stock restoration.");
      const products = applyStockDelta(mergeCatalogueContent(catalogueRow.content), asReservationItems(reservation.items), 1);
      const current = catalogueRow.content as Record<string, unknown>;
      await tx.update(cmsContent).set({ content: { ...current, products }, updatedAt: new Date() }).where(eq(cmsContent.id, catalogueRow.id));
    }
    await tx.update(marketplaceReservations).set({ status: "refunded", stockRestoredAt: new Date(), updatedAt: new Date() }).where(eq(marketplaceReservations.id, reservation.id));
    await tx.update(payments).set({ status: "refunded", updatedAt: new Date() }).where(eq(payments.reference, reference));
    if (reservation.submissionId) {
      const [order] = await tx.select().from(submissions).where(eq(submissions.id, reservation.submissionId)).limit(1);
      if (order) {
        await tx.update(submissions).set({ status: "refunded", updatedAt: new Date() }).where(eq(submissions.id, order.id));
        await tx.insert(orderStatusEvents).values({ submissionId: order.id, fromStatus: order.status, toStatus: "refunded", note: "Refund processed by Paystack. Stock restored where applicable.", changedBy: null, isCustomerVisible: true });
      }
    }
    return { ok: true, duplicate: false };
  });
}
