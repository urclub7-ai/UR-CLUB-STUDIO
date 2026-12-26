"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Eye, EyeOff, ArrowLeft, Loader2, AlertCircle } from "lucide-react";

export default function GameHubLockScreen() {
  const router = useRouter();
  const [passcode, setPasscode] = useState("");
  const [showCode, setShowCode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = passcode.trim();
    if (!cleaned || loading) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/game-hub/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode: cleaned }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        router.refresh();
      } else {
        setError(data.message || "کد ورود اشتباه است.");
        setLoading(false);
      }
    } catch {
      setError("خطا در ارتباط با سرور. دوباره تلاش کنید.");
      setLoading(false);
    }
  };

  return (
    <div
      dir="rtl"
      data-gh-theme="dark"
      className="gh-scope min-h-screen w-full bg-zinc-950 text-zinc-100 flex items-center justify-center p-5"
    >
      <div className="w-full max-w-sm">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/90 p-7 shadow-2xl">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-12 h-12 rounded-xl bg-amber-400/10 border border-amber-400/30 flex items-center justify-center mb-4">
              <Lock className="w-5 h-5 text-amber-400" />
            </div>
            <h1 className="text-lg font-bold tracking-tight">
              ورود به فضای پروژه
            </h1>
            <span className="gh-muted text-xs mt-1.5 block">
              برای مشاهده محتوا و پرامپت‌ها، کد دسترسی را وارد کنید
            </span>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 flex items-center gap-2 text-xs gh-danger-text">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <input
                type={showCode ? "text" : "password"}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="کد دسترسی..."
                autoFocus
                autoComplete="current-password"
                dir="ltr"
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 pl-11 text-center font-mono text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowCode((v) => !v)}
                aria-label="نمایش یا مخفی کردن کد"
                className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200 transition-colors p-1"
              >
                {showCode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <button
              type="submit"
              disabled={loading || !passcode.trim()}
              className="gh-accent-btn w-full rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 py-3 px-4 text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>در حال بررسی...</span>
                </>
              ) : (
                <>
                  <span>ورود</span>
                  <ArrowLeft className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        <span className="gh-subtle block text-center text-[11px] font-mono mt-5">
          PRIVATE WORKSPACE · UR CLUB
        </span>
      </div>
    </div>
  );
}
