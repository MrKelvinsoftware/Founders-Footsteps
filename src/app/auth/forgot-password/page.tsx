"use client";

import { useState, useRef, Suspense, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Mail, Lock, Eye, EyeOff, ArrowRight, ArrowLeft,
  RefreshCw, CheckCircle, KeyRound, ShieldCheck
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
  const [mounted, setMounted] = useState(false);
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (timer <= 0) return;
    const t = setInterval(() => setTimer(v => v - 1), 1000);
    return () => clearInterval(t);
  }, [timer]);

  // Step 1 — send reset code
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
      setSuccess(d.emailSent
        ? `Code sent to ${email}. Check your inbox (and spam folder).`
        : "Code created. If you don't receive an email, contact 0261404904."
      );
      setStep("code");
      setTimer(60);
      setTimeout(() => refs.current[0]?.focus(), 100);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  // OTP input handling
  const handleOtp = (i: number, v: string) => {
    if (!/^\d*$/.test(v)) return;
    const n = [...otp]; n[i] = v.slice(-1); setOtp(n);
    if (v && i < 5) refs.current[i + 1]?.focus();
    if (n.every(Boolean) && n.join("").length === 6) setStep("password");
  };

  // Step 3 — set new password
  const resetPassword = async () => {
    if (!pw || pw.length < 8) { setError("Password must be at least 8 characters"); return; }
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
      setSuccess("New code sent!");
      setTimeout(() => refs.current[0]?.focus(), 100);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to resend");
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    { n: 1, label: "Email", active: step === "email" },
    { n: 2, label: "Verify", active: step === "code" },
    { n: 3, label: "Password", active: step === "password" },
  ];

  // Success state
  if (step === "done") {
    return (
      <div className={`min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center p-6 transition-all duration-700 ${mounted ? "opacity-100" : "opacity-0"}`}>
        <div className="w-full max-w-md text-center">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-emerald-400/40">
            <CheckCircle className="w-12 h-12 text-white" />
          </div>
          <h2 className="text-3xl font-bold text-slate-900 mb-3">Password Reset!</h2>
          <p className="text-slate-500 mb-8">Your password has been updated successfully. You can now sign in with your new password.</p>
          <button onClick={() => router.push("/auth/signin")} className="w-full py-4 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-700 text-white font-semibold text-base hover:from-blue-700 hover:to-blue-800 transition-all shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2">
            Sign In Now <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center p-6 transition-all duration-700 ${mounted ? "opacity-100" : "opacity-0"}`}>
      <div className="w-full max-w-md">
        {/* Back link */}
        <Link href="/auth/signin" className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-700 text-sm mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Sign In
        </Link>

        {/* Card */}
        <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/80 p-8 border border-slate-100">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-7">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-500/30">
              <KeyRound className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Forgot Password</h1>
              <p className="text-xs text-slate-400">Reset your account access</p>
            </div>
          </div>

          {/* Step indicators */}
          <div className="flex items-center gap-2 mb-7">
            {steps.map((s, i) => (
              <div key={s.n} className="flex items-center gap-2">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                  step === ["email", "code", "password"][i] ? "bg-blue-600 text-white scale-110"
                  : ["email", "code", "password"].indexOf(step) > i ? "bg-emerald-500 text-white"
                  : "bg-slate-100 text-slate-400"
                }`}>
                  {["email", "code", "password"].indexOf(step) > i ? <CheckCircle className="w-4 h-4" /> : s.n}
                </div>
                <span className={`text-xs font-medium ${s.active ? "text-blue-600" : "text-slate-400"}`}>{s.label}</span>
                {i < 2 && <div className={`w-8 h-px ${["email", "code", "password"].indexOf(step) > i ? "bg-emerald-400" : "bg-slate-200"}`} />}
              </div>
            ))}
          </div>

          {/* Error / Success banners */}
          {error && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}
          {success && !error && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-start gap-2">
              <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              {success}
            </div>
          )}

          {/* Step 1 — Email */}
          {step === "email" && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-slate-400" />
                  <input
                    type="email" value={email} onChange={e => setEmail(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && sendCode()}
                    placeholder="you@example.com" autoFocus
                    className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none text-sm transition-all"
                  />
                </div>
                <p className="text-xs text-slate-400 mt-1.5">We&apos;ll send a 6-digit reset code to this email.</p>
              </div>
              <button onClick={sendCode} disabled={loading || !email}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50 transition-all shadow-lg shadow-blue-600/20">
                {loading ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Sending…</> : <>Send Reset Code <ArrowRight className="w-4 h-4" /></>}
              </button>
            </div>
          )}

          {/* Step 2 — OTP */}
          {step === "code" && (
            <div>
              <p className="text-sm text-slate-600 mb-5">
                Enter the 6-digit code sent to <strong className="text-slate-900">{email}</strong>
              </p>
              <div className="flex justify-center gap-3 mb-5" onPaste={e => {
                const p = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
                if (p.length === 6) { setOtp(p.split("")); setStep("password"); }
              }}>
                {otp.map((d, i) => (
                  <input key={i} ref={el => { refs.current[i] = el; }} type="text" inputMode="numeric" maxLength={1} value={d}
                    onChange={e => handleOtp(i, e.target.value)}
                    onKeyDown={e => e.key === "Backspace" && !d && i > 0 && refs.current[i - 1]?.focus()}
                    className="w-12 h-14 text-center text-2xl font-bold rounded-xl border-2 border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none bg-slate-50 focus:bg-white text-slate-900 transition-all"
                  />
                ))}
              </div>
              <button onClick={() => otp.every(Boolean) && setStep("password")} disabled={!otp.every(Boolean)}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 text-white font-semibold text-sm disabled:opacity-40 mb-4 transition-all shadow-lg shadow-blue-600/20">
                Continue <ArrowRight className="w-4 h-4 inline ml-1" />
              </button>
              <div className="flex items-center justify-center gap-4 text-sm">
                <button onClick={resendCode} disabled={timer > 0 || loading}
                  className="text-blue-600 hover:text-blue-700 font-medium disabled:text-slate-400 flex items-center gap-1.5 transition-colors">
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                  {timer > 0 ? `Resend in ${timer}s` : "Resend code"}
                </button>
                <span className="text-slate-300">·</span>
                <button onClick={() => { setStep("email"); setOtp(["","","","","",""]); setError(""); setSuccess(""); }}
                  className="text-slate-500 hover:text-slate-700 transition-colors">Change email</button>
              </div>
            </div>
          )}

          {/* Step 3 — New password */}
          {step === "password" && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-2 px-3 py-2.5 bg-emerald-50 border border-emerald-200 rounded-xl">
                <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <p className="text-xs text-emerald-700 font-medium">Code verified ✓ Now set your new password</p>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">New Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-slate-400" />
                  <input type={showPw ? "text" : "password"} value={pw} onChange={e => setPw(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full pl-11 pr-11 py-3 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none text-sm transition-all"
                  />
                  <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    {showPw ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
                  </button>
                </div>
                {pw && (
                  <div className="mt-2 flex items-center gap-1.5">
                    {[1,2,3,4].map(i => {
                      const strength = [pw.length >= 8, /[A-Z]/.test(pw), /[0-9]/.test(pw), /[^A-Za-z0-9]/.test(pw)].filter(Boolean).length;
                      return <div key={i} className={`h-1 flex-1 rounded-full transition-all ${i <= strength ? strength <= 1 ? "bg-red-400" : strength <= 2 ? "bg-amber-400" : strength <= 3 ? "bg-blue-400" : "bg-emerald-500" : "bg-slate-200"}`} />;
                    })}
                    <span className="text-xs text-slate-400 ml-1">
                      {(() => { const s = [pw.length >= 8, /[A-Z]/.test(pw), /[0-9]/.test(pw), /[^A-Za-z0-9]/.test(pw)].filter(Boolean).length; return ["","Weak","Fair","Good","Strong"][s]; })()}
                    </span>
                  </div>
                )}
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Confirm Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-slate-400" />
                  <input type={showPw ? "text" : "password"} value={pw2} onChange={e => setPw2(e.target.value)}
                    placeholder="Repeat your password"
                    className={`w-full pl-11 pr-4 py-3 rounded-xl border focus:ring-2 outline-none text-sm transition-all ${pw2 && pw !== pw2 ? "border-red-300 focus:border-red-400 focus:ring-red-400/20" : "border-slate-200 focus:border-blue-500 focus:ring-blue-500/20"}`}
                  />
                </div>
                {pw2 && pw !== pw2 && <p className="text-xs text-red-500 mt-1.5">Passwords don&apos;t match</p>}
              </div>
              <button onClick={resetPassword} disabled={loading || !pw || !pw2 || pw !== pw2}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50 transition-all shadow-lg shadow-blue-600/20">
                {loading ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Resetting…</> : <>Set New Password <ArrowRight className="w-4 h-4" /></>}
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
    <Suspense fallback={<div className="min-h-screen bg-slate-50 flex items-center justify-center"><div className="w-8 h-8 border-2 border-blue-500/30 border-t-blue-600 rounded-full animate-spin" /></div>}>
      <ForgotContent />
    </Suspense>
  );
}
