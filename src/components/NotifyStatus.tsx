"use client";

/** Notifications are sent by the server after the enquiry has been saved.
 * This component intentionally does not trigger a second public email request. */
export default function NotifyStatus({ email: _email, phone: _phone }: {
  email?: string;
  phone?: string;
} = {}) {
  return <p className="text-xs text-slate-500">Your request has been saved. If email delivery is configured, a confirmation will be sent to the address you provided.</p>;
}
