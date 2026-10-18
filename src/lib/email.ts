import "server-only";

/**
 * Founders & Footsteps — Unified Email Service
 * Priority: Brevo (all recipients) → Resend → Gmail SMTP → Console
 *
 * Both Brevo and Resend confirmed working ✓
 */

const SENDER_NAME = process.env.SENDER_NAME || "Founders & Footsteps";

// ── Brevo (primary — works for ALL recipients without domain) ─────────────
async function sendViaBrevo(to: string, subject: string, html: string): Promise<{ ok: boolean; error?: string }> {
  const key = process.env.BREVO_API_KEY;
  if (!key) return { ok: false, error: "no key" };

  const body = JSON.stringify({
    sender: { name: SENDER_NAME, email: "noreply@founders-footsteps.com" },
    to: [{ email: to }],
    subject,
    htmlContent: html,
  });

  return new Promise((resolve) => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const https = require("https");
    const req = https.request(
      {
        hostname: "api.brevo.com",
        path: "/v3/smtp/email",
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api-key": key,
          "Content-Length": Buffer.byteLength(body),
        },
      },
      (res: { statusCode: number; on: (e: string, cb: (d: Buffer) => void) => void }) => {
        let d = "";
        res.on("data", (c: Buffer) => (d += c));
        res.on("end", () => {
          if (res.statusCode === 201 || res.statusCode === 200) {
            resolve({ ok: true });
          } else {
            try {
              const parsed = JSON.parse(d);
              resolve({ ok: false, error: parsed.message || `Brevo ${res.statusCode}` });
            } catch {
              resolve({ ok: false, error: `Brevo HTTP ${res.statusCode}` });
            }
          }
        });
      }
    );
    req.on("error", (e: Error) => resolve({ ok: false, error: e.message }));
    req.write(body);
    req.end();
  });
}

// ── Resend (secondary) ───────────────────────────────────────────────────
async function sendViaResend(to: string, subject: string, html: string): Promise<{ ok: boolean; error?: string }> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, error: "no key" };
  const from = process.env.RESEND_FROM_EMAIL || `${SENDER_NAME} <onboarding@resend.dev>`;
  try {
    const { Resend } = await import("resend");
    const r = new Resend(key);
    const res = await r.emails.send({ from, to, subject, html });
    const err = (res as { error?: { message: string } }).error;
    if (err) return { ok: false, error: err.message };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Resend error" };
  }
}

// ── Gmail SMTP (tertiary) ────────────────────────────────────────────────
async function sendViaGmail(to: string, subject: string, html: string): Promise<{ ok: boolean; error?: string }> {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass || pass === "replace-with-app-password") return { ok: false, error: "not configured" };
  try {
    const nm = await import("nodemailer");
    const t = nm.createTransport({ service: "gmail", auth: { user, pass } });
    await t.sendMail({ from: `"${SENDER_NAME}" <${user}>`, to, subject, html });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Gmail error" };
  }
}

// ── Main send — tries in order ───────────────────────────────────────────
export async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ ok: boolean; provider?: string; error?: string }> {
  // 1. Brevo
  let r = await sendViaBrevo(opts.to, opts.subject, opts.html);
  if (r.ok) {
    console.log(`[EMAIL] ✓ Brevo → ${opts.to}`);
    return { ok: true, provider: "brevo" };
  }
  console.warn(`[EMAIL] Brevo failed: ${r.error}`);

  // 2. Resend
  r = await sendViaResend(opts.to, opts.subject, opts.html);
  if (r.ok) {
    console.log(`[EMAIL] ✓ Resend → ${opts.to}`);
    return { ok: true, provider: "resend" };
  }
  console.warn(`[EMAIL] Resend failed: ${r.error}`);

  // 3. Gmail
  r = await sendViaGmail(opts.to, opts.subject, opts.html);
  if (r.ok) {
    console.log(`[EMAIL] ✓ Gmail → ${opts.to}`);
    return { ok: true, provider: "gmail" };
  }

  // 4. Console fallback (dev only)
  console.log(`[EMAIL] ✗ All providers failed for: ${opts.to} | Subject: ${opts.subject}`);
  return { ok: false, error: "All email providers failed" };
}

// ── Branded email shell ──────────────────────────────────────────────────
function shell(body: string, preheader = ""): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  ${preheader ? `<div style="display:none;max-height:0;overflow:hidden;">${preheader}</div>` : ""}
</head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:'Segoe UI',Tahoma,Arial,sans-serif;">
  <div style="max-width:560px;margin:28px auto;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
    <!-- Header -->
    <div style="background:linear-gradient(135deg,#2563eb 0%,#4f46e5 100%);padding:28px 32px;text-align:center;">
      <table width="100%" cellpadding="0" cellspacing="0"><tr>
        <td style="text-align:center;">
          <div style="display:inline-flex;align-items:center;gap:10px;">
            <div style="width:36px;height:36px;border-radius:10px;background:rgba(255,255,255,0.2);display:inline-flex;align-items:center;justify-content:center;font-weight:900;font-size:18px;color:#fff;line-height:36px;">F</div>
            <div style="display:inline-block;text-align:left;vertical-align:middle;">
              <div style="color:#fff;font-size:17px;font-weight:700;line-height:1.2;">Founders &amp; Footsteps</div>
              <div style="color:rgba(255,255,255,0.7);font-size:9px;letter-spacing:2px;text-transform:uppercase;">Apex Lifestyle Syndicate</div>
            </div>
          </div>
        </td>
      </tr></table>
    </div>
    <!-- Body -->
    <div style="padding:28px 32px;">${body}</div>
    <!-- Footer -->
    <div style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:20px 32px;text-align:center;">
      <p style="color:#64748b;font-size:12px;margin:0 0 6px;">
        Questions? Call <a href="tel:+233261404904" style="color:#2563eb;text-decoration:none;">0261404904</a>
        &nbsp;·&nbsp; WhatsApp <a href="https://wa.me/233257664762" style="color:#2563eb;text-decoration:none;">0257664762</a>
      </p>
      <p style="color:#94a3b8;font-size:11px;margin:0;">
        &copy; ${new Date().getFullYear()} Founders &amp; Footsteps &middot; Accra, Ghana
      </p>
    </div>
  </div>
</body>
</html>`;
}

// ── OTP email ────────────────────────────────────────────────────────────
export async function sendOtpEmail(opts: {
  to: string;
  name: string;
  code: string;
  type: "register" | "reset" | "login";
  expiresMinutes?: number;
}): Promise<{ ok: boolean; error?: string }> {
  const min = opts.expiresMinutes ?? 15;

  const config = {
    register: {
      subject: "Verify your email — Founders & Footsteps",
      heading: "Verify Your Email",
      body: `Welcome to Founders &amp; Footsteps! Use the code below to verify your email address and complete your registration.`,
      preheader: `Your verification code is ${opts.code}`,
    },
    reset: {
      subject: "Reset your password — Founders & Footsteps",
      heading: "Reset Your Password",
      body: `We received a request to reset your password. Use the code below to continue. If you didn&apos;t request this, you can safely ignore this email.`,
      preheader: `Your password reset code is ${opts.code}`,
    },
    login: {
      subject: "Your login code — Founders & Footsteps",
      heading: "Login Verification",
      body: `Use the code below to complete your sign-in to Founders &amp; Footsteps.`,
      preheader: `Your login code is ${opts.code}`,
    },
  }[opts.type];

  const body = `
    <h2 style="color:#1e293b;font-size:22px;font-weight:700;margin:0 0 6px;">${config.heading}</h2>
    <p style="color:#64748b;font-size:14px;margin:0 0 4px;">Hi ${opts.name || "there"},</p>
    <p style="color:#64748b;font-size:14px;line-height:1.6;margin:0 0 28px;">${config.body}</p>

    <div style="background:linear-gradient(135deg,#f8fafc,#f1f5f9);border:2px dashed #cbd5e1;border-radius:16px;padding:28px;text-align:center;margin:0 0 24px;">
      <p style="color:#64748b;font-size:11px;text-transform:uppercase;letter-spacing:2px;margin:0 0 12px;font-weight:600;">Your Verification Code</p>
      <p style="color:#1e293b;font-size:48px;font-weight:900;letter-spacing:14px;margin:0;font-family:'Courier New',monospace;line-height:1;">${opts.code}</p>
    </div>

    <table width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td style="background:#fff3cd;border:1px solid #ffc107;border-radius:10px;padding:12px 16px;">
          <p style="color:#664d03;font-size:12px;margin:0;">
            ⏱ This code expires in <strong>${min} minutes</strong>.
            &nbsp;·&nbsp; 🔒 Never share this code with anyone.
          </p>
        </td>
      </tr>
    </table>
  `;

  return sendEmail({
    to: opts.to,
    subject: config.subject,
    html: shell(body, config.preheader),
  });
}

// ── Welcome email ────────────────────────────────────────────────────────
export async function sendWelcomeEmail(opts: { to: string; name: string }): Promise<{ ok: boolean }> {
  const body = `
    <h2 style="color:#1e293b;font-size:22px;font-weight:700;margin:0 0 8px;">Welcome, ${opts.name}! 🎉</h2>
    <p style="color:#64748b;font-size:14px;line-height:1.6;margin:0 0 20px;">
      Your account is ready. You can now book services, shop our marketplace, track orders, and manage everything from one place.
    </p>
    <div style="background:#f0fdf4;border-radius:14px;padding:18px;margin:0 0 20px;">
      <p style="color:#166534;font-size:13px;font-weight:600;margin:0 0 10px;">What you can do:</p>
      <ul style="color:#15803d;font-size:13px;margin:0;padding-left:18px;line-height:2;">
        <li>Book construction, events, salon, travel &amp; more</li>
        <li>Shop phones, laptops, TVs &amp; appliances</li>
        <li>Track your shipments in real-time</li>
        <li>Receive notifications for every update</li>
      </ul>
    </div>
    <div style="text-align:center;">
      <a href="https://founders-footsteps.vercel.app" style="display:inline-block;padding:14px 32px;background:linear-gradient(135deg,#2563eb,#4f46e5);color:#fff;border-radius:100px;font-weight:700;font-size:15px;text-decoration:none;">
        Explore Now →
      </a>
    </div>
  `;
  return sendEmail({ to: opts.to, subject: "Welcome to Founders & Footsteps! 🎉", html: shell(body, `Welcome ${opts.name}! Your account is ready.`) });
}

// ── Order/booking confirmation ───────────────────────────────────────────
export async function sendOrderConfirmation(opts: {
  to: string;
  name: string;
  ref: string;
  summary: string;
  total?: number;
  currency?: string;
  isOrder?: boolean;
  estimatedDelivery?: string;
}): Promise<{ ok: boolean }> {
  const sym = opts.currency === "USD" ? "$" : "GH₵";
  const icon = opts.isOrder ? "🛍️" : "📋";
  const body = `
    <div style="text-align:center;font-size:48px;margin:0 0 16px;">${icon}</div>
    <h2 style="color:#1e293b;font-size:22px;font-weight:700;text-align:center;margin:0 0 6px;">
      ${opts.isOrder ? "Order Confirmed!" : "Booking Received!"}
    </h2>
    <p style="color:#64748b;font-size:14px;text-align:center;margin:0 0 24px;">
      Hi ${opts.name}, ${opts.isOrder ? "your order is being processed." : "our team will contact you shortly."}
    </p>
    <div style="background:#f0f9ff;border:1.5px solid #bae6fd;border-radius:14px;padding:20px;text-align:center;margin:0 0 20px;">
      <p style="color:#0369a1;font-size:11px;text-transform:uppercase;letter-spacing:1.5px;margin:0 0 8px;font-weight:600;">Reference Number</p>
      <p style="color:#1e293b;font-size:24px;font-weight:900;letter-spacing:4px;margin:0;font-family:'Courier New',monospace;">${opts.ref}</p>
    </div>
    <table width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;border-collapse:collapse;">
      <tr><td style="color:#64748b;padding:7px 0;border-bottom:1px solid #f1f5f9;">Summary</td><td style="color:#1e293b;text-align:right;font-weight:600;padding:7px 0;border-bottom:1px solid #f1f5f9;">${opts.summary}</td></tr>
      ${opts.total ? `<tr><td style="color:#1e293b;padding:10px 0;font-weight:700;font-size:16px;">Total</td><td style="color:#2563eb;text-align:right;font-weight:900;font-size:20px;padding:10px 0;">${sym}${opts.total.toLocaleString()}</td></tr>` : ""}
      ${opts.estimatedDelivery ? `<tr><td style="color:#64748b;padding:7px 0;">Estimated Delivery</td><td style="color:#1e293b;text-align:right;font-weight:600;padding:7px 0;">${opts.estimatedDelivery}</td></tr>` : ""}
    </table>
    <p style="color:#94a3b8;font-size:12px;text-align:center;margin:20px 0 0;">Keep your reference number for tracking. You can track at <a href="https://founders-footsteps.vercel.app/track?tracking=${opts.ref}" style="color:#2563eb;">founders-footsteps.vercel.app/track</a></p>
  `;
  return sendEmail({
    to: opts.to,
    subject: `${opts.isOrder ? "✅ Order" : "📋 Booking"} Confirmed — ${opts.ref}`,
    html: shell(body),
  });
}

// ── Status update email ──────────────────────────────────────────────────
export async function sendStatusUpdate(opts: {
  to: string;
  name: string;
  ref: string;
  status: string;
  message: string;
  type?: "order" | "booking" | "shipment";
}): Promise<{ ok: boolean }> {
  const icons: Record<string, string> = {
    confirmed: "✅", processing: "⚙️", accepted: "✅",
    shipped: "🚚", at_pickup: "📍", out_for_delivery: "🏃",
    delivered: "🎉", completed: "✅", cancelled: "❌",
    in_transit: "🚢", arrived_port: "⚓", clearing_customs: "🏛️",
  };
  const icon = icons[opts.status] || "📬";
  const label = opts.status.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());

  const body = `
    <div style="text-align:center;font-size:44px;margin:0 0 16px;">${icon}</div>
    <h2 style="color:#1e293b;font-size:20px;font-weight:700;text-align:center;margin:0 0 6px;">${label}</h2>
    <p style="color:#64748b;font-size:14px;text-align:center;margin:0 0 20px;">Hi ${opts.name},</p>
    <div style="background:#f8fafc;border-radius:12px;padding:18px;margin:0 0 16px;">
      <p style="color:#1e293b;font-size:14px;font-weight:600;margin:0 0 8px;">
        Your ${opts.type || "order"} is now: <span style="color:#2563eb;">${label}</span>
      </p>
      <p style="color:#64748b;font-size:13px;margin:0;">${opts.message}</p>
    </div>
    <p style="color:#94a3b8;font-size:12px;text-align:center;margin:0;">Reference: <strong>${opts.ref}</strong></p>
  `;
  return sendEmail({
    to: opts.to,
    subject: `${icon} ${label} — ${opts.ref}`,
    html: shell(body),
  });
}
