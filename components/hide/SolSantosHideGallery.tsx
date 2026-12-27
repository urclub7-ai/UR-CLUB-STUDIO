"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Sun,
  Moon,
  X,
  ChevronLeft,
  ChevronRight,
  Download,
  Search,
  Maximize2,
  Users,
  Car,
  Building2,
  Landmark,
  LayoutGrid,
  Lock,
  KeyRound,
  LogOut,
  Eye,
  EyeOff,
  Pencil,
  Upload,
  ShieldCheck,
  Trash2,
  Loader2,
  Check,
} from "lucide-react";
import {
  HIDE_CATEGORIES,
  type HideGalleryCategory,
  type HideTimeOfDay,
} from "@/lib/hide-gallery-data";
import type { HideResolvedGalleryItem, HideSession } from "@/lib/hide-access";
import HideAccessManagerModal from "@/components/hide/HideAccessManagerModal";

type ActiveCategory = "all" | HideGalleryCategory;
type ActiveTime = "all" | HideTimeOfDay;

interface SolSantosHideGalleryProps {
  session: HideSession;
  initialItems: HideResolvedGalleryItem[];
}

const CATEGORY_ICONS: Record<ActiveCategory, ReactNode> = {
  all: <LayoutGrid className="w-4 h-4" />,
  npcs: <Users className="w-4 h-4" />,
  vehicles: <Car className="w-4 h-4" />,
  "city-life": <Building2 className="w-4 h-4" />,
  landmarks: <Landmark className="w-4 h-4" />,
};

export default function SolSantosHideGallery({
  session,
  initialItems,
}: SolSantosHideGalleryProps) {
  const router = useRouter();
  const [items, setItems] = useState<HideResolvedGalleryItem[]>(initialItems);
  const [activeCategory, setActiveCategory] = useState<ActiveCategory>("all");
  const [activeTime, setActiveTime] = useState<ActiveTime>("all");
  const [showHidden, setShowHidden] = useState(false);
  const [query, setQuery] = useState("");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [accessModalOpen, setAccessModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Editor state: Edit item modal
  const [editingItem, setEditingItem] = useState<HideResolvedGalleryItem | null>(null);
  const [editTitleFa, setEditTitleFa] = useState("");
  const [editTitleEn, setEditTitleEn] = useState("");
  const [editTag, setEditTag] = useState("");
  const [editCategory, setEditCategory] = useState<HideGalleryCategory>("landmarks");
  const [editTime, setEditTime] = useState<HideTimeOfDay>("day");
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Editor state: Upload new image modal
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadTitleFa, setUploadTitleFa] = useState("");
  const [uploadTitleEn, setUploadTitleEn] = useState("");
  const [uploadTag, setUploadTag] = useState("آپلود جدید");
  const [uploadCategory, setUploadCategory] = useState<HideGalleryCategory>("landmarks");
  const [uploadTime, setUploadTime] = useState<HideTimeOfDay>("day");
  const [uploadSaving, setUploadSaving] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const touchStartX = useRef<number | null>(null);

  const visiblePool = useMemo(() => {
    if (session.canEdit && showHidden) return items;
    return items.filter((item) => !item.hidden);
  }, [items, session.canEdit, showHidden]);

  const hiddenCount = useMemo(
    () => items.filter((item) => item.hidden).length,
    [items]
  );

  const counts = useMemo(() => {
    const map: Record<ActiveCategory, number> = {
      all: visiblePool.length,
      npcs: 0,
      vehicles: 0,
      "city-life": 0,
      landmarks: 0,
    };
    for (const item of visiblePool) {
      map[item.category]++;
    }
    return map;
  }, [visiblePool]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visiblePool.filter((item) => {
      if (activeCategory !== "all" && item.category !== activeCategory) return false;
      if (activeTime !== "all" && item.time !== activeTime) return false;
      if (!q) return true;
      return (
        item.titleFa.toLowerCase().includes(q) ||
        item.titleEn.toLowerCase().includes(q) ||
        item.tag.toLowerCase().includes(q)
      );
    });
  }, [visiblePool, activeCategory, activeTime, query]);

  const activeCategoryMeta = useMemo(
    () => HIDE_CATEGORIES.find((c) => c.id === activeCategory),
    [activeCategory]
  );

  useEffect(() => {
    if (lightboxIndex !== null && lightboxIndex >= filteredItems.length) {
      setLightboxIndex(null);
    }
  }, [filteredItems.length, lightboxIndex]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxIndex(null);
      } else if (e.key === "ArrowLeft") {
        setLightboxIndex((i) =>
          i === null || filteredItems.length === 0 ? null : (i + 1) % filteredItems.length
        );
      } else if (e.key === "ArrowRight") {
        setLightboxIndex((i) =>
          i === null || filteredItems.length === 0
            ? null
            : (i - 1 + filteredItems.length) % filteredItems.length
        );
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxIndex, filteredItems.length]);

  const activeItem =
    lightboxIndex !== null && filteredItems[lightboxIndex]
      ? filteredItems[lightboxIndex]
      : null;

  const goPrev = () => {
    if (filteredItems.length === 0) return;
    setLightboxIndex((i) =>
      i === null ? null : (i - 1 + filteredItems.length) % filteredItems.length
    );
  };

  const goNext = () => {
    if (filteredItems.length === 0) return;
    setLightboxIndex((i) => (i === null ? null : (i + 1) % filteredItems.length));
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/hide/auth", { method: "DELETE" });
    } finally {
      router.refresh();
    }
  };

  const openEditorForItem = (item: HideResolvedGalleryItem) => {
    setEditingItem(item);
    setEditTitleFa(item.titleFa);
    setEditTitleEn(item.titleEn);
    setEditTag(item.tag);
    setEditCategory(item.category);
    setEditTime(item.time);
    setEditError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || editSaving) return;
    setEditSaving(true);
    setEditError(null);
    try {
      const res = await fetch("/api/hide/gallery", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingItem.id,
          titleFa: editTitleFa.trim(),
          titleEn: editTitleEn.trim(),
          tag: editTag.trim(),
          category: editCategory,
          time: editTime,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.items)) {
        setItems(data.items);
        setEditingItem(null);
      } else {
        setEditError(data.error || "خطا در ذخیره ویرایش.");
      }
    } catch {
      setEditError("خطا در ارتباط با سرور.");
    } finally {
      setEditSaving(false);
    }
  };

  const handleToggleHidden = async (item: HideResolvedGalleryItem) => {
    try {
      const res = await fetch("/api/hide/gallery", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, hidden: !item.hidden }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.items)) {
        setItems(data.items);
      }
    } catch {
      // ignore
    }
  };

  const handleDeleteCustom = async (item: HideResolvedGalleryItem) => {
    try {
      const res = await fetch(`/api/hide/gallery?id=${encodeURIComponent(item.id)}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.items)) {
        setItems(data.items);
        if (editingItem?.id === item.id) setEditingItem(null);
      }
    } catch {
      // ignore
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      setUploadError("لطفاً یک فایل عکس انتخاب کنید.");
      return;
    }
    setUploadSaving(true);
    setUploadError(null);

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("titleFa", uploadTitleFa.trim());
      fd.append("titleEn", uploadTitleEn.trim());
      fd.append("tag", uploadTag.trim());
      fd.append("category", uploadCategory);
      fd.append("time", uploadTime);

      const res = await fetch("/api/hide/gallery", {
        method: "POST",
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.items)) {
        setItems(data.items);
        setUploadTitleFa("");
        setUploadTitleEn("");
        setUploadTag("آپلود جدید");
        if (fileInputRef.current) fileInputRef.current.value = "";
        setUploadOpen(false);
      } else {
        setUploadError(data.error || "خطا در آپلود تصویر.");
      }
    } catch {
      setUploadError("خطا در ارتباط با سرور.");
    } finally {
      setUploadSaving(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#07090E] text-zinc-100 font-[var(--font-vazir)] selection:bg-[#E8C170]/30 selection:text-[#F8E2B0]"
    >
      {/* Subtle Ambient Background Aura */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 right-1/4 h-[420px] w-[420px] rounded-full bg-[#E8C170]/[0.045] blur-[120px]" />
        <div className="absolute top-1/3 -left-32 h-[380px] w-[380px] rounded-full bg-sky-500/[0.04] blur-[120px]" />
      </div>

      {/* Minimal Top Glass Header */}
      <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#07090E]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E8C170]/30 bg-gradient-to-br from-[#E8C170]/20 to-[#E8C170]/5 text-xs font-bold tracking-wider text-[#E8C170]">
              SS
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold tracking-tight text-white sm:text-base">
                  گالری HD پروژه Sol Santos
                </h1>
                <span className="hidden rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-sans text-[10px] font-medium tracking-wider text-zinc-400 sm:inline-block">
                  1600×900 • {visiblePool.length} RENDERS
                </span>
              </div>
              <p className="font-sans text-[11px] text-zinc-500" dir="ltr">
                SOL SANTOS — DAY &amp; NIGHT VISUAL SHOWCASE
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Day / Night Filter Pill */}
            <div className="flex items-center rounded-xl border border-white/[0.08] bg-white/[0.03] p-1 text-xs">
              <button
                type="button"
                onClick={() => setActiveTime("all")}
                className={`rounded-lg px-2.5 py-1 transition-all ${
                  activeTime === "all"
                    ? "bg-white/15 font-medium text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                همه
              </button>
              <button
                type="button"
                onClick={() => setActiveTime("day")}
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1 transition-all ${
                  activeTime === "day"
                    ? "bg-amber-400/20 font-medium text-amber-300"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                <span>روز</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTime("night")}
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1 transition-all ${
                  activeTime === "night"
                    ? "bg-indigo-400/20 font-medium text-indigo-300"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                <span>شب</span>
              </button>
            </div>

            {/* Editor & Owner: Add Image */}
            {session.canEdit && (
              <button
                type="button"
                onClick={() => {
                  setUploadError(null);
                  setUploadOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-2 text-xs font-medium text-emerald-200 transition hover:bg-emerald-500/25"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>افزودن عکس</span>
              </button>
            )}

            {/* Owner (Levi) ONLY: Manage Passcodes & Roles */}
            {session.canManageAccess && (
              <button
                type="button"
                onClick={() => setAccessModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#E8C170] to-[#D4A449] px-3.5 py-2 text-xs font-bold text-[#090B10] shadow-md shadow-[#E8C170]/15 transition hover:brightness-110"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>مدیریت پسورد و نقش‌ها</span>
              </button>
            )}

            {session.canManageAccess && (
              <Link
                href="/game-hub"
                className="hidden items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-xs text-zinc-400 transition hover:border-white/20 hover:text-white xl:inline-flex"
                title="میز کار خصوصی Sol Santos"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>میز کار</span>
              </Link>
            )}

            {/* Logout button */}
            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={loggingOut}
              title="خروج از حساب"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-xs text-zinc-400 transition hover:border-rose-400/40 hover:text-rose-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>

        {/* Category Tabs + Search Row */}
        <div className="border-t border-white/[0.05] bg-[#090C13]/70">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
            <nav
              aria-label="دسته‌بندی گالری"
              className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0"
            >
              <button
                type="button"
                onClick={() => setActiveCategory("all")}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-all ${
                  activeCategory === "all"
                    ? "border-[#E8C170]/50 bg-[#E8C170]/15 text-[#F6DCA0]"
                    : "border-white/[0.07] bg-white/[0.02] text-zinc-400 hover:border-white/15 hover:text-zinc-200"
                }`}
              >
                {CATEGORY_ICONS.all}
                <span>همه رندرها</span>
                <span className="rounded-md bg-black/30 px-1.5 py-0.5 font-sans text-[10px]">
                  {counts.all}
                </span>
              </button>

              {HIDE_CATEGORIES.map((cat) => {
                const selected = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-all ${
                      selected
                        ? "border-[#E8C170]/50 bg-[#E8C170]/15 text-[#F6DCA0]"
                        : "border-white/[0.07] bg-white/[0.02] text-zinc-400 hover:border-white/15 hover:text-zinc-200"
                    }`}
                  >
                    {CATEGORY_ICONS[cat.id]}
                    <span>{cat.labelFa}</span>
                    <span className="rounded-md bg-black/30 px-1.5 py-0.5 font-sans text-[10px]">
                      {counts[cat.id]}
                    </span>
                  </button>
                );
              })}
            </nav>

            {/* Search + Hidden Toggle */}
            <div className="flex items-center gap-2">
              {session.canEdit && hiddenCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowHidden((v) => !v)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs transition ${
                    showHidden
                      ? "border-amber-400/50 bg-amber-500/15 text-amber-200"
                      : "border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>مخفی‌ها ({hiddenCount})</span>
                </button>
              )}

              <div className="relative w-full lg:w-64">
                <Search className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="جستجو (مثلاً پلیس، پیرمرد، ساحل...)"
                  className="w-full rounded-xl border border-white/[0.08] bg-white/[0.03] py-2 pl-8 pr-9 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#E8C170]/45 focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="پاک کردن جستجو"
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
        {/* Role Welcome Banner (Exact Levi Viewer/Editor Notification!) */}
        <div
          className={`mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 sm:px-5 ${
            session.role === "owner"
              ? "border-[#E8C170]/35 bg-gradient-to-l from-[#E8C170]/[0.11] via-[#E8C170]/[0.05] to-transparent"
              : session.role === "editor"
              ? "border-emerald-400/35 bg-gradient-to-l from-emerald-500/[0.12] via-emerald-500/[0.04] to-transparent"
              : "border-sky-400/35 bg-gradient-to-l from-sky-500/[0.12] via-sky-500/[0.04] to-transparent"
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                session.role === "owner"
                  ? "border-[#E8C170]/40 bg-[#E8C170]/15 text-[#E8C170]"
                  : session.role === "editor"
                  ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                  : "border-sky-400/40 bg-sky-500/15 text-sky-300"
              }`}
            >
              {session.role === "owner" ? (
                <ShieldCheck className="h-5 w-5" />
              ) : session.role === "editor" ? (
                <Pencil className="h-5 w-5" />
              ) : (
                <Eye className="h-5 w-5" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-white sm:text-base">
                  {session.welcomeMessage}
                </span>
                {session.role !== "owner" && session.label && (
                  <span className="rounded-lg border border-white/10 bg-black/30 px-2 py-0.5 text-[11px] text-zinc-300">
                    {session.label}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-zinc-400">
                {session.role === "owner"
                  ? "می‌توانید برای هر شخص پسورد اختصاصی (ویور یا ادیتور) بسازید و با آدرس سایت برایش ارسال کنید."
                  : session.role === "editor"
                  ? "دسترسی ویرایش فعال است: می‌توانید عنوان و تگ عکس‌ها را ویرایش کنید، عکس جدید اضافه کنید یا نمایش عکس‌ها را مدیریت کنید."
                  : "دسترسی مشاهده‌گر (Viewer) فعال است: می‌توانید تمام تصاویر HD را مرور، فیلتر، تمام‌صفحه و دانلود کنید."}
              </p>
            </div>
          </div>

          {session.canManageAccess ? (
            <button
              type="button"
              onClick={() => setAccessModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8C170]/40 bg-[#E8C170]/15 px-3.5 py-2 text-xs font-bold text-[#F6DCA0] transition hover:bg-[#E8C170]/25"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>ساخت پسورد جدید</span>
            </button>
          ) : (
            <span
              className={`rounded-xl border px-3 py-1.5 font-sans text-xs font-semibold ${
                session.role === "editor"
                  ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-300"
                  : "border-sky-400/30 bg-sky-500/10 text-sky-300"
              }`}
            >
              {session.role === "editor" ? "ROLE: EDITOR" : "ROLE: VIEWER"}
            </span>
          )}
        </div>

        {/* Category Subtitle Banner */}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-white/[0.06] pb-4">
          <div>
            <h2 className="text-lg font-bold text-white sm:text-xl">
              {activeCategoryMeta
                ? activeCategoryMeta.labelFa
                : "تمام رندرهای HD شهر Sol Santos"}
            </h2>
            <p className="mt-1 text-xs text-zinc-400 sm:text-sm">
              {activeCategoryMeta
                ? activeCategoryMeta.descriptionFa
                : "بسته کامل رندرهای 1600×900 روز و شب — شامل تمام تیپ‌های NPC بزرگسال، کل ناوگان خودرو و پلیس، زندگی خیابانی و هر ۱۲ منطقه شهر."}
            </p>
          </div>
          <div className="flex items-center gap-2 font-sans text-xs text-zinc-400">
            <span className="rounded-lg border border-white/[0.07] bg-white/[0.03] px-2.5 py-1">
              {filteredItems.length} / {visiblePool.length}
            </span>
          </div>
        </div>

        {/* Empty State */}
        {filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-white/[0.07] bg-white/[0.02] px-6 py-20 text-center">
            <p className="text-sm font-medium text-zinc-300">
              هیچ تصویری با این فیلتر پیدا نشد.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory("all");
                setActiveTime("all");
                setQuery("");
              }}
              className="mt-4 rounded-xl border border-[#E8C170]/40 bg-[#E8C170]/15 px-4 py-2 text-xs font-medium text-[#F6DCA0] transition hover:bg-[#E8C170]/25"
            >
              نمایش همه {visiblePool.length} تصویر
            </button>
          </div>
        ) : (
          /* HD Responsive Grid */
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:gap-5">
            {filteredItems.map((item, idx) => (
              <figure
                key={item.id}
                onClick={() => setLightboxIndex(idx)}
                className={`group relative cursor-pointer overflow-hidden rounded-2xl border bg-[#0D111A] transition-all duration-300 hover:border-[#E8C170]/40 hover:shadow-[0_12px_40px_-14px_rgba(232,193,112,0.18)] ${
                  item.hidden
                    ? "border-amber-500/35 opacity-60"
                    : "border-white/[0.07]"
                }`}
              >
                <div className="relative aspect-video w-full overflow-hidden bg-[#05070B]">
                  <img
                    src={item.src}
                    alt={`${item.titleFa} — ${item.titleEn}`}
                    loading={idx < 6 ? "eager" : "lazy"}
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />

                  {/* Subtle top badges */}
                  <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-lg border border-white/10 bg-black/65 px-2 py-0.5 text-[10px] font-medium text-zinc-200 backdrop-blur-md">
                        {item.tag}
                      </span>
                      {item.hidden && (
                        <span className="rounded-lg border border-amber-400/40 bg-amber-950/80 px-2 py-0.5 text-[10px] font-medium text-amber-200 backdrop-blur-md">
                          مخفی
                        </span>
                      )}
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-medium backdrop-blur-md ${
                        item.time === "night"
                          ? "border-indigo-400/25 bg-indigo-950/75 text-indigo-200"
                          : "border-amber-300/25 bg-amber-950/70 text-amber-200"
                      }`}
                    >
                      {item.time === "night" ? (
                        <>
                          <Moon className="h-3 w-3" />
                          <span>شب</span>
                        </>
                      ) : (
                        <>
                          <Sun className="h-3 w-3" />
                          <span>روز</span>
                        </>
                      )}
                    </span>
                  </div>

                  {/* Hover Fullscreen Hint */}
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all duration-300 group-hover:bg-black/25 group-hover:opacity-100">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/75 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md">
                      <Maximize2 className="h-3.5 w-3.5 text-[#E8C170]" />
                      <span>نمایش تمام‌صفحه</span>
                    </span>
                  </div>

                  {/* Editor/Owner quick action buttons */}
                  {session.canEdit && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="absolute bottom-2.5 left-2.5 z-10 flex items-center gap-1.5"
                    >
                      <button
                        type="button"
                        onClick={() => openEditorForItem(item)}
                        title="ویرایش عنوان و مشخصات"
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-black/75 text-zinc-200 backdrop-blur-md transition hover:border-[#E8C170]/60 hover:text-[#F6DCA0]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleToggleHidden(item)}
                        title={item.hidden ? "نمایش مجدد برای ویورها" : "مخفی کردن از ویورها"}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-black/75 text-zinc-200 backdrop-blur-md transition hover:border-amber-400/60 hover:text-amber-300"
                      >
                        {item.hidden ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  )}
                </div>

                {/* Short Bilingual Caption */}
                <figcaption className="px-4 py-3">
                  <div className="truncate text-sm font-semibold text-zinc-100">
                    {item.titleFa}
                  </div>
                  <div
                    dir="ltr"
                    className="mt-0.5 truncate text-left font-sans text-[11px] text-zinc-500"
                  >
                    {item.titleEn}
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        )}

        {/* Minimal Footer */}
        <footer className="mt-12 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-6 text-xs text-zinc-500">
          <span>Sol Santos — بسته کامل رندرهای HD (1600×900 WebP Lossless)</span>
          <span className="font-sans" dir="ltr">
            urclubstudio.com/hide • Managed by Levi
          </span>
        </footer>
      </main>

      {/* Owner Access Manager Modal */}
      {session.canManageAccess && (
        <HideAccessManagerModal
          open={accessModalOpen}
          onClose={() => setAccessModalOpen(false)}
        />
      )}

      {/* Editor Modal: Edit Item */}
      {session.canEdit && editingItem && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setEditingItem(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl border border-white/10 bg-[#0B0F18] p-5 shadow-2xl sm:p-6"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">ویرایش اطلاعات تصویر</h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {editError && (
              <div className="mb-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {editError}
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-[11px] text-zinc-400">عنوان فارسی</label>
                <input
                  type="text"
                  value={editTitleFa}
                  onChange={(e) => setEditTitleFa(e.target.value)}
                  required
                  className="w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-xs text-white focus:border-[#E8C170]/50 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] text-zinc-400">عنوان انگلیسی</label>
                <input
                  type="text"
                  dir="ltr"
                  value={editTitleEn}
                  onChange={(e) => setEditTitleEn(e.target.value)}
                  required
                  className="w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 font-sans text-xs text-white focus:border-[#E8C170]/50 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] text-zinc-400">دسته‌بندی</label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value as HideGalleryCategory)}
                    className="w-full rounded-xl border border-white/10 bg-[#07090E] px-3 py-2.5 text-xs text-white focus:border-[#E8C170]/50 focus:outline-none"
                  >
                    {HIDE_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.labelFa}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-zinc-400">نور</label>
                  <select
                    value={editTime}
                    onChange={(e) => setEditTime(e.target.value as HideTimeOfDay)}
                    className="w-full rounded-xl border border-white/10 bg-[#07090E] px-3 py-2.5 text-xs text-white focus:border-[#E8C170]/50 focus:outline-none"
                  >
                    <option value="day">روز</option>
                    <option value="night">شب</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-zinc-400">برچسب</label>
                  <input
                    type="text"
                    value={editTag}
                    onChange={(e) => setEditTag(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#07090E] px-3 py-2.5 text-xs text-white focus:border-[#E8C170]/50 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2">
                {editingItem.isCustom ? (
                  <button
                    type="button"
                    onClick={() => void handleDeleteCustom(editingItem)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>حذف عکس</span>
                  </button>
                ) : (
                  <span />
                )}

                <button
                  type="submit"
                  disabled={editSaving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#E8C170] px-5 py-2.5 text-xs font-bold text-[#090B10] transition hover:brightness-110 disabled:opacity-50"
                >
                  {editSaving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                  <span>ذخیره تغییرات</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Editor Modal: Upload New Image */}
      {session.canEdit && uploadOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setUploadOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl border border-white/10 bg-[#0B0F18] p-5 shadow-2xl sm:p-6"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">افزودن تصویر جدید به گالری</h3>
              <button
                type="button"
                onClick={() => setUploadOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {uploadError && (
              <div className="mb-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {uploadError}
              </div>
            )}

            <form onSubmit={handleUploadSubmit} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-[11px] text-zinc-400">
                  فایل تصویر (PNG / JPG / WebP — حداکثر ۸ مگابایت)
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  required
                  className="w-full rounded-xl border border-white/10 bg-[#07090E] px-3 py-2 text-xs text-zinc-300 file:ml-3 file:rounded-lg file:border-0 file:bg-[#E8C170]/20 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[#F6DCA0]"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] text-zinc-400">عنوان فارسی</label>
                <input
                  type="text"
                  value={uploadTitleFa}
                  onChange={(e) => setUploadTitleFa(e.target.value)}
                  placeholder="مثلاً: نمای جدید داون‌تاون..."
                  className="w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-xs text-white focus:border-[#E8C170]/50 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] text-zinc-400">عنوان انگلیسی</label>
                <input
                  type="text"
                  dir="ltr"
                  value={uploadTitleEn}
                  onChange={(e) => setUploadTitleEn(e.target.value)}
                  placeholder="e.g. New Downtown Vista"
                  className="w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 font-sans text-xs text-white focus:border-[#E8C170]/50 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] text-zinc-400">دسته‌بندی</label>
                  <select
                    value={uploadCategory}
                    onChange={(e) => setUploadCategory(e.target.value as HideGalleryCategory)}
                    className="w-full rounded-xl border border-white/10 bg-[#07090E] px-3 py-2.5 text-xs text-white focus:border-[#E8C170]/50 focus:outline-none"
                  >
                    {HIDE_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.labelFa}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-zinc-400">نور</label>
                  <select
                    value={uploadTime}
                    onChange={(e) => setUploadTime(e.target.value as HideTimeOfDay)}
                    className="w-full rounded-xl border border-white/10 bg-[#07090E] px-3 py-2.5 text-xs text-white focus:border-[#E8C170]/50 focus:outline-none"
                  >
                    <option value="day">روز</option>
                    <option value="night">شب</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-zinc-400">برچسب</label>
                  <input
                    type="text"
                    value={uploadTag}
                    onChange={(e) => setUploadTag(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#07090E] px-3 py-2.5 text-xs text-white focus:border-[#E8C170]/50 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={uploadSaving}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-3 text-xs font-bold text-[#06120B] transition hover:bg-emerald-300 disabled:opacity-50"
              >
                {uploadSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>در حال آپلود...</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    <span>آپلود و انتشار در گالری</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Full-Screen Cinema Lightbox */}
      {activeItem && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.titleFa}
          onClick={() => setLightboxIndex(null)}
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null) return;
            const dx =
              (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
            touchStartX.current = null;
            if (Math.abs(dx) > 45) {
              if (dx > 0) goPrev();
              else goNext();
            }
          }}
          className="fixed inset-0 z-50 flex flex-col justify-between bg-black/95 p-3 backdrop-blur-md sm:p-6"
        >
          {/* Top Lightbox Controls */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2">
              <span className="rounded-lg border border-white/10 bg-white/[0.06] px-2.5 py-1 font-sans text-xs text-zinc-300">
                {lightboxIndex + 1} / {filteredItems.length}
              </span>
              <span className="rounded-lg border border-white/10 bg-white/[0.05] px-2.5 py-1 text-xs text-zinc-300">
                {activeItem.tag}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs ${
                  activeItem.time === "night"
                    ? "border-indigo-400/30 bg-indigo-500/15 text-indigo-200"
                    : "border-amber-300/30 bg-amber-500/15 text-amber-200"
                }`}
              >
                {activeItem.time === "night" ? (
                  <>
                    <Moon className="h-3.5 w-3.5" />
                    <span>شب</span>
                  </>
                ) : (
                  <>
                    <Sun className="h-3.5 w-3.5" />
                    <span>روز</span>
                  </>
                )}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {session.canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    const target = activeItem;
                    setLightboxIndex(null);
                    openEditorForItem(target);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8C170]/35 bg-[#E8C170]/15 px-3 py-2 text-xs font-medium text-[#F6DCA0] transition hover:bg-[#E8C170]/25"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">ویرایش</span>
                </button>
              )}
              <a
                href={activeItem.src}
                download
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-xs font-medium text-zinc-200 transition hover:bg-white/15"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">دانلود HD</span>
              </a>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                aria-label="بستن"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] text-zinc-200 transition hover:bg-white/15"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Center Full-Size HD Image + Prev/Next Arrows */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative mx-auto my-3 flex w-full max-w-[1440px] flex-1 items-center justify-center overflow-hidden"
          >
            {filteredItems.length > 1 && (
              <button
                type="button"
                onClick={goPrev}
                aria-label="تصویر قبلی"
                className="absolute right-1 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/70 text-white backdrop-blur-md transition hover:border-[#E8C170]/50 hover:bg-black/90 sm:right-3"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}

            <img
              src={activeItem.src}
              alt={`${activeItem.titleFa} — ${activeItem.titleEn}`}
              className="max-h-[78vh] max-w-full rounded-xl border border-white/10 object-contain shadow-2xl"
            />

            {filteredItems.length > 1 && (
              <button
                type="button"
                onClick={goNext}
                aria-label="تصویر بعدی"
                className="absolute left-1 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/70 text-white backdrop-blur-md transition hover:border-[#E8C170]/50 hover:bg-black/90 sm:left-3"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
          </div>

          {/* Bottom Bilingual Title Bar */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="mx-auto w-full max-w-[1100px] rounded-2xl border border-white/10 bg-[#0C1018]/90 px-4 py-3 text-center backdrop-blur-md"
          >
            <div className="text-sm font-bold text-white sm:text-base">
              {activeItem.titleFa}
            </div>
            <div dir="ltr" className="mt-0.5 font-sans text-xs text-zinc-400">
              {activeItem.titleEn}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
