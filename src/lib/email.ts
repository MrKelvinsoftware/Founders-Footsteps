import "server-only";

const SENDER_NAME = process.env.SENDER_NAME || "Founders & Footsteps";

export function getPublicSiteUrl(): string | null {
  const raw = process.env.NEXT_PUBLIC_SITE_URL;
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && process.env.NODE_ENV === "production") return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char] ?? char);
}

function validEmail(value: string): boolean {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

async function sendViaBrevo(to: string, subject: string, html: string): Promise<{ ok: boolean; error?: string }> {
  const key = process.env.BREVO_API_KEY;
  const from = process.env.EMAIL_FROM_EMAIL;
  if (!key || !from || !validEmail(from)) return { ok: false, error: "Brevo sender is not configured" };
  try {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "Content-Type": "application/json", "api-key": key },
      body: JSON.stringify({ sender: { name: SENDER_NAME, email: from }, to: [{ email: to }], subject, htmlContent: html }),
      signal: AbortSignal.timeout(12_000),
    });
    if (response.ok) return { ok: true };
    return { ok: false, error: `Brevo HTTP ${response.status}` };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Brevo request failed" };
  }
}

async function sendViaResend(to: string, subject: string, html: string): Promise<{ ok: boolean; error?: string }> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!key || !from || !from.includes("<") || !from.includes(">")) return { ok: false, error: "Resend sender is not configured" };
  try {
    const { Resend } = await import("resend");
    const client = new Resend(key);
    const result = await client.emails.send({ from, to, subject, html });
    const error = (result as { error?: { message?: string } }).error;
    return error ? { ok: false, error: error.message || "Resend rejected the email" } : { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Resend request failed" };
  }
}

async function sendViaSmtp(to: string, subject: string, html: string): Promise<{ ok: boolean; error?: string }> {
  const host = process.env.SMTP_HOST || (process.env.GMAIL_USER ? "smtp.gmail.com" : "");
  const user = process.env.SMTP_USER || process.env.GMAIL_USER || "";
  const pass = process.env.SMTP_PASSWORD || process.env.GMAIL_APP_PASSWORD || "";
  const port = Number(process.env.SMTP_PORT || (host === "smtp.gmail.com" ? 465 : 587));
  const from = process.env.SMTP_FROM_EMAIL || process.env.GMAIL_USER || "";
  if (!host || !user || !pass || !validEmail(from) || !Number.isInteger(port) || port < 1 || port > 65535) {
    return { ok: false, error: "SMTP is not configured" };
  }
  try {
    const nodemailer = await import("nodemailer");
    const transport = nodemailer.createTransport({
      host,
      port,
      secure: process.env.SMTP_SECURE === "true" || port === 465,
      auth: { user, pass },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
    await transport.sendMail({ from: `"${SENDER_NAME}" <${from}>`, to, subject, html });
    await transport.close();
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "SMTP delivery failed" };
  }
}

export async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ ok: boolean; provider?: string; error?: string }> {
  const to = typeof opts.to === "string" ? opts.to.trim().toLowerCase() : "";
  const subject = typeof opts.subject === "string" ? opts.subject.trim().slice(0, 180) : "";
  if (!validEmail(to) || !subject || typeof opts.html !== "string" || opts.html.length > 250_000) {
    return { ok: false, error: "Invalid email message" };
  }

  const providers: Array<[string, () => Promise<{ ok: boolean; error?: string }>]> = [
    ["brevo", () => sendViaBrevo(to, subject, opts.html)],
    ["resend", () => sendViaResend(to, subject, opts.html)],
    ["smtp", () => sendViaSmtp(to, subject, opts.html)],
  ];
  const failures: string[] = [];
  for (const [name, send] of providers) {
    const result = await send();
    if (result.ok) return { ok: true, provider: name };
    if (result.error && !/not configured/i.test(result.error)) failures.push(`${name}: ${result.error}`);
  }
  console.error("[EMAIL] No configured provider could deliver the message.", failures.join("; "));
  return { ok: false, error: "Email delivery is not configured or is temporarily unavailable." };
}

function shell(body: string, preheader = ""): string {
  const siteUrl = getPublicSiteUrl();
  const siteLine = siteUrl ? `<p style="color:#94a3b8;font-size:11px;margin:8px 0 0;"><a href="${escapeHtml(siteUrl)}" style="color:#94a3b8;">Visit Founders &amp; Footsteps</a></p>` : "";
  const support = process.env.SUPPORT_PHONE ? `Call ${escapeHtml(process.env.SUPPORT_PHONE)}` : "Reply to this email for assistance";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${preheader ? `<div style="display:none;max-height:0;overflow:hidden">${escapeHtml(preheader)}</div>` : ""}</head><body style="margin:0;padding:24px;background:#f5f1eb;font-family:Arial,sans-serif;color:#33251e"><div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e7ddd2;border-radius:16px;overflow:hidden"><header style="background:#3b241a;padding:24px;text-align:center;color:#f5ebdd;font-size:18px;font-weight:700">Founders &amp; Footsteps</header><main style="padding:28px">${body}</main><footer style="padding:18px 28px;background:#faf7f2;border-top:1px solid #eee5dc;text-align:center;color:#8b7768;font-size:12px">${support}${siteLine}<p style="margin:8px 0 0">&copy; ${new Date().getFullYear()} Founders &amp; Footsteps · Ghana</p></footer></div></body></html>`;
}

export async function sendOtpEmail(opts: {
  to: string;
  name: string;
  code: string;
  type: "register" | "reset" | "login";
  expiresMinutes?: number;
}): Promise<{ ok: boolean; error?: string }> {
  if (!/^\d{6}$/.test(opts.code)) return { ok: false, error: "Invalid verification code" };
  const minutes = Math.max(1, Math.min(opts.expiresMinutes ?? 10, 20));
  const content = {
    register: { subject: "Verify your email — Founders & Footsteps", heading: "Verify your email", text: "Use this code to verify your email address and complete your registration." },
    reset: { subject: "Password reset code — Founders & Footsteps", heading: "Reset your password", text: "Use this code to continue resetting your password. If you did not request this, you can ignore this email." },
    login: { subject: "Your sign-in code — Founders & Footsteps", heading: "Sign-in verification", text: "Use this code to complete your sign-in." },
  }[opts.type];
  const html = shell(`<h2 style="margin:0 0 12px;font-size:22px">${content.heading}</h2><p style="color:#6e6259;line-height:1.6">Hello ${escapeHtml(opts.name || "there")}, ${content.text}</p><div style="margin:24px 0;padding:22px;background:#f7f2eb;border:1px dashed #b79a7d;border-radius:12px;text-align:center"><div style="font-size:36px;font-weight:800;letter-spacing:10px;font-family:monospace">${opts.code}</div></div><p style="font-size:13px;color:#6e6259">This code expires in ${minutes} minutes. Do not share it with anyone.</p>`, `Your verification code expires in ${minutes} minutes.`);
  return sendEmail({ to: opts.to, subject: content.subject, html });
}

export async function sendWelcomeEmail(opts: { to: string; name: string }): Promise<{ ok: boolean }> {
  const siteUrl = getPublicSiteUrl();
  const link = siteUrl ? `<p><a href="${escapeHtml(siteUrl)}">Visit Founders &amp; Footsteps</a></p>` : "";
  const html = shell(`<h2>Welcome, ${escapeHtml(opts.name || "there")}.</h2><p>Your account has been created. You can sign in to view your account and use the services that have been opened by the business.</p>${link}`);
  const result = await sendEmail({ to: opts.to, subject: "Welcome to Founders & Footsteps", html });
  return { ok: result.ok };
}

export async function sendOrderConfirmation(opts: {
  to: string; name: string; ref: string; summary: string; total?: number;
  currency?: string; isOrder?: boolean; estimatedDelivery?: string;
}): Promise<{ ok: boolean }> {
  const siteUrl = getPublicSiteUrl();
  const trackingUrl = siteUrl ? `${siteUrl}/track?tracking=${encodeURIComponent(opts.ref)}` : "";
  const html = shell(`<h2>${opts.isOrder ? "Order received" : "Request received"}</h2><p>Hello ${escapeHtml(opts.name)},</p><p>${escapeHtml(opts.summary)}</p><p><strong>Reference:</strong> ${escapeHtml(opts.ref)}</p>${typeof opts.total === "number" ? `<p><strong>Total:</strong> ${escapeHtml(opts.currency === "USD" ? "$" : "GH₵")}${opts.total.toFixed(2)}</p>` : ""}${opts.estimatedDelivery ? `<p><strong>Estimated delivery:</strong> ${escapeHtml(opts.estimatedDelivery)}</p>` : ""}${trackingUrl ? `<p><a href="${escapeHtml(trackingUrl)}">Track your order</a></p>` : ""}`);
  const result = await sendEmail({ to: opts.to, subject: `${opts.isOrder ? "Order" : "Request"} update — ${opts.ref}`, html });
  return { ok: result.ok };
}

export async function sendStatusUpdate(opts: {
  to: string; name: string; ref: string; status: string; message: string;
  type?: "order" | "booking" | "shipment";
}): Promise<{ ok: boolean }> {
  const label = opts.status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  const html = shell(`<h2>${escapeHtml(label)}</h2><p>Hello ${escapeHtml(opts.name)},</p><p>Your ${escapeHtml(opts.type || "request")} status has been updated.</p><p>${escapeHtml(opts.message)}</p><p><strong>Reference:</strong> ${escapeHtml(opts.ref)}</p>`);
  const result = await sendEmail({ to: opts.to, subject: `${label} — ${opts.ref}`, html });
  return { ok: result.ok };
}
