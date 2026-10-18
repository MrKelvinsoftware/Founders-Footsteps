"use client";

import { useState, useRef, useEffect, Suspense } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { User, Mail, Lock, Phone, Eye, EyeOff, ArrowRight, CheckCircle, RefreshCw, Sparkles, Shield } from "lucide-react";

type Step = "form" | "verify" | "success";

const STEPS_INFO = [
  { n: 1, label: "Create account" },
  { n: 2, label: "Verify email" },
  { n: 3, label: "Start exploring" },
];

function SignUpContent() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("form");
  const [show, setShow] = useState(false);
  const [show2, setShow2] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mounted, setMounted] = useState(false);
  const [emailSent, setEmailSent] = useState(true);

  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "", phone: "", password: "", confirm: "", agree: false,
  });

  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [timer, setTimer] = useState(0);
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (timer > 0) {
      const t = setTimeout(() => setTimer(t2 => t2 - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [timer]);

  const pwStrength = (() => {
    const p = form.password;
    if (!p) return 0;
    let s = 0;
    if (p.length >= 8) s++;
    if (/[A-Z]/.test(p)) s++;
    if (/[0-9]/.test(p)) s++;
    if (/[^A-Za-z0-9]/.test(p)) s++;
    return s;
  })();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm) { setError("Passwords don't match"); return; }
    if (form.password.length < 8) { setError("Password must be at least 8 characters"); return; }
    if (!form.agree) { setError("Please agree to the terms"); return; }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email.trim(), password: form.password, firstName: form.firstName.trim(), lastName: form.lastName.trim(), phone: form.phone }),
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
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email.trim(), code }),
      });
      const d = await res.json();
      if (!d.ok) throw new Error(d.error || "Verification failed");
      setStep("success");
      setTimeout(() => router.push("/auth/signin?verified=true"), 2500);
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
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email.trim() }),
      });
      setOtp(["", "", "", "", "", ""]); setTimer(60); refs.current[0]?.focus();
    } catch { /* silent */ } finally { setLoading(false); }
  };

  const stepNum = step === "form" ? 1 : step === "verify" ? 2 : 3;

  if (step === "success") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 to-blue-50 p-6">
        <div className="text-center max-w-sm">
          <div className="w-24 h-24 rounded-full bg-emerald-100 border-4 border-emerald-200 flex items-center justify-center mx-auto mb-6 animate-bounce">
            <CheckCircle className="w-12 h-12 text-emerald-600" />
          </div>
          <h2 className="text-3xl font-bold text-slate-900 mb-3">You&apos;re in! 🎉</h2>
          <p className="text-slate-600 mb-2">Account created for <strong>{form.firstName}</strong>.</p>
          <p className="text-slate-500 text-sm">Redirecting you to sign in…</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-slate-50 flex items-center justify-center p-4 transition-all duration-700 ${mounted ? "opacity-100" : "opacity-0"}`}>
      <div className="w-full max-w-lg">
        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-500/30">
            <span className="text-white font-black text-xl">F</span>
          </div>
          <div>
            <p className="font-bold text-slate-900 text-base leading-none">Founders &amp; Footsteps</p>
            <p className="text-xs text-slate-400">Apex Lifestyle Syndicate</p>
          </div>
        </div>

        {/* Step indicator */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {STEPS_INFO.map((s, i) => (
            <div key={s.n} className="flex items-center gap-2">
              <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                stepNum === s.n ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                : stepNum > s.n ? "bg-emerald-500 text-white"
                : "bg-white border border-slate-200 text-slate-400"
              }`}>
                {stepNum > s.n ? <CheckCircle className="w-3 h-3" /> : <span>{s.n}</span>}
                <span className="hidden sm:inline">{s.label}</span>
              </div>
              {i < STEPS_INFO.length - 1 && <div className={`w-8 h-px ${stepNum > s.n ? "bg-emerald-400" : "bg-slate-200"}`} />}
            </div>
          ))}
        </div>

        {/* Card */}
        <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/80 p-8 border border-slate-100">
          {step === "form" && (
            <>
              <h2 className="text-2xl font-bold text-slate-900 mb-1">Create your account</h2>
              <p className="text-slate-500 text-sm mb-6">Join thousands of Ghanaians using Founders &amp; Footsteps</p>

              {error && <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}

              <form onSubmit={submit} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">First Name</label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                      <input type="text" required value={form.firstName} onChange={e => setForm({...form, firstName: e.target.value})} placeholder="Kwame" className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none text-sm transition-all" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">Last Name</label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                      <input type="text" required value={form.lastName} onChange={e => setForm({...form, lastName: e.target.value})} placeholder="Mensah" className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none text-sm transition-all" />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <input type="email" required value={form.email} onChange={e => setForm({...form, email: e.target.value})} placeholder="you@example.com" autoComplete="email" className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none text-sm transition-all" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">Phone (optional)</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <input type="tel" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} placeholder="0244 123 456" className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none text-sm transition-all" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <input type={show ? "text" : "password"} required value={form.password} onChange={e => setForm({...form, password: e.target.value})} minLength={8} placeholder="Min. 8 characters" className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none text-sm transition-all" />
                    <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                      {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {form.password && (
                    <div className="mt-2 flex gap-1">
                      {[1,2,3,4].map(i => (
                        <div key={i} className={`h-1 flex-1 rounded-full transition-all ${i <= pwStrength ? pwStrength <= 1 ? "bg-red-400" : pwStrength <= 2 ? "bg-amber-400" : pwStrength <= 3 ? "bg-blue-400" : "bg-emerald-500" : "bg-slate-200"}`} />
                      ))}
                      <span className="ml-2 text-xs text-slate-500">{["", "Weak", "Fair", "Good", "Strong"][pwStrength]}</span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">Confirm Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <input type={show2 ? "text" : "password"} required value={form.confirm} onChange={e => setForm({...form, confirm: e.target.value})} placeholder="Repeat password" className={`w-full pl-9 pr-10 py-2.5 rounded-xl border focus:ring-2 outline-none text-sm transition-all ${form.confirm && form.confirm !== form.password ? "border-red-400 focus:border-red-400 focus:ring-red-400/20" : "border-slate-200 focus:border-blue-500 focus:ring-blue-500/20"}`} />
                    <button type="button" onClick={() => setShow2(!show2)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                      {show2 ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <label className="flex items-start gap-3 cursor-pointer pt-1">
                  <input type="checkbox" checked={form.agree} onChange={e => setForm({...form, agree: e.target.checked})} className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-600 accent-blue-600 flex-shrink-0" />
                  <span className="text-xs text-slate-600 leading-relaxed">
                    I agree to the{" "}
                    <Link href="/terms" className="text-blue-600 hover:underline">Terms of Service</Link>{" "}
                    and{" "}
                    <Link href="/privacy" className="text-blue-600 hover:underline">Privacy Policy</Link>
                  </span>
                </label>

                <button type="submit" disabled={loading} className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-blue-600/25 disabled:opacity-60 mt-2">
                  {loading ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Creating account…</> : <>Create Account <ArrowRight className="w-4 h-4" /></>}
                </button>
              </form>

              <p className="text-center text-sm text-slate-600 mt-5">
                Already have an account?{" "}
                <Link href="/auth/signin" className="text-blue-600 font-semibold hover:text-blue-700">Sign in</Link>
              </p>
            </>
          )}

          {step === "verify" && (
            <>
              <div className="text-center mb-6">
                <div className="w-16 h-16 rounded-2xl bg-blue-50 border-2 border-blue-100 flex items-center justify-center mx-auto mb-4">
                  <Mail className="w-8 h-8 text-blue-600" />
                </div>
                <h2 className="text-2xl font-bold text-slate-900 mb-2">Check your email</h2>
                <p className="text-slate-500 text-sm">
                  {emailSent
                    ? <>We sent a 6-digit code to <strong className="text-slate-700">{form.email}</strong></>
                    : <>Email delivery failed. Call <strong>0261404904</strong> for your code.</>}
                </p>
              </div>

              {error && <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm text-center">{error}</div>}

              <div className="flex justify-center gap-3 mb-6" onPaste={e => {
                const p = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
                if (p.length === 6) { setOtp(p.split("")); verify(p); }
              }}>
                {otp.map((d, i) => (
                  <input key={i}
                    ref={el => { refs.current[i] = el; }}
                    type="text" inputMode="numeric" maxLength={1} value={d}
                    onChange={e => otpChange(i, e.target.value)}
                    onKeyDown={e => e.key === "Backspace" && !d && i > 0 && refs.current[i-1]?.focus()}
                    className="w-12 h-14 text-center text-2xl font-bold rounded-xl border-2 border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all bg-slate-50 focus:bg-white text-slate-900"
                  />
                ))}
              </div>

              <button
                onClick={() => verify(otp.join(""))}
                disabled={loading || otp.join("").length !== 6}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50 mb-4"
              >
                {loading ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Verifying…</> : <>Verify Email <ArrowRight className="w-4 h-4" /></>}
              </button>

              <div className="flex items-center justify-center gap-4 text-sm">
                <button onClick={resend} disabled={timer > 0 || loading} className="text-blue-600 hover:text-blue-700 font-medium disabled:text-slate-400 flex items-center gap-1.5">
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                  {timer > 0 ? `Resend in ${timer}s` : "Resend code"}
                </button>
                <span className="text-slate-300">·</span>
                <button onClick={() => setStep("form")} className="text-slate-500 hover:text-slate-700">Change email</button>
              </div>
            </>
          )}
        </div>

        {/* Trust signals */}
        <div className="flex items-center justify-center gap-6 mt-6 text-xs text-slate-400">
          <div className="flex items-center gap-1.5"><Shield className="w-3.5 h-3.5" /> Secure & encrypted</div>
          <div className="flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5" /> Free forever</div>
        </div>
      </div>
    </div>
  );
}

export default function SignUpPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-slate-50"><div className="w-8 h-8 border-2 border-blue-500/30 border-t-blue-600 rounded-full animate-spin" /></div>}>
      <SignUpContent />
    </Suspense>
  );
}
