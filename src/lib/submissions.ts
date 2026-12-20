// Bookings & orders store — backed by the real Postgres `submissions` table
// via /api/submissions, so every customer's booking is visible to the admin
// portal on any device.

export type SubmissionType =
  | "construction"
  | "event"
  | "salon"
  | "travel"
  | "logistics"
  | "tech-repair"
  | "car-rental"
  | "marketplace"
  | "graphic-design";

export type SubmissionStatus = "pending" | "payment_review" | "reviewed" | "accepted" | "processing" | "completed" | "rejected" | "shipped" | "at_pickup" | "out_for_delivery" | "delivered" | "cancelled" | "refund_pending" | "refunded";

export type Submission = {
  id: string;
  type: SubmissionType;
  createdAt: string;
  status: SubmissionStatus;
  total?: number;
  currency?: string;
  customer?: { firstName: string; lastName: string; email: string; phone: string; whatsapp?: string };
  summary?: string;
  payload: Record<string, unknown>;
};

export async function getSubmissions(filters?: {
  type?: SubmissionType;
  status?: SubmissionStatus;
  /** Scope to the signed-in user's own records (server-enforced). */
  mine?: boolean;
}): Promise<Submission[]> {
  try {
    const params = new URLSearchParams();
    if (filters?.type) params.set("type", filters.type);
    if (filters?.status) params.set("status", filters.status);
    if (filters?.mine) params.set("mine", "1");
    const qs = params.toString();
    const res = await fetch(`/api/submissions${qs ? `?${qs}` : ""}`, { cache: "no-store" });
    const data = await res.json();
    if (!data.ok) return [];
    return data.data as Submission[];
  } catch {
    return [];
  }
}

export async function getSubmissionsByType(type: SubmissionType): Promise<Submission[]> {
  return getSubmissions({ type });
}

export async function addSubmission(
  data: Omit<Submission, "id" | "createdAt" | "status">,
): Promise<Submission | null> {
  try {
    const res = await fetch("/api/submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) return null;
    return json.data as Submission;
  } catch {
    return null;
  }
}

export async function updateSubmissionStatus(
  id: string,
  status: SubmissionStatus,
  extras?: {
    driverName?: string;
    driverPhone?: string;
    pickupLocation?: string;
    pickupCode?: string;
    estimatedDelivery?: string;
    instructions?: string;
  }
): Promise<boolean> {
  try {
    const res = await fetch(`/api/submissions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ status, ...extras }),
    });
    const data = await res.json();
    return res.ok && !!data.ok;
  } catch {
    return false;
  }
}

export async function removeSubmission(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/submissions/${id}`, { method: "DELETE" });
    const data = await res.json();
    return res.ok && !!data.ok;
  } catch {
    return false;
  }
}

export async function pendingCount(type?: SubmissionType): Promise<number> {
  const all = await getSubmissions(type ? { type } : undefined);
  return all.filter((s) => s.status === "pending").length;
}

/**
 * Verify a Paystack payment server-side AND create the marketplace order in
 * one atomic call. The server recomputes the total from the DB, verifies the
 * transaction with Paystack, checks idempotency, decrements stock, and only
 * then creates the order. Returns the tracking number on success.
 *
 * Use this instead of addSubmission() for marketplace checkout after a real
 * Paystack success callback.
 */
/** Legacy client-callback checkout has been intentionally disabled. All
 * marketplace payments must use /api/marketplace/initialize and the server-side
 * Paystack webhook/callback reconciliation pipeline. */
export async function verifyAndCreateOrder(_data: {
  reference: string;
  items: Array<{ productId: string; name: string; quantity: number; price: number }>;
  delivery: { region: string; address: string };
  customer: { firstName: string; lastName: string; email: string; phone: string };
  summary?: string;
}): Promise<{ ok: boolean; trackingNumber?: string; error?: string }> {
  return { ok: false, error: "Legacy checkout is disabled. Please use the secure hosted checkout flow." };
}
