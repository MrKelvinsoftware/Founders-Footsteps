// Paystack payment integration — client-side inline checkout.
// Server-side verification happens in /api/payments/verify before any
// order is created. Never trust the client callback alone.

const PAYSTACK_KEY = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY ?? "";

export function isPaymentsEnabled(): boolean {
  return PAYSTACK_KEY.startsWith("pk_test_") || PAYSTACK_KEY.startsWith("pk_live_");
}

declare global {
  interface Window {
    PaystackPop?: {
      setup: (opts: Record<string, unknown>) => { openIframe: () => void };
    };
  }
}

// Preload script (also called from PaystackPreloader component on app mount)
let scriptLoadPromise: Promise<void> | null = null;

export function preloadPaystack(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (scriptLoadPromise) return scriptLoadPromise;

  scriptLoadPromise = new Promise((resolve, reject) => {
    if (window.PaystackPop) { resolve(); return; }
    const existing = document.querySelector('script[src*="paystack"]');
    if (existing) {
      let tries = 0;
      const poll = setInterval(() => {
        if (window.PaystackPop) { clearInterval(poll); resolve(); }
        if (++tries > 100) { clearInterval(poll); reject(new Error("Paystack timeout")); }
      }, 100);
      return;
    }
    const s = document.createElement("script");
    s.src = "https://js.paystack.co/v1/inline.js";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Paystack script load failed"));
    document.head.appendChild(s);
  });

  return scriptLoadPromise;
}

export interface PayOptions {
  amountGHS: number;
  email: string;
  name?: string;
  phone?: string;
  reference?: string;
  metadata?: Record<string, unknown>;
  onSuccess: (reference: string, data?: Record<string, unknown>) => void | Promise<void>;
  onCancel?: () => void;
  /** Called when the gateway could not be reached or is misconfigured.
   *  The customer should be shown an error — no order should be created. */
  onError?: (message: string) => void;
}

export function pay(opts: PayOptions): void {
  if (typeof window === "undefined") return;

  const ref = opts.reference ?? `FF-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  // Payments not configured — this is an error, not a silent success.
  // The customer must be informed; no order should be created.
  if (!isPaymentsEnabled()) {
    const msg = "Payment gateway is not configured. Please contact support.";
    console.error("[Paystack]", msg);
    opts.onError?.(msg);
    return;
  }

  preloadPaystack()
    .then(() => {
      if (!window.PaystackPop) {
        const msg = "Payment gateway failed to initialise. Please try again.";
        console.error("[Paystack] PaystackPop not available after load");
        opts.onError?.(msg);
        return;
      }

      const handler = window.PaystackPop.setup({
        key: PAYSTACK_KEY,
        email: opts.email,
        amount: Math.round(opts.amountGHS * 100), // Convert GHS to pesewas
        currency: "GHS",
        ref,
        firstname: opts.name?.split(" ")[0] ?? "",
        lastname: opts.name?.split(" ").slice(1).join(" ") ?? "",
        phone: opts.phone ?? "",
        metadata: {
          custom_fields: [
            {
              display_name: "Customer",
              variable_name: "customer_name",
              value: opts.name ?? opts.email,
            },
            ...(opts.metadata
              ? Object.entries(opts.metadata).map(([k, v]) => ({
                  display_name: k.replace(/_/g, " "),
                  variable_name: k,
                  value: String(v),
                }))
              : []),
          ],
        },
        channels: ["card", "bank", "ussd", "mobile_money", "bank_transfer"],
        callback: (response: { reference: string; status: string; trans: string; transaction: string }) => {
          // This is a genuine Paystack success callback with a real reference.
          // The server MUST still verify this reference before fulfilling the order.
          opts.onSuccess(response.reference, {
            status: response.status,
            transaction: response.trans || response.transaction,
          });
        },
        onClose: () => {
          opts.onCancel?.();
        },
      });

      handler.openIframe();
    })
    .catch((err) => {
      console.error("[Paystack] Failed to load:", err);
      // Do NOT fake a success — surface the error so no bogus order is created.
      opts.onError?.("Unable to load the payment gateway. Please check your connection and try again.");
    });
}

// Verify a Paystack transaction server-side
export async function verifyPaystackTransaction(reference: string): Promise<{
  ok: boolean;
  status?: string;
  /** Amount in GHS (human readable). */
  amount?: number;
  /**
   * Amount in pesewas — Paystack's smallest currency unit (1 GHS = 100
   * pesewas). THIS is the field to use for comparisons: `amount` has already
   * been divided by 100, so comparing it against a pesewas figure will never
   * match (that unit mismatch used to fail every single payment).
   */
  amountPesewas?: number;
  currency?: string;
  paid?: boolean;
  /** Paystack's own message ("Invalid API key", "Transaction reference not found"…). */
  message?: string;
  customerEmail?: string;
}> {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  const publicKey = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY ?? "";
  if (!secretKey) return { ok: false, message: "PAYSTACK_SECRET_KEY is not configured" };

  const secretMode = secretKey.startsWith("sk_test_") ? "test"
    : secretKey.startsWith("sk_live_") ? "live" : "unknown";
  const publicMode = publicKey.startsWith("pk_test_") ? "test"
    : publicKey.startsWith("pk_live_") ? "live" : "unknown";
  if (secretMode === "unknown" || publicMode === "unknown" || secretMode !== publicMode) {
    return {
      ok: false,
      message: "Paystack public and secret keys must both be valid keys from the same environment (test or live)",
    };
  }

  try {
    const res = await fetch(`https://api.paystack.co/transaction/verify/${reference}`, {
      headers: { Authorization: `Bearer ${secretKey}` },
    });
    const data = await res.json();
    if (data.status && data.data) {
      const tx = data.data;
      return {
        ok: true,
        status: tx.status,
        amount: tx.amount / 100, // GHS
        amountPesewas: tx.amount, // integer pesewas — use for comparisons
        currency: tx.currency,
        customerEmail: typeof tx.customer?.email === "string" ? tx.customer.email : undefined,
        paid: tx.status === "success",
      };
    }
    // Paystack refused the reference (bad ref, revoked key, wrong environment…).
    // Surface its message so a failure is diagnosable instead of generic.
    return { ok: false, message: (data as { message?: string })?.message ?? "Verification rejected" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Network error contacting Paystack" };
  }
}
