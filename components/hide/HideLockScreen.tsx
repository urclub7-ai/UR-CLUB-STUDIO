"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";

export default function HideLockScreen() {
  const router = useRouter();
  const [passcode, setPasscode] = useState("");
  const [showCode, setShowCode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [welcomeBanner, setWelcomeBanner] = useState<string | null>(null);

  // Pre-fill code if shared via https://www.urclubstudio.com/hide?code=...
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const prefill = params.get("code");
      if (prefill && prefill.trim()) {
        setPasscode(prefill.trim());
        // Clean the code out of the browser URL bar immediately
        window.history.replaceState({}, "", "/hide");
      }
    } catch {
      // ignore
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = passcode.trim();
    if (!cleaned || loading) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/hide/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode: cleaned }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setWelcomeBanner(data.welcomeMessage || "ورود با موفقیت انجام شد.");
        setTimeout(() => {
          router.refresh();
        }, 650);
      } else {
        setError(data.message || "پسورد یا کد ورود نادرست است.");
        setLoading(false);
      }
    } catch {
      setError("خطا در ارتباط با سرور. لطفاً دوباره تلاش کنید.");
      setLoading(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#07090E] p-5 text-zinc-100 font-[var(--font-vazir)]"
    >
      {/* Ambient Background Aura */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-36 right-1/3 h-[380px] w-[380px] rounded-full bg-[#E8C170]/[0.06] blur-[120px]" />
        <div className="absolute bottom-0 left-1/4 h-[340px] w-[340px] rounded-full bg-sky-500/[0.045] blur-[120px]" />
      </div>

      <div className="relative z-10 w-full max-w-md">
        <div className="rounded-3xl border border-white/[0.09] bg-[#0D111A]/90 p-7 shadow-[0_24px_80px_-20px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:p-8">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#E8C170]/35 bg-gradient-to-br from-[#E8C170]/20 to-[#E8C170]/5 text-[#E8C170] shadow-lg shadow-[#E8C170]/10">
              {welcomeBanner ? (
                <CheckCircle2 className="h-6 w-6 text-emerald-400" />
              ) : (
                <Lock className="h-6 w-6" />
              )}
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white">
              گالری اختصاصی Sol Santos
            </h1>
            <p className="mt-1.5 text-xs leading-6 text-zinc-400">
              برای ورود، پسورد یا کد دسترسی که از <span className="font-semibold text-[#E8C170]">Levi</span> دریافت کرده‌اید وارد کنید.
            </p>
          </div>

          {welcomeBanner ? (
            <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4 text-center">
              <div className="flex items-center justify-center gap-2 text-sm font-bold text-emerald-300">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>{welcomeBanner}</span>
              </div>
              <p className="mt-1.5 text-xs text-zinc-400">در حال باز کردن گالری...</p>
            </div>
          ) : (
            <>
              {error && (
                <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="relative">
                  <input
                    type={showCode ? "text" : "password"}
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="پسورد یا کد ورود..."
                    autoFocus
                    autoComplete="current-password"
                    dir="ltr"
                    className="w-full rounded-xl border border-white/10 bg-[#07090E] px-4 py-3.5 pl-11 text-center font-mono text-sm text-zinc-100 placeholder:font-[var(--font-vazir)] placeholder:text-zinc-500 focus:border-[#E8C170]/60 focus:outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCode((v) => !v)}
                    aria-label="نمایش یا مخفی کردن پسورد"
                    className="absolute left-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-zinc-400 transition hover:text-zinc-200"
                  >
                    {showCode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading || !passcode.trim()}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#E8C170] to-[#D4A449] px-4 py-3.5 text-sm font-bold text-[#090B10] shadow-lg shadow-[#E8C170]/15 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>در حال بررسی کد...</span>
                    </>
                  ) : (
                    <>
                      <span>ورود به گالری</span>
                      <ArrowLeft className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>
            </>
          )}
        </div>

        <p className="mt-5 text-center font-sans text-[11px] tracking-wider text-zinc-600" dir="ltr">
          URCLUBSTUDIO.COM/HIDE • PROTECTED BY LEVI
        </p>
      </div>
    </div>
  );
}
