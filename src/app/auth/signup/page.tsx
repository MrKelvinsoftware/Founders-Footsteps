"use client";

import { useState, useRef, useEffect, Suspense } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { User, Mail, Lock, Phone, Eye, EyeOff, ArrowRight, CheckCircle, RefreshCw, AlertCircle, Shield } from "lucide-react";

type Step = "form" | "verify" | "success";

const STEPS = [
  { n: 1, label: "Account" },
  { n: 2, label: "Verify" },
  { n: 3, label: "Done" },
];

function SignUpContent() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("form");
  const [showPw, setShowPw] = useState(false);
  const [showPw2, setShowPw2] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [emailSent, setEmailSent] = useState(true);

  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "", phone: "", password: "", confirm: "", agree: false,
  });

  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [timer, setTimer] = useState(0);
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (timer > 0) {
      const t = setTimeout(() => setTimer((v) => v - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [timer]);

  const pwStrength = (() => {
    const p = form.password;
    if (!p) return 0;
    return [p.length >= 8, /[A-Z]/.test(p), /[0-9]/.test(p), /[^A-Za-z0-9]/.test(p)].filter(Boolean).length;
  })();

  const pwStrengthColor = ["", "bg-red-400", "bg-amber-400", "bg-yellow-400", "bg-emerald-500"][pwStrength];
  const pwStrengthLabel = ["", "Weak", "Fair", "Good", "Strong"][pwStrength];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm) { setError("Passwords do not match"); return; }
    if (form.password.length < 12) { setError("Password must be at least 12 characters"); return; }
    if (!form.agree) { setError("Please accept the terms to continue"); return; }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.email.trim(), password: form.password,
          firstName: form.firstName.trim(), lastName: form.lastName.trim(), phone: form.phone,
        }),
      });
      const d = await res.json();
      if (!d.ok) throw new Error(d.error || "Registration failed");
      setEmailSent(d.emailSent ?? true);
      setStep("verify");
      setTimer(60);
      setTimeout(() => refs.current[0]?.focus(), 200);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const otpChange = (i: number, v: string) => {
    if (!/^\d*$/.test(v)) return;
    const n = [...otp]; n[i] = v.slice(-1); setOtp(n);
    if (v && i < 5) refs.current[i + 1]?.focus();
    if (n.every(Boolean)) verify(n.join(""));
  };

  const verify = async (code: string) => {
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/auth/verify-registration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email.trim(), code }),
      });
      const d = await res.json();
      if (!d.ok) throw new Error(d.error || "Verification failed");
      setStep("success");
      setTimeout(() => router.push("/auth/signin?verified=true"), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid code");
      setOtp(["", "", "", "", "", ""]); refs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    if (timer > 0) return;
    setLoading(true); setError("");
    try {
      await fetch("/api/auth/resend-registration-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email.trim() }),
      });
      setOtp(["", "", "", "", "", ""]); setTimer(60); refs.current[0]?.focus();
    } catch { /* silent */ } finally { setLoading(false); }
  };

  const stepNum = step === "form" ? 1 : step === "verify" ? 2 : 3;

  // ── Success ──────────────────────────────────────────────────
  if (step === "success") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white p-6">
        <div className="text-center max-w-xs">
          <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto mb-5">
            <CheckCircle className="w-8 h-8 text-emerald-600" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">Account created</h2>
          <p className="text-slate-500 text-sm">Welcome, {form.firstName}. Redirecting you to sign in.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex items-center justify-center gap-2.5 mb-7">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
            <span className="text-white font-bold text-sm">F</span>
          </div>
          <span className="font-semibold text-slate-900">Founders &amp; Footsteps</span>
        </div>

        {/* Step indicator */}
        <div className="flex items-center justify-center gap-1.5 mb-6">
          {STEPS.map((s, i) => (
            <div key={s.n} className="flex items-center gap-1.5">
              <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                stepNum === s.n ? "bg-blue-600 text-white"
                : stepNum > s.n ? "bg-emerald-500 text-white"
                : "bg-white border border-slate-200 text-slate-400"
              }`}>
                {stepNum > s.n ? <CheckCircle className="w-3 h-3" /> : <span>{s.n}</span>}
                <span>{s.label}</span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={`w-6 h-px ${stepNum > s.n ? "bg-emerald-300" : "bg-slate-200"}`} />
              )}
            </div>
          ))}
        </div>

        {/* Card */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">

          {/* ── Step 1: Form ─────────────────────────────────────── */}
          {step === "form" && (
            <>
              <h2 className="text-xl font-bold text-slate-900 mb-0.5">Create your account</h2>
              <p className="text-slate-500 text-sm mb-5">It takes less than a minute</p>

              {error && (
                <div className="mb-4 flex items-start gap-2.5 px-3.5 py-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  {error}
                </div>
              )}

              <form onSubmit={submit} className="space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="firstName" className="block text-sm font-medium text-slate-700 mb-1">First name</label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input id="firstName" type="text" required value={form.firstName} onChange={e => setForm({ ...form, firstName: e.target.value })} placeholder="Kwame" className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 outline-none text-sm transition-colors" />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="lastName" className="block text-sm font-medium text-slate-700 mb-1">Last name</label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input id="lastName" type="text" required value={form.lastName} onChange={e => setForm({ ...form, lastName: e.target.value })} placeholder="Mensah" className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 outline-none text-sm transition-colors" />
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1">Email address</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input id="email" type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" autoComplete="email" className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 outline-none text-sm transition-colors" />
                  </div>
                </div>

                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-slate-700 mb-1">Phone <span className="text-slate-400 font-normal">(optional)</span></label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input id="phone" type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="0244 123 456" className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 outline-none text-sm transition-colors" />
                  </div>
                </div>

                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input id="password" type={showPw ? "text" : "password"} required value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} minLength={12} placeholder="Minimum 12 characters" className="w-full pl-9 pr-10 py-2.5 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 outline-none text-sm transition-colors" />
                    <button type="button" onClick={() => setShowPw(!showPw)} aria-label="Toggle password" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                      {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {form.password && (
                    <div className="flex items-center gap-1.5 mt-1.5">
                      <div className="flex gap-0.5 flex-1">
                        {[1, 2, 3, 4].map((i) => (
                          <div key={i} className={`h-1 flex-1 rounded-full transition-all ${i <= pwStrength ? pwStrengthColor : "bg-slate-200"}`} />
                        ))}
                      </div>
                      <span className="text-xs text-slate-500 w-10">{pwStrengthLabel}</span>
                    </div>
                  )}
                </div>

                <div>
                  <label htmlFor="confirm" className="block text-sm font-medium text-slate-700 mb-1">Confirm password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input id="confirm" type={showPw2 ? "text" : "password"} required value={form.confirm} onChange={e => setForm({ ...form, confirm: e.target.value })} placeholder="Repeat your password" className={`w-full pl-9 pr-10 py-2.5 rounded-lg border focus:ring-2 outline-none text-sm transition-colors ${form.confirm && form.confirm !== form.password ? "border-red-400 focus:border-red-400 focus:ring-red-400/15" : "border-slate-300 focus:border-blue-500 focus:ring-blue-500/15"}`} />
                    <button type="button" onClick={() => setShowPw2(!showPw2)} aria-label="Toggle password" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                      {showPw2 ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <label className="flex items-start gap-2.5 cursor-pointer pt-0.5">
                  <input type="checkbox" checked={form.agree} onChange={e => setForm({ ...form, agree: e.target.checked })} className="mt-0.5 w-4 h-4 rounded border-slate-300 accent-blue-600 flex-shrink-0" />
                  <span className="text-xs text-slate-600 leading-relaxed">
                    I agree to the{" "}
                    <Link href="/terms" className="text-blue-600 hover:underline">Terms of Service</Link>{" "}
                    and{" "}
                    <Link href="/privacy" className="text-blue-600 hover:underline">Privacy Policy</Link>
                  </span>
                </label>

                <button type="submit" disabled={loading} className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                  {loading ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Creating account</> : <>Create Account <ArrowRight className="w-4 h-4" /></>}
                </button>
              </form>

              <p className="text-center text-sm text-slate-500 mt-4">
                Already have an account?{" "}
                <Link href="/auth/signin" className="text-blue-600 font-semibold hover:text-blue-700">Sign in</Link>
              </p>
            </>
          )}

          {/* ── Step 2: Verify ────────────────────────────────────── */}
          {step === "verify" && (
            <>
              <div className="text-center mb-6">
                <div className="w-12 h-12 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center mx-auto mb-4">
                  <Mail className="w-6 h-6 text-blue-600" />
                </div>
                <h2 className="text-xl font-bold text-slate-900 mb-1">Check your email</h2>
                <p className="text-slate-500 text-sm">
                  {emailSent
                    ? <>We sent a 6-digit code to <strong className="text-slate-700">{form.email}</strong></>
                    : <>Email not delivered. Call <strong>0261404904</strong> for your code.</>}
                </p>
              </div>

              {error && (
                <div className="mb-4 flex items-center gap-2.5 px-3.5 py-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {error}
                </div>
              )}

              <div
                className="flex justify-center gap-2 mb-5"
                onPaste={e => {
                  const p = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
                  if (p.length === 6) { setOtp(p.split("")); verify(p); }
                }}
              >
                {otp.map((d, i) => (
                  <input
                    key={i}
                    ref={el => { refs.current[i] = el; }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={d}
                    onChange={e => otpChange(i, e.target.value)}
                    onKeyDown={e => e.key === "Backspace" && !d && i > 0 && refs.current[i - 1]?.focus()}
                    disabled={loading}
                    aria-label={`Digit ${i + 1}`}
                    className={`w-11 h-12 text-center text-xl font-bold rounded-lg border-2 focus:ring-2 focus:ring-blue-500/15 outline-none transition-colors ${
                      error ? "border-red-300 bg-red-50" : "border-slate-200 bg-slate-50 focus:border-blue-500 focus:bg-white"
                    } text-slate-900 disabled:opacity-50`}
                  />
                ))}
              </div>

              <button
                onClick={() => verify(otp.join(""))}
                disabled={loading || otp.join("").length !== 6}
                className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50 mb-4 transition-colors"
              >
                {loading ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Verifying</> : <>Verify Email <ArrowRight className="w-4 h-4" /></>}
              </button>

              <div className="flex items-center justify-center gap-4 text-sm">
                <button onClick={resend} disabled={timer > 0 || loading} className="text-blue-600 hover:text-blue-700 font-medium disabled:text-slate-400 flex items-center gap-1.5 transition-colors">
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                  {timer > 0 ? `Resend in ${timer}s` : "Resend code"}
                </button>
                <span className="text-slate-300">·</span>
                <button onClick={() => setStep("form")} className="text-slate-500 hover:text-slate-700 transition-colors">Change email</button>
              </div>
            </>
          )}
        </div>

        <p className="flex items-center justify-center gap-1.5 text-xs text-slate-400 mt-5">
          <Shield className="w-3.5 h-3.5" /> Secure &amp; encrypted connection
        </p>
      </div>
    </div>
  );
}

export default function SignUpPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-6 h-6 border-2 border-slate-200 border-t-blue-600 rounded-full animate-spin" />
      </div>
    }>
      <SignUpContent />
    </Suspense>
  );
}
