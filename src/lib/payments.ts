// Paystack payment integration — client-side only
// Live public key: pk_live_e7909114e62675083a23170caeafcd01973733e9

const PAYSTACK_KEY = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY ?? "";

export function isPaymentsEnabled(): boolean {
  return !!PAYSTACK_KEY && !PAYSTACK_KEY.includes("replace_me");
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
}

export function pay(opts: PayOptions): void {
  if (typeof window === "undefined") return;

  const ref = opts.reference ?? `FF-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  // No key or manual mode — proceed without payment gateway
  if (!isPaymentsEnabled()) {
    console.warn("[Paystack] Not configured — using manual reference:", ref);
    opts.onSuccess(ref);
    return;
  }

  preloadPaystack()
    .then(() => {
      if (!window.PaystackPop) {
        console.warn("[Paystack] PaystackPop not available after load");
        opts.onSuccess(`offline_${ref}`);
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
      // Graceful degradation — allow order to proceed with manual reference
      opts.onSuccess(`manual_${ref}`);
    });
}

// Verify a Paystack transaction server-side
export async function verifyPaystackTransaction(reference: string): Promise<{
  ok: boolean;
  status?: string;
  amount?: number;
  currency?: string;
  paid?: boolean;
}> {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) return { ok: false };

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
        amount: tx.amount / 100, // pesewas to GHS
        currency: tx.currency,
        paid: tx.status === "success",
      };
    }
    return { ok: false };
  } catch {
    return { ok: false };
  }
}
