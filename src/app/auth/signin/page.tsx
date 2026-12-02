"use client";

import { useState, Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { Mail, Lock, Eye, EyeOff, ArrowRight, CheckCircle, AlertCircle } from "lucide-react";
import { normalizeBranding } from "@/lib/branding";

// ── Loads the brand logo from the branding API (same source as Navigation)
function SiteLogo({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const [b, setB] = useState<{ logo?: string; logoMark?: string; brandName?: string; brandColor?: string } | null>(null);

  useEffect(() => {
    try { const c = localStorage.getItem("ff_branding"); if (c) setB(normalizeBranding(JSON.parse(c))); } catch { /* ignore */ }
    fetch("/api/admin/branding").then(r => r.json()).then(d => { if (d.ok && d.data) { setB(d.data); try { localStorage.setItem("ff_branding", JSON.stringify(d.data)); } catch { /* ignore */ } } }).catch(() => {});
  }, []);

  const h = size === "sm" ? "h-7" : size === "lg" ? "h-12" : "h-9";
  const sq = size === "sm" ? "w-7 h-7 text-sm" : size === "lg" ? "w-12 h-12 text-2xl" : "w-9 h-9 text-base";

  // Full logo wins over the mark, and no filter is applied (inverting a logo
  // that has its own background renders an empty white box).
  if (b?.logo) return <img src={b.logo} alt={b.brandName || "Founders & Footsteps"} className={`${h} max-w-[200px] object-contain`} />;
  if (b?.logoMark) return <img src={b.logoMark} alt={b.brandName || "Founders & Footsteps"} className={`${sq} rounded-lg object-cover`} />;
  return (
    <div className={`${sq} rounded-lg flex items-center justify-center font-bold text-white flex-shrink-0`} style={{ backgroundColor: b?.brandColor || "#2563eb" }}>
      {(b?.brandName || "F").charAt(0).toUpperCase()}
    </div>
  );
}

function SignInContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { login } = useAuth();
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const verified = params.get("verified");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email.trim(), password);
      const next = params.get("next") ?? "/";
      router.push(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  // Google OAuth — redirects to Google, comes back to /api/auth/google/callback
  const signInWithGoogle = () => {
    setGoogleLoading(true);
    const next = params.get("next") ?? "/";
    // Redirect to Google OAuth — requires GOOGLE_CLIENT_ID env var
    // If not configured, show a helpful message
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId) {
      setError("Google sign-in is not configured yet. Please use email/password or contact the administrator.");
      setGoogleLoading(false);
      return;
    }
    const redirectUri = encodeURIComponent(`${window.location.origin}/api/auth/google/callback`);
    const scope = encodeURIComponent("openid email profile");
    const state = encodeURIComponent(next);
    window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=${scope}&state=${state}&prompt=select_account`;
  };

  return (
    <div className="min-h-screen flex">
      {/* ── Left panel — branding ───────────────────────────────── */}
      <div className="hidden lg:flex lg:w-[45%] bg-[#0b1220] items-center justify-center p-14 relative overflow-hidden">
        {/* Subtle gold accent line */}
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-amber-400 to-transparent" />

        <div className="max-w-sm w-full">
          {/* Logo from branding */}
          <div className="mb-10">
            <SiteLogo size="lg" />
          </div>

          <h1 className="text-white font-bold text-3xl leading-tight mb-3">
            Everything you need.<br />
            <span className="text-amber-400">One platform.</span>
          </h1>
          <p className="text-slate-400 text-sm leading-relaxed mb-8">
            Construction, cars, catering, travel, logistics, salon, tech repairs, and marketplace — managed by one account.
          </p>

          <div className="space-y-2.5">
            {[
              "Book services in 60 seconds",
              "Track every order in real-time",
              "Secure payments via Paystack",
              "Notifications to your inbox",
            ].map((f) => (
              <div key={f} className="flex items-center gap-2.5 text-slate-300 text-sm">
                <CheckCircle className="w-4 h-4 text-amber-400 flex-shrink-0" />
                {f}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right panel — form ──────────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center p-6 bg-white">
        <div className="w-full max-w-sm">

          {/* Mobile logo */}
          <div className="flex items-center gap-2.5 mb-8 lg:hidden">
            <SiteLogo size="sm" />
            <span className="font-semibold text-slate-900 text-sm">Founders &amp; Footsteps</span>
          </div>

          <div className="mb-7">
            <h2 className="text-2xl font-bold text-slate-900 mb-1">Welcome back</h2>
            <p className="text-slate-500 text-sm">Sign in to your account</p>
          </div>

          {verified && (
            <div className="mb-5 flex items-center gap-2.5 px-3.5 py-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
              <CheckCircle className="w-4 h-4 flex-shrink-0" />
              Email verified. You can now sign in.
            </div>
          )}

          {error && (
            <div className="mb-5 flex items-center gap-2.5 px-3.5 py-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}

          {/* ── Google sign-in button ──────────────────────────── */}
          <button
            type="button"
            onClick={signInWithGoogle}
            disabled={googleLoading}
            className="w-full flex items-center justify-center gap-3 px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium text-sm transition-colors disabled:opacity-50 mb-5 shadow-sm"
          >
            {googleLoading ? (
              <div className="w-4 h-4 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin" />
            ) : (
              <svg viewBox="0 0 24 24" className="w-4 h-4 flex-shrink-0" xmlns="http://www.w3.org/2000/svg">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
            )}
            Continue with Google
          </button>

          {/* Divider */}
          <div className="flex items-center gap-3 mb-5">
            <div className="flex-1 h-px bg-slate-200" />
            <span className="text-xs text-slate-400 font-medium">or sign in with email</span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          <form onSubmit={submit} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1.5">
                Email or Phone
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  id="email"
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="you@example.com"
                  autoComplete="username"
                  className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 outline-none text-slate-900 text-sm transition-colors placeholder:text-slate-400"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="password" className="text-sm font-medium text-slate-700">Password</label>
                <Link href="/auth/forgot-password" className="text-xs text-blue-600 hover:text-blue-700">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  id="password"
                  type={show ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="w-full pl-9 pr-10 py-2.5 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 outline-none text-slate-900 text-sm transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShow(!show)}
                  aria-label={show ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading
                ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Signing in</>
                : <>Sign In <ArrowRight className="w-4 h-4" /></>}
            </button>
          </form>

          <p className="text-center text-sm text-slate-500 mt-5">
            Don&apos;t have an account?{" "}
            <Link href="/auth/signup" className="text-blue-600 font-semibold hover:text-blue-700">
              Create one free
            </Link>
          </p>

          <p className="text-center text-xs text-slate-400 mt-5">
            By signing in you agree to our{" "}
            <Link href="/terms" className="hover:text-slate-600 underline underline-offset-2">Terms</Link>{" "}
            and{" "}
            <Link href="/privacy" className="hover:text-slate-600 underline underline-offset-2">Privacy Policy</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="w-6 h-6 border-2 border-slate-200 border-t-blue-600 rounded-full animate-spin" />
      </div>
    }>
      <SignInContent />
    </Suspense>
  );
}
