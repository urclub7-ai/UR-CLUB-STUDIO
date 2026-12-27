"use client";

import { useEffect, useState } from "react";
import {
  X,
  KeyRound,
  Eye,
  EyeOff,
  Pencil,
  Copy,
  Check,
  Trash2,
  Plus,
  RefreshCw,
  Loader2,
  ShieldCheck,
  Power,
  Link2,
  Sparkles,
  Cloud,
  HardDrive,
} from "lucide-react";
import type {
  HideAccessKeyPublic,
  HideGuestRole,
  HideStorageMode,
} from "@/lib/hide-access";

interface HideAccessManagerModalProps {
  open: boolean;
  onClose: () => void;
}

const SITE_HIDE_URL = "https://www.urclubstudio.com/hide";

function makeRandomCode(role: HideGuestRole): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let part = "";
  for (let i = 0; i < 6; i++) {
    part += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${role === "editor" ? "ED" : "VW"}-${part}`;
}

export default function HideAccessManagerModal({
  open,
  onClose,
}: HideAccessManagerModalProps) {
  const [keys, setKeys] = useState<HideAccessKeyPublic[]>([]);
  const [storageMode, setStorageMode] = useState<HideStorageMode>("cloud");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // New passcode form
  const [label, setLabel] = useState("");
  const [code, setCode] = useState("");
  const [role, setRole] = useState<HideGuestRole>("viewer");
  const [lastCreated, setLastCreated] = useState<HideAccessKeyPublic | null>(null);

  // UI helpers
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyKeyId, setBusyKeyId] = useState<string | null>(null);

  const fetchKeys = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/hide/keys", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.keys)) {
        setKeys(data.keys);
        if (data.storageMode) setStorageMode(data.storageMode);
      } else {
        setError(data.error || "خطا در دریافت لیست پسوردها.");
      }
    } catch {
      setError("خطا در ارتباط با سرور.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      void fetchKeys();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const copyValue = async (text: string, tag: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopiedId(tag);
    setTimeout(() => setCopiedId((cur) => (cur === tag ? null : cur)), 2000);
  };

  const buildShareMessage = (item: HideAccessKeyPublic) => {
    const roleBanner =
      item.role === "editor"
        ? "Levi شما ره ادیتور ست کرده هست"
        : "Levi شما ره ویور ست کرده هست";
    return [
      `سلام${item.label ? ` ${item.label}` : ""}!`,
      roleBanner,
      `آدرس سایت: ${SITE_HIDE_URL}`,
      `کد ورود: ${item.code}`,
    ].join("\n");
  };

  const buildDirectLink = (item: HideAccessKeyPublic) =>
    `${SITE_HIDE_URL}?code=${encodeURIComponent(item.code)}`;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);

    try {
      const res = await fetch("/api/hide/keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: label.trim(),
          code: code.trim(),
          role,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.key) {
        setLastCreated(data.key as HideAccessKeyPublic);
        if (Array.isArray(data.keys)) setKeys(data.keys);
        if (data.storageMode) setStorageMode(data.storageMode);
        setLabel("");
        setCode("");
      } else {
        setError(data.error || "خطا در ساخت پسورد.");
      }
    } catch {
      setError("خطا در ارتباط با سرور.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleRole = async (item: HideAccessKeyPublic) => {
    const nextRole: HideGuestRole = item.role === "viewer" ? "editor" : "viewer";
    setBusyKeyId(item.id);
    setError(null);
    try {
      const res = await fetch("/api/hide/keys", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, role: nextRole }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.keys)) {
        setKeys(data.keys);
        if (lastCreated?.id === item.id && data.key) {
          setLastCreated(data.key);
        }
      } else {
        setError(data.error || "خطا در تغییر نقش.");
      }
    } catch {
      setError("خطا در ارتباط با سرور.");
    } finally {
      setBusyKeyId(null);
    }
  };

  const handleToggleActive = async (item: HideAccessKeyPublic) => {
    setBusyKeyId(item.id);
    setError(null);
    try {
      const res = await fetch("/api/hide/keys", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, active: !item.active }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.keys)) {
        setKeys(data.keys);
      } else {
        setError(data.error || "خطا در تغییر وضعیت.");
      }
    } catch {
      setError("خطا در ارتباط با سرور.");
    } finally {
      setBusyKeyId(null);
    }
  };

  const handleDelete = async (item: HideAccessKeyPublic) => {
    setBusyKeyId(item.id);
    setError(null);
    try {
      const res = await fetch(`/api/hide/keys?id=${encodeURIComponent(item.id)}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.keys)) {
        setKeys(data.keys);
        if (lastCreated?.id === item.id) setLastCreated(null);
      } else {
        setError(data.error || "خطا در حذف پسورد.");
      }
    } catch {
      setError("خطا در ارتباط با سرور.");
    } finally {
      setBusyKeyId(null);
    }
  };

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="مدیریت پسورد و سطح دسترسی"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-md sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#0B0F18] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8C170]/35 bg-[#E8C170]/15 text-[#E8C170]">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white sm:text-base">
                مدیریت پسورد و سطح دسترسی (پنل Levi)
              </h2>
              <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-zinc-400">
                {storageMode === "cloud" ? (
                  <>
                    <Cloud className="h-3.5 w-3.5 text-emerald-400" />
                    <span>ذخیره ابری فعال (قابل استفاده روی همه گوشی‌ها و مرورگرها)</span>
                  </>
                ) : (
                  <>
                    <HardDrive className="h-3.5 w-3.5 text-amber-400" />
                    <span>حالت کد امضاشده امن فعال</span>
                  </>
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          {/* Create Passcode Form */}
          <form
            onSubmit={handleCreate}
            className="space-y-4 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 sm:p-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-xs font-bold text-[#F6DCA0] sm:text-sm">
                <Plus className="h-4 w-4" />
                <span>ساخت پسورد جدید برای ارسال به شخص دیگر</span>
              </h3>
            </div>

            {/* Role Toggle Cards */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setRole("viewer")}
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-right transition ${
                  role === "viewer"
                    ? "border-sky-400/60 bg-sky-500/15 text-white"
                    : "border-white/[0.08] bg-[#07090E]/70 text-zinc-400 hover:border-white/20"
                }`}
              >
                <div
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    role === "viewer"
                      ? "bg-sky-400/20 text-sky-300"
                      : "bg-white/[0.05] text-zinc-500"
                  }`}
                >
                  <Eye className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-bold">ویور (Viewer — فقط مشاهده)</div>
                  <div className="mt-1 text-[11px] leading-5 text-zinc-400">
                    پیام به کاربر: «Levi شما ره ویور ست کرده هست»
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setRole("editor")}
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-right transition ${
                  role === "editor"
                    ? "border-emerald-400/60 bg-emerald-500/15 text-white"
                    : "border-white/[0.08] bg-[#07090E]/70 text-zinc-400 hover:border-white/20"
                }`}
              >
                <div
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    role === "editor"
                      ? "bg-emerald-400/20 text-emerald-300"
                      : "bg-white/[0.05] text-zinc-500"
                  }`}
                >
                  <Pencil className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-bold">ادیتور (Editor — ویرایش و آپلود)</div>
                  <div className="mt-1 text-[11px] leading-5 text-zinc-400">
                    پیام به کاربر: «Levi شما ره ادیتور ست کرده هست»
                  </div>
                </div>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[11px] text-zinc-400">
                  نام شخص یا برچسب (اختیاری)
                </label>
                <input
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="مثلاً: احمد، دوست من، تیم..."
                  className="w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-[#E8C170]/50 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] text-zinc-400">
                  پسورد دلخواه (خالی بگذاری خودش کد می‌سازد)
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="مثلاً: sol2026"
                    dir="ltr"
                    className="w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 font-mono text-xs text-zinc-100 placeholder:font-[var(--font-vazir)] placeholder:text-zinc-600 focus:border-[#E8C170]/50 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setCode(makeRandomCode(role))}
                    title="ساخت کد تصادفی"
                    className="inline-flex shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] px-3 text-zinc-300 transition hover:border-[#E8C170]/40 hover:text-[#E8C170]"
                  >
                    <Sparkles className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#E8C170] to-[#D4A449] px-4 py-3 text-xs font-bold text-[#090B10] transition hover:brightness-110 disabled:opacity-50 sm:text-sm"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>در حال ذخیره پسورد...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  <span>
                    ساخت پسورد {role === "editor" ? "ادیتور (Editor)" : "ویور (Viewer)"}
                  </span>
                </>
              )}
            </button>
          </form>

          {/* Instant Share Card right after creating */}
          {lastCreated && (
            <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/[0.08] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-emerald-300 sm:text-sm">
                  پسورد با موفقیت ساخته شد! آماده ارسال:
                </div>
                <span className="rounded-lg border border-white/10 bg-black/30 px-2.5 py-0.5 text-[11px] text-zinc-200">
                  {lastCreated.role === "editor"
                    ? "Levi شما ره ادیتور ست کرده هست"
                    : "Levi شما ره ویور ست کرده هست"}
                </span>
              </div>

              <div className="mt-3 space-y-2 rounded-xl border border-white/10 bg-[#07090E]/90 p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-zinc-400">آدرس سایت:</span>
                  <span dir="ltr" className="font-mono text-zinc-200">
                    {SITE_HIDE_URL}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-zinc-400">کد ورود:</span>
                  <span dir="ltr" className="font-mono text-sm font-bold text-[#F6DCA0]">
                    {lastCreated.code}
                  </span>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => copyValue(buildShareMessage(lastCreated), "share-new")}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-400 px-3.5 py-2.5 text-xs font-bold text-[#06120B] transition hover:bg-emerald-300"
                >
                  {copiedId === "share-new" ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>کپی شد!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>کپی پیام کامل (آدرس + کد)</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => copyValue(buildDirectLink(lastCreated), "link-new")}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2.5 text-xs font-medium text-zinc-200 transition hover:bg-white/10"
                >
                  {copiedId === "link-new" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-300" />
                      <span>کپی شد</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="h-3.5 w-3.5" />
                      <span>لینک مستقیم</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => copyValue(lastCreated.code, "code-new")}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2.5 text-xs font-medium text-zinc-200 transition hover:bg-white/10"
                >
                  {copiedId === "code-new" ? (
                    <Check className="h-3.5 w-3.5 text-emerald-300" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>فقط کد</span>
                </button>
              </div>
            </div>
          )}

          {/* Existing Passcodes List */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-bold text-zinc-300 sm:text-sm">
                پسوردهای ساخته‌شده ({keys.length})
              </h3>
              <button
                type="button"
                onClick={() => void fetchKeys()}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-zinc-400 transition hover:text-white"
              >
                <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
                <span>بروزرسانی</span>
              </button>
            </div>

            {loading && keys.length === 0 ? (
              <div className="flex items-center justify-center gap-2 py-10 text-xs text-zinc-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>در حال بارگذاری...</span>
              </div>
            ) : keys.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/10 py-8 text-center text-xs text-zinc-500">
                هنوز هیچ پسوردی برای مهمان‌ها نساخته‌اید. از فرم بالا اولین پسورد را بسازید.
              </div>
            ) : (
              <div className="space-y-2.5">
                {keys.map((item) => {
                  const revealed = Boolean(revealedIds[item.id]);
                  const isBusy = busyKeyId === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`rounded-2xl border p-3.5 transition ${
                        item.active
                          ? "border-white/[0.08] bg-white/[0.025]"
                          : "border-white/[0.05] bg-white/[0.01] opacity-60"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-white">{item.label}</span>
                          <span
                            className={`rounded-lg border px-2 py-0.5 text-[10px] font-semibold ${
                              item.role === "editor"
                                ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-300"
                                : "border-sky-400/35 bg-sky-500/15 text-sky-300"
                            }`}
                          >
                            {item.role === "editor" ? "ادیتور (Editor)" : "ویور (Viewer)"}
                          </span>
                          {!item.active && (
                            <span className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[10px] text-rose-300">
                              غیرفعال
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 font-mono text-xs">
                          <span
                            dir="ltr"
                            className="rounded-lg border border-white/10 bg-[#07090E] px-2.5 py-1 text-[#F6DCA0]"
                          >
                            {revealed ? item.code : "••••••••"}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedIds((p) => ({ ...p, [item.id]: !p[item.id] }))
                            }
                            title={revealed ? "مخفی کردن کد" : "نمایش کد"}
                            className="rounded-lg border border-white/10 bg-white/[0.04] p-1.5 text-zinc-400 hover:text-white"
                          >
                            {revealed ? (
                              <EyeOff className="h-3.5 w-3.5" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5">
                        <div className="text-[11px] text-zinc-500">
                          تعداد ورود: <span className="text-zinc-300">{item.useCount}</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              copyValue(buildShareMessage(item), `msg-${item.id}`)
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px] text-zinc-200 transition hover:border-[#E8C170]/40 hover:text-[#F6DCA0]"
                          >
                            {copiedId === `msg-${item.id}` ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-300" />
                                <span>کپی شد</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                <span>کپی آدرس + کد</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleToggleRole(item)}
                            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px] text-zinc-300 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
                          >
                            {item.role === "viewer" ? "تبدیل به ادیتور" : "تبدیل به ویور"}
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleToggleActive(item)}
                            title={item.active ? "غیرفعال کردن" : "فعال کردن"}
                            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] p-1.5 text-zinc-400 transition hover:text-amber-300 disabled:opacity-50"
                          >
                            <Power className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDelete(item)}
                            title="حذف پسورد"
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-500/20 bg-rose-500/10 p-1.5 text-rose-400 transition hover:bg-rose-500/20 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
