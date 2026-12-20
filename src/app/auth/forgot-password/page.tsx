"use client";

import { useState, useRef, Suspense, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Mail, Lock, Eye, EyeOff, ArrowRight, ArrowLeft,
  RefreshCw, CheckCircle, AlertCircle, ShieldCheck,
} from "lucide-react";

type Step = "email" | "code" | "password" | "done";

function ForgotContent() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [timer, setTimer] = useState(0);
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (timer <= 0) return;
    const t = setInterval(() => setTimer((v) => v - 1), 1000);
    return () => clearInterval(t);
  }, [timer]);

  const sendCode = async () => {
    if (!email.trim()) { setError("Enter your email address"); return; }
    setError(""); setLoading(true);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), type: "password_reset" }),
      });
      const d = await res.json();
      if (!res.ok || !d.success) throw new Error(d.error || "Failed to send code");
      setSuccess(d.emailSent ? `Code sent to ${email}` : "Code created — contact 0261404904 if you need it.");
      setStep("code");
      setTimer(60);
      setTimeout(() => refs.current[0]?.focus(), 100);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleOtp = (i: number, v: string) => {
    if (!/^\d*$/.test(v)) return;
    const n = [...otp]; n[i] = v.slice(-1); setOtp(n);
    if (v && i < 5) refs.current[i + 1]?.focus();
    if (n.every(Boolean)) setStep("password");
  };

  const resetPassword = async () => {
    if (!pw || pw.length < 12) { setError("Password must be at least 12 characters"); return; }
    if (pw !== pw2) { setError("Passwords do not match"); return; }
    setError(""); setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), code: otp.join(""), newPassword: pw }),
      });
      const d = await res.json();
      if (!d.ok) throw new Error(d.error || "Reset failed");
      setStep("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Reset failed");
    } finally {
      setLoading(false);
    }
  };

  const resendCode = async () => {
    if (timer > 0) return;
    setError(""); setLoading(true);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), type: "password_reset", resend: true }),
      });
      const d = await res.json();
      if (!d.success) throw new Error(d.error || "Failed");
      setOtp(["", "", "", "", "", ""]);
      setTimer(60);
      setSuccess("New code sent");
      setTimeout(() => refs.current[0]?.focus(), 100);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to resend");
    } finally {
      setLoading(false);
    }
  };

  const stepIndex = ["email", "code", "password"].indexOf(step);
  const pwStrength = pw
    ? [pw.length >= 8, /[A-Z]/.test(pw), /[0-9]/.test(pw), /[^A-Za-z0-9]/.test(pw)].filter(Boolean).length
    : 0;
  const pwStrengthColor = ["", "bg-red-400", "bg-amber-400", "bg-yellow-400", "bg-emerald-500"][pwStrength];

  // ── Done state ───────────────────────────────────────────────
  if (step === "done") {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="w-full max-w-sm text-center">
          <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto mb-5">
            <CheckCircle className="w-7 h-7 text-emerald-600" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">Password updated</h2>
          <p className="text-slate-500 text-sm mb-6">Your password has been reset. You can now sign in.</p>
          <button
            onClick={() => router.push("/auth/signin")}
            className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            Sign In <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <Link href="/auth/signin" className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-700 text-sm mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Sign In
        </Link>

        {/* Card */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          {/* Header */}
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center">
              <Mail className="w-4 h-4 text-blue-600" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900 leading-none">Reset password</h1>
              <p className="text-xs text-slate-400 mt-0.5">
                {step === "email" ? "Enter your email" : step === "code" ? "Enter the 6-digit code" : "Set a new password"}
              </p>
            </div>
          </div>

          {/* Step dots */}
          <div className="flex items-center gap-1.5 mb-5">
            {["email", "code", "password"].map((s, i) => (
              <div key={s} className="flex items-center gap-1.5">
                <div className={`w-2 h-2 rounded-full transition-colors ${
                  i < stepIndex ? "bg-emerald-500" : i === stepIndex ? "bg-blue-600" : "bg-slate-200"
                }`} />
                {i < 2 && <div className={`w-8 h-px ${i < stepIndex ? "bg-emerald-300" : "bg-slate-200"}`} />}
              </div>
            ))}
          </div>

          {/* Alerts */}
          {error && (
            <div className="mb-4 flex items-start gap-2.5 px-3.5 py-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              {error}
            </div>
          )}
          {success && !error && (
            <div className="mb-4 flex items-center gap-2.5 px-3.5 py-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
              <CheckCircle className="w-4 h-4 flex-shrink-0" />
              {success}
            </div>
          )}

          {/* ── Step 1: Email ──────────────────────────────────── */}
          {step === "email" && (
            <div className="space-y-3.5">
              <div>
                <label htmlFor="reset-email" className="block text-sm font-medium text-slate-700 mb-1">Email address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    id="reset-email"
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && sendCode()}
                    placeholder="you@example.com"
                    autoFocus
                    className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 outline-none text-sm transition-colors"
                  />
                </div>
                <p className="text-xs text-slate-400 mt-1">We will send a 6-digit code to this address.</p>
              </div>
              <button
                onClick={sendCode}
                disabled={loading || !email}
                className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
              >
                {loading
                  ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Sending</>
                  : <>Send Code <ArrowRight className="w-4 h-4" /></>}
              </button>
            </div>
          )}

          {/* ── Step 2: OTP ────────────────────────────────────── */}
          {step === "code" && (
            <div>
              <p className="text-sm text-slate-600 mb-4">
                Enter the code sent to <strong className="text-slate-900">{email}</strong>
              </p>
              <div
                className="flex justify-center gap-2 mb-4"
                onPaste={e => {
                  const p = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
                  if (p.length === 6) { setOtp(p.split("")); setStep("password"); }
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
                    onChange={e => handleOtp(i, e.target.value)}
                    onKeyDown={e => e.key === "Backspace" && !d && i > 0 && refs.current[i - 1]?.focus()}
                    aria-label={`Digit ${i + 1}`}
                    className="w-11 h-12 text-center text-xl font-bold rounded-lg border-2 border-slate-200 bg-slate-50 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/15 outline-none text-slate-900 transition-colors"
                  />
                ))}
              </div>
              <button
                onClick={() => otp.every(Boolean) && setStep("password")}
                disabled={!otp.every(Boolean)}
                className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm disabled:opacity-40 mb-3 transition-colors flex items-center justify-center gap-2"
              >
                Continue <ArrowRight className="w-4 h-4" />
              </button>
              <div className="flex items-center justify-center gap-3 text-sm">
                <button
                  onClick={resendCode}
                  disabled={timer > 0 || loading}
                  className="text-blue-600 hover:text-blue-700 font-medium disabled:text-slate-400 flex items-center gap-1.5 transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                  {timer > 0 ? `Resend in ${timer}s` : "Resend code"}
                </button>
                <span className="text-slate-300">·</span>
                <button
                  onClick={() => { setStep("email"); setOtp(Array(6).fill("")); setError(""); setSuccess(""); }}
                  className="text-slate-500 hover:text-slate-700 transition-colors"
                >
                  Change email
                </button>
              </div>
            </div>
          )}

          {/* ── Step 3: New password ───────────────────────────── */}
          {step === "password" && (
            <div className="space-y-3.5">
              <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200">
                <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <p className="text-xs text-emerald-700 font-medium">Code verified — set your new password</p>
              </div>

              <div>
                <label htmlFor="new-pw" className="block text-sm font-medium text-slate-700 mb-1">New password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    id="new-pw"
                    type={showPw ? "text" : "password"}
                    value={pw}
                    onChange={e => setPw(e.target.value)}
                    placeholder="Minimum 12 characters"
                    className="w-full pl-9 pr-10 py-2.5 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 outline-none text-sm transition-colors"
                  />
                  <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {pw && (
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <div className="flex gap-0.5 flex-1">
                      {[1, 2, 3, 4].map(i => (
                        <div key={i} className={`h-1 flex-1 rounded-full transition-all ${i <= pwStrength ? pwStrengthColor : "bg-slate-200"}`} />
                      ))}
                    </div>
                    <span className="text-xs text-slate-500 w-10">
                      {["", "Weak", "Fair", "Good", "Strong"][pwStrength]}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="confirm-pw" className="block text-sm font-medium text-slate-700 mb-1">Confirm password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    id="confirm-pw"
                    type={showPw ? "text" : "password"}
                    value={pw2}
                    onChange={e => setPw2(e.target.value)}
                    placeholder="Repeat your password"
                    className={`w-full pl-9 pr-4 py-2.5 rounded-lg border focus:ring-2 outline-none text-sm transition-colors ${
                      pw2 && pw !== pw2
                        ? "border-red-400 focus:border-red-400 focus:ring-red-400/15"
                        : "border-slate-300 focus:border-blue-500 focus:ring-blue-500/15"
                    }`}
                  />
                </div>
                {pw2 && pw !== pw2 && <p className="text-xs text-red-500 mt-1">Passwords do not match</p>}
              </div>

              <button
                onClick={resetPassword}
                disabled={loading || !pw || !pw2 || pw !== pw2}
                className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
              >
                {loading
                  ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Saving</>
                  : <>Set New Password <ArrowRight className="w-4 h-4" /></>}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-6 h-6 border-2 border-slate-200 border-t-blue-600 rounded-full animate-spin" />
      </div>
    }>
      <ForgotContent />
    </Suspense>
  );
}
