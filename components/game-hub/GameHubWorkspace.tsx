"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Copy,
  Check,
  Trash2,
  Pencil,
  Search,
  Image as ImageIcon,
  FileText,
  Code2,
  Sparkles,
  LogOut,
  X,
  ChevronLeft,
  ChevronRight,
  Cloud,
  HardDrive,
  Upload,
  CheckCircle2,
  Circle,
  Download,
  Terminal,
  MapPin,
  Sun,
  Moon,
  Loader2,
  SlidersHorizontal,
} from "lucide-react";
import {
  SOL_SANTOS_OVERVIEW,
  SOL_SANTOS_DISTRICTS,
  SOL_SANTOS_FILES,
  SOL_SANTOS_CONTROLS,
  SOL_SANTOS_COMMANDS,
  SOL_SANTOS_GALLERY,
  type GamePromptItem,
  type GalleryImageItem,
} from "@/lib/game-hub-data";
import { SOL_SANTOS_LUAU_SCRIPTS } from "@/lib/game-hub-luau";

type ActiveTab = "prompts" | "gallery" | "specs" | "code";

const CATEGORY_LABELS: Record<GamePromptItem["category"], string> = {
  map: "نقشه و معماری",
  lighting: "نور و آسمان",
  gameplay: "گیم‌پلی",
  luau: "اسکریپت Luau",
  ui: "رابط کاربری",
  optimization: "بهینه‌سازی FPS",
  idea: "ایده و یادداشت",
};

const PRIORITY_LABELS: Record<GamePromptItem["priority"], { label: string; cls: string }> = {
  normal: { label: "عادی", cls: "bg-zinc-500/15 text-zinc-400 border-zinc-500/25" },
  high: { label: "مهم", cls: "bg-amber-500/15 text-amber-400 border-amber-500/30" },
  urgent: { label: "فوری", cls: "bg-rose-500/15 text-rose-400 border-rose-500/30" },
};

const DISTRICT_OPTIONS = [
  "کل نقشه",
  ...SOL_SANTOS_DISTRICTS.map((d) => `${d.nameFa} (${d.id})`),
];

const GALLERY_FILTERS: { id: "all" | GalleryImageItem["category"]; label: string }[] = [
  { id: "all", label: "همه عکس‌ها" },
  { id: "north", label: "نقشه و شمال" },
  { id: "coast", label: "ساحل، جنوب و بندر" },
  { id: "downtown", label: "داون‌تاون و شب" },
  { id: "fixes", label: "اصلاحات جدید" },
  { id: "studio", label: "داخل Roblox Studio" },
  { id: "custom", label: "آپلودهای من" },
];

import type { StorageMode } from "@/lib/game-hub-storage";

interface GameHubWorkspaceProps {
  initialPrompts: GamePromptItem[];
  initialCustomPhotos: GalleryImageItem[];
  initialStorageMode: StorageMode;
}

const LOCAL_PROMPTS_KEY = "urclub_sol_santos_prompts_v1";
const LOCAL_PHOTOS_KEY = "urclub_sol_santos_photos_v1";

export default function GameHubWorkspace({
  initialPrompts,
  initialCustomPhotos,
  initialStorageMode,
}: GameHubWorkspaceProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ActiveTab>("prompts");
  const [darkUi, setDarkUi] = useState(true);

  // Prompts state
  const [prompts, setPrompts] = useState<GamePromptItem[]>(initialPrompts);
  const [storageMode, setStorageMode] = useState<StorageMode>(initialStorageMode);
  const [promptFilter, setPromptFilter] = useState<"all" | "todo" | "done">("all");
  const [promptSearch, setPromptSearch] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [savingPrompt, setSavingPrompt] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  // Add/Edit prompt form fields
  const [formTitle, setFormTitle] = useState("");
  const [formContent, setFormContent] = useState("");
  const [formDistrict, setFormDistrict] = useState("کل نقشه");
  const [formCategory, setFormCategory] = useState<GamePromptItem["category"]>("map");
  const [formPriority, setFormPriority] = useState<GamePromptItem["priority"]>("normal");
  const [formRelatedImage, setFormRelatedImage] = useState<string>("");
  const [formError, setFormError] = useState<string | null>(null);

  // Gallery state
  const [customPhotos, setCustomPhotos] = useState<GalleryImageItem[]>(initialCustomPhotos);
  const [galleryCategory, setGalleryCategory] = useState<"all" | GalleryImageItem["category"]>("all");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadCaption, setUploadCaption] = useState("");
  const [uploadDistrict, setUploadDistrict] = useState("کل نقشه");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Code & Specs state
  const [activeScriptId, setActiveScriptId] = useState(SOL_SANTOS_LUAU_SCRIPTS[0]?.id || "");
  const [fileGroupFilter, setFileGroupFilter] = useState<"all" | "compiler" | "core" | "builders" | "luau">("all");

  // Copy feedback
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Sync light/dark preference & browser-level persistence fallback (never lose prompts on phone!)
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("game_hub_theme");
      if (savedTheme === "light") setDarkUi(false);

      if (initialStorageMode !== "cloud") {
        const savedPrompts = localStorage.getItem(LOCAL_PROMPTS_KEY);
        if (savedPrompts) {
          const parsed = JSON.parse(savedPrompts) as GamePromptItem[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setPrompts(parsed);
          }
        }
        const savedPhotos = localStorage.getItem(LOCAL_PHOTOS_KEY);
        if (savedPhotos) {
          const parsedPhotos = JSON.parse(savedPhotos) as GalleryImageItem[];
          if (Array.isArray(parsedPhotos) && parsedPhotos.length > 0) {
            setCustomPhotos(parsedPhotos);
          }
        }
      } else {
        localStorage.setItem(LOCAL_PROMPTS_KEY, JSON.stringify(initialPrompts));
        localStorage.setItem(LOCAL_PHOTOS_KEY, JSON.stringify(initialCustomPhotos));
      }
    } catch {
      // ignore storage errors
    }
  }, [initialStorageMode, initialPrompts, initialCustomPhotos]);

  const persistPromptsLocally = (next: GamePromptItem[]) => {
    try {
      localStorage.setItem(LOCAL_PROMPTS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const persistPhotosLocally = (next: GalleryImageItem[]) => {
    try {
      localStorage.setItem(LOCAL_PHOTOS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const toggleTheme = () => {
    setDarkUi((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("game_hub_theme", next ? "dark" : "light");
      } catch {
        // ignore
      }
      return next;
    });
  };

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 1800);
    } catch {
      // Fallback
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 1800);
    }
  };

  const allPhotos = useMemo(() => {
    return [...customPhotos, ...SOL_SANTOS_GALLERY];
  }, [customPhotos]);

  const filteredPhotos = useMemo(() => {
    if (galleryCategory === "all") return allPhotos;
    return allPhotos.filter((img) => img.category === galleryCategory);
  }, [allPhotos, galleryCategory]);

  // Lightbox keyboard navigation
  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIndex(null);
      if (e.key === "ArrowLeft") {
        setLightboxIndex((i) => (i === null ? null : (i + 1) % filteredPhotos.length));
      }
      if (e.key === "ArrowRight") {
        setLightboxIndex((i) =>
          i === null ? null : (i - 1 + filteredPhotos.length) % filteredPhotos.length
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIndex, filteredPhotos.length]);

  const filteredPrompts = useMemo(() => {
    const q = promptSearch.trim().toLowerCase();
    return prompts.filter((p) => {
      if (promptFilter !== "all" && p.status !== promptFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q) ||
        p.district.toLowerCase().includes(q) ||
        CATEGORY_LABELS[p.category].toLowerCase().includes(q)
      );
    });
  }, [prompts, promptFilter, promptSearch]);

  const todoCount = useMemo(() => prompts.filter((p) => p.status === "todo").length, [prompts]);

  const resetPromptForm = () => {
    setEditingId(null);
    setFormTitle("");
    setFormContent("");
    setFormDistrict("کل نقشه");
    setFormCategory("map");
    setFormPriority("normal");
    setFormRelatedImage("");
    setFormError(null);
  };

  const openNewPromptForm = (prefill?: { district?: string; image?: string; title?: string }) => {
    resetPromptForm();
    if (prefill?.district) {
      const matched = DISTRICT_OPTIONS.find((opt) =>
        opt.toLowerCase().includes(prefill.district!.toLowerCase())
      );
      setFormDistrict(matched || prefill.district);
    }
    if (prefill?.image) setFormRelatedImage(prefill.image);
    if (prefill?.title) setFormTitle(prefill.title);
    setActiveTab("prompts");
    setShowAddForm(true);
    setLightboxIndex(null);
  };

  const startEditPrompt = (item: GamePromptItem) => {
    setEditingId(item.id);
    setFormTitle(item.title);
    setFormContent(item.content);
    setFormDistrict(item.district);
    setFormCategory(item.category);
    setFormPriority(item.priority);
    setFormRelatedImage(item.relatedImage || "");
    setFormError(null);
    setShowAddForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSavePrompt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formContent.trim()) {
      setFormError("لطفاً عنوان و متن پرامپت را وارد کنید.");
      return;
    }

    setSavingPrompt(true);
    setFormError(null);

    try {
      const now = new Date().toISOString();
      const res = await fetch("/api/game-hub/prompts", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingId || undefined,
          title: formTitle.trim(),
          content: formContent.trim(),
          district: formDistrict,
          category: formCategory,
          priority: formPriority,
          relatedImage: formRelatedImage || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok && data.storageMode === "cloud" && Array.isArray(data.prompts)) {
        setPrompts(data.prompts);
        persistPromptsLocally(data.prompts);
        setStorageMode("cloud");
      } else if (res.ok && data.storageMode === "local" && Array.isArray(data.prompts)) {
        setPrompts(data.prompts);
        persistPromptsLocally(data.prompts);
        setStorageMode("local");
      } else {
        // Read-only serverless fallback: persist reliably in client browser localStorage
        let nextList: GamePromptItem[];
        if (editingId) {
          nextList = prompts.map((p) =>
            p.id === editingId
              ? {
                  ...p,
                  title: formTitle.trim(),
                  content: formContent.trim(),
                  district: formDistrict,
                  category: formCategory,
                  priority: formPriority,
                  relatedImage: formRelatedImage || undefined,
                  updatedAt: now,
                }
              : p
          );
        } else {
          const newItem: GamePromptItem = data.item || {
            id: `prompt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            title: formTitle.trim(),
            content: formContent.trim(),
            district: formDistrict,
            category: formCategory,
            priority: formPriority,
            status: "todo",
            relatedImage: formRelatedImage || undefined,
            createdAt: now,
            updatedAt: now,
          };
          nextList = [newItem, ...prompts];
        }
        setPrompts(nextList);
        persistPromptsLocally(nextList);
        if (data.storageMode) setStorageMode(data.storageMode);
      }

      resetPromptForm();
      setShowAddForm(false);
    } catch {
      setFormError("خطا در اتصال به سرور.");
    } finally {
      setSavingPrompt(false);
    }
  };

  const handleToggleStatus = async (item: GamePromptItem) => {
    const nextStatus: GamePromptItem["status"] = item.status === "todo" ? "done" : "todo";
    const optimistic = prompts.map((p) =>
      p.id === item.id ? { ...p, status: nextStatus, updatedAt: new Date().toISOString() } : p
    );
    setPrompts(optimistic);
    persistPromptsLocally(optimistic);

    try {
      const res = await fetch("/api/game-hub/prompts", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, status: nextStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.storageMode === "cloud" && Array.isArray(data.prompts)) {
        setPrompts(data.prompts);
        persistPromptsLocally(data.prompts);
        setStorageMode("cloud");
      }
    } catch {
      // Keep local update intact
    }
  };

  const handleDeletePrompt = async (id: string) => {
    const remaining = prompts.filter((p) => p.id !== id);
    setPrompts(remaining);
    persistPromptsLocally(remaining);
    try {
      const res = await fetch(`/api/game-hub/prompts?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.storageMode === "cloud" && Array.isArray(data.prompts)) {
        setPrompts(data.prompts);
        persistPromptsLocally(data.prompts);
        setStorageMode("cloud");
      }
    } finally {
      setConfirmDeleteId(null);
    }
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) return;
      const valid = parsed.filter(
        (x: any) => x && typeof x.title === "string" && typeof x.content === "string"
      ) as GamePromptItem[];
      if (valid.length === 0) return;

      // Merge uniquely by id
      const existingIds = new Set(prompts.map((p) => p.id));
      const merged = [...valid.filter((v) => !existingIds.has(v.id)), ...prompts];
      setPrompts(merged);
      persistPromptsLocally(merged);

      // Push newly imported items to server if cloud is active
      for (const item of valid.filter((v) => !existingIds.has(v.id))) {
        await fetch("/api/game-hub/prompts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(item),
        }).catch(() => {});
      }
    } catch {
      // ignore malformed JSON
    } finally {
      if (importInputRef.current) importInputRef.current.value = "";
    }
  };

  const handleCopyAllPending = () => {
    const pending = prompts.filter((p) => p.status === "todo");
    if (pending.length === 0) return;
    const formatted = pending
      .map(
        (p, idx) =>
          `${idx + 1}. [${p.district} | ${CATEGORY_LABELS[p.category]}] ${p.title}\n${p.content}`
      )
      .join("\n\n---\n\n");
    copyText(
      `لیست پرامپت‌های پروژه Sol Santos (چت 01-):\n\n${formatted}`,
      "copy-all-pending"
    );
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(prompts, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sol-santos-prompts-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUploadPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      setUploadError("لطفاً یک فایل عکس انتخاب کنید.");
      return;
    }

    setUploadingPhoto(true);
    setUploadError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("title", uploadTitle.trim());
      fd.append("caption", uploadCaption.trim());
      fd.append("district", uploadDistrict);

      const res = await fetch("/api/game-hub/photos", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setUploadError(data.error || "خطا در آپلود عکس");
        return;
      }
      if (data.photo) {
        const nextPhotos =
          data.storageMode === "cloud" && Array.isArray(data.photos)
            ? data.photos
            : [data.photo, ...customPhotos];
        setCustomPhotos(nextPhotos);
        persistPhotosLocally(nextPhotos);
      }
      if (data.storageMode) setStorageMode(data.storageMode);
      setUploadTitle("");
      setUploadCaption("");
      setUploadDistrict("کل نقشه");
      if (fileInputRef.current) fileInputRef.current.value = "";
      setShowUploadModal(false);
      setGalleryCategory("custom");
    } catch {
      setUploadError("خطا در اتصال به سرور.");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleDeleteCustomPhoto = async (id: string) => {
    const remaining = customPhotos.filter((p) => p.id !== id);
    setCustomPhotos(remaining);
    persistPhotosLocally(remaining);
    setLightboxIndex(null);
    await fetch(`/api/game-hub/photos?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    }).catch(() => {});
  };

  const handleLogout = async () => {
    await fetch("/api/game-hub/auth", { method: "DELETE" });
    router.refresh();
  };

  const activeScript =
    SOL_SANTOS_LUAU_SCRIPTS.find((s) => s.id === activeScriptId) ||
    SOL_SANTOS_LUAU_SCRIPTS[0];

  const filteredFiles =
    fileGroupFilter === "all"
      ? SOL_SANTOS_FILES
      : SOL_SANTOS_FILES.filter((f) => f.group === fileGroupFilter);

  const activeLightboxPhoto =
    lightboxIndex !== null ? filteredPhotos[lightboxIndex] || null : null;

  // Theme tokens (explicitly scoped so site light/dark overrides never clash)
  const bgPage = darkUi ? "bg-zinc-950 text-zinc-100" : "bg-[#F6F5F2] text-zinc-900";
  const bgHeader = darkUi
    ? "bg-zinc-950/90 border-zinc-800/80"
    : "bg-white/90 border-zinc-200";
  const bgCard = darkUi
    ? "bg-zinc-900/80 border-zinc-800"
    : "bg-white border-zinc-200/90 shadow-sm";
  const bgSubtle = darkUi
    ? "bg-zinc-950/70 border-zinc-800"
    : "bg-zinc-50 border-zinc-200";
  const inputCls = darkUi
    ? "bg-zinc-950 border-zinc-700 text-zinc-100 placeholder:text-zinc-500 focus:border-amber-400"
    : "bg-white border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:border-amber-500";
  const mutedText = darkUi ? "text-zinc-400" : "text-zinc-600";

  return (
    <div
      dir="rtl"
      data-gh-theme={darkUi ? "dark" : "light"}
      className={`gh-scope min-h-screen w-full transition-colors ${bgPage}`}
    >
      {/* Sticky Minimal Top Bar */}
      <header className={`sticky top-0 z-30 border-b backdrop-blur-md ${bgHeader}`}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/35 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-sm sm:text-base tracking-tight">
                  Sol Santos — فضای پروژه بازی
                </span>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-400 border border-amber-400/30">
                  {SOL_SANTOS_OVERVIEW.chatTag}
                </span>
              </div>
              <div className={`flex items-center gap-2 text-[11px] mt-0.5 ${mutedText}`}>
                <span className="inline-flex items-center gap-1">
                  {storageMode === "cloud" ? (
                    <>
                      <Cloud className="w-3 h-3 text-emerald-400" />
                      <span>ذخیره ابری فعال (همگام موبایل و کامپیوتر)</span>
                    </>
                  ) : storageMode === "local" ? (
                    <>
                      <HardDrive className="w-3 h-3 text-amber-400" />
                      <span>ذخیره محلی + مرورگر</span>
                    </>
                  ) : (
                    <>
                      <HardDrive className="w-3 h-3 text-sky-400" />
                      <span>ذخیره روی مرورگر (+ خروجی/کپی سریع)</span>
                    </>
                  )}
                </span>
                <span>•</span>
                <span>۲۹,۲۱۷ پارت</span>
                <span className="hidden sm:inline">•</span>
                <span className="hidden sm:inline">{allPhotos.length} تصویر</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openNewPromptForm()}
              className="gh-accent-btn inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>افزودن پرامپت</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              title="تغییر تم"
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${bgCard}`}
            >
              {darkUi ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-zinc-700" />
              )}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title="قفل و خروج"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs transition-colors cursor-pointer hover:border-rose-500/40 ${bgCard}`}
            >
              <LogOut className="w-3.5 h-3.5 text-rose-400" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>

        {/* Simple 4-Tab Bar */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-2.5">
          <nav className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: "prompts" as const, label: "پرامپت‌ها", icon: Sparkles, count: todoCount },
              { id: "gallery" as const, label: "عکس‌های بازی", icon: ImageIcon, count: allPhotos.length },
              { id: "specs" as const, label: "مشخصات بازی", icon: FileText, count: 12 },
              { id: "code" as const, label: "کدهای Luau و بیلد", icon: Code2, count: SOL_SANTOS_LUAU_SCRIPTS.length },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer border ${
                    active
                      ? "bg-amber-400/15 border-amber-400/40 text-amber-400"
                      : darkUi
                      ? "border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
                      : "border-transparent text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md ${
                      active
                        ? "bg-amber-400/20 text-amber-300"
                        : darkUi
                        ? "bg-zinc-800 text-zinc-400"
                        : "bg-zinc-200 text-zinc-700"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* ================= TAB 1: PROMPTS ================= */}
        {activeTab === "prompts" && (
          <section className="space-y-5">
            {/* Add / Edit Prompt Form */}
            {showAddForm && (
              <form
                onSubmit={handleSavePrompt}
                className={`rounded-2xl border p-5 space-y-4 ${bgCard}`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold flex items-center gap-2">
                    <Plus className="w-4 h-4 text-amber-400" />
                    <span>{editingId ? "ویرایش پرامپت" : "افزودن پرامپت جدید"}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      resetPromptForm();
                      setShowAddForm(false);
                    }}
                    className={`p-1.5 rounded-lg hover:bg-zinc-800/40 cursor-pointer ${mutedText}`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {formError && (
                  <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs gh-danger-text">
                    {formError}
                  </div>
                )}

                {formRelatedImage && (
                  <div className={`flex items-center justify-between gap-3 rounded-xl border p-2.5 ${bgSubtle}`}>
                    <div className="flex items-center gap-3">
                      <img
                        src={formRelatedImage}
                        alt="تصویر مرتبط"
                        className="w-16 h-10 object-cover rounded-lg border border-zinc-700"
                      />
                      <span className={`text-xs ${mutedText}`}>
                        این پرامپت به این تصویر از بازی متصل است
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFormRelatedImage("")}
                      className="text-xs text-rose-400 hover:underline px-2 cursor-pointer"
                    >
                      حذف اتصال
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <span className={`block text-[11px] mb-1.5 ${mutedText}`}>عنوان پرامپت *</span>
                    <input
                      type="text"
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      placeholder="مثلاً: اضافه کردن پل جدید یا ویرایش نور شب..."
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none ${inputCls}`}
                      required
                    />
                  </div>

                  <div>
                    <span className={`block text-[11px] mb-1.5 ${mutedText}`}>منطقه مرتبط</span>
                    <select
                      value={formDistrict}
                      onChange={(e) => setFormDistrict(e.target.value)}
                      className={`w-full rounded-xl border px-3 py-2.5 text-xs focus:outline-none ${inputCls}`}
                    >
                      {DISTRICT_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className={`block text-[11px] mb-1.5 ${mutedText}`}>بخش</span>
                      <select
                        value={formCategory}
                        onChange={(e) =>
                          setFormCategory(e.target.value as GamePromptItem["category"])
                        }
                        className={`w-full rounded-xl border px-2.5 py-2.5 text-xs focus:outline-none ${inputCls}`}
                      >
                        {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <span className={`block text-[11px] mb-1.5 ${mutedText}`}>اولویت</span>
                      <select
                        value={formPriority}
                        onChange={(e) =>
                          setFormPriority(e.target.value as GamePromptItem["priority"])
                        }
                        className={`w-full rounded-xl border px-2.5 py-2.5 text-xs focus:outline-none ${inputCls}`}
                      >
                        <option value="normal">عادی</option>
                        <option value="high">مهم</option>
                        <option value="urgent">فوری</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <span className={`block text-[11px] mb-1.5 ${mutedText}`}>
                    متن کامل پرامپت (هر ایده‌ای که وقتی آمدی خانه در چت 01- اجرا می‌کنی) *
                  </span>
                  <textarea
                    rows={5}
                    value={formContent}
                    onChange={(e) => setFormContent(e.target.value)}
                    placeholder="پرامپت کامل یا جزئیات تغییر مورد نظر را اینجا بنویس..."
                    dir="auto"
                    className={`w-full rounded-xl border px-3.5 py-3 text-sm leading-relaxed focus:outline-none resize-y ${inputCls}`}
                    required
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      resetPromptForm();
                      setShowAddForm(false);
                    }}
                    className={`rounded-xl border px-4 py-2 text-xs font-medium cursor-pointer ${bgSubtle}`}
                  >
                    انصراف
                  </button>
                  <button
                    type="submit"
                    disabled={savingPrompt}
                    className="gh-accent-btn inline-flex items-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 px-5 py-2 text-xs font-bold cursor-pointer"
                  >
                    {savingPrompt && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{editingId ? "ذخیره تغییرات" : "ذخیره پرامپت"}</span>
                  </button>
                </div>
              </form>
            )}

            {/* Prompt Controls & Search Bar */}
            <div className={`rounded-2xl border p-3.5 flex flex-wrap items-center justify-between gap-3 ${bgCard}`}>
              <div className="flex items-center gap-1.5 flex-wrap">
                {[
                  { id: "all" as const, label: `همه (${prompts.length})` },
                  { id: "todo" as const, label: `در انتظار (${todoCount})` },
                  { id: "done" as const, label: `انجام شده (${prompts.length - todoCount})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setPromptFilter(f.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      promptFilter === f.id
                        ? "bg-amber-400/20 text-amber-400 border border-amber-400/30"
                        : darkUi
                        ? "text-zinc-400 hover:bg-zinc-800"
                        : "text-zinc-600 hover:bg-zinc-100"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end flex-wrap">
                <div className="relative flex-1 sm:w-56">
                  <Search className="w-3.5 h-3.5 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={promptSearch}
                    onChange={(e) => setPromptSearch(e.target.value)}
                    placeholder="جستجو در پرامپت‌ها..."
                    className={`w-full rounded-xl border pr-9 pl-3 py-1.5 text-xs focus:outline-none ${inputCls}`}
                  />
                </div>

                {todoCount > 0 && (
                  <button
                    type="button"
                    onClick={handleCopyAllPending}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors hover:border-amber-400/40 ${bgSubtle}`}
                  >
                    {copiedKey === "copy-all-pending" ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="gh-success-text">کپی شد</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-amber-400" />
                        <span>کپی در انتظارها</span>
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleExportJson}
                  title="دانلود فایل بکاپ JSON"
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs cursor-pointer hover:border-amber-400/40 ${bgSubtle}`}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">بکاپ</span>
                </button>

                <input
                  ref={importInputRef}
                  type="file"
                  accept="application/json"
                  onChange={handleImportJson}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  title="بازیابی پرامپت‌ها از فایل JSON"
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs cursor-pointer hover:border-amber-400/40 ${bgSubtle}`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">بازیابی</span>
                </button>
              </div>
            </div>

            {/* Prompts List */}
            {filteredPrompts.length === 0 ? (
              <div className={`rounded-2xl border p-10 text-center space-y-3 ${bgCard}`}>
                <Sparkles className="w-8 h-8 text-amber-400/70 mx-auto" />
                <div className="text-sm font-semibold">پرامپتی در این بخش نیست</div>
                <span className={`block text-xs ${mutedText}`}>
                  روی دکمه «افزودن پرامپت» بزن تا ایده‌ها و دستوراتت برای زمان برگشت به خانه ذخیره شوند.
                </span>
                <button
                  type="button"
                  onClick={() => openNewPromptForm()}
                  className="gh-accent-btn inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 px-4 py-2 text-xs font-bold cursor-pointer mt-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>ساخت اولین پرامپت</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredPrompts.map((item) => {
                  const pr = PRIORITY_LABELS[item.priority] || PRIORITY_LABELS.normal;
                  const isDone = item.status === "done";
                  return (
                    <article
                      key={item.id}
                      className={`rounded-2xl border p-4 sm:p-5 transition-all ${bgCard} ${
                        isDone ? "opacity-70" : ""
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(item)}
                            title={isDone ? "برگشت به در انتظار" : "علامت انجام شده"}
                            className="mt-0.5 shrink-0 cursor-pointer text-zinc-400 hover:text-emerald-400 transition-colors"
                          >
                            {isDone ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                            ) : (
                              <Circle className="w-5 h-5" />
                            )}
                          </button>
                          <div className="min-w-0">
                            <div
                              className={`text-sm sm:text-base font-bold leading-snug ${
                                isDone ? "line-through opacity-75" : ""
                              }`}
                            >
                              {item.title}
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap mt-2">
                              <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-400 border border-sky-500/20">
                                <MapPin className="w-3 h-3" />
                                {item.district}
                              </span>
                              <span className="text-[11px] px-2 py-0.5 rounded-md bg-violet-500/10 text-violet-400 border border-violet-500/20">
                                {CATEGORY_LABELS[item.category]}
                              </span>
                              <span className={`text-[11px] px-2 py-0.5 rounded-md border ${pr.cls}`}>
                                {pr.label}
                              </span>
                              <span className={`text-[10px] font-mono ${mutedText}`}>
                                {new Date(item.createdAt).toLocaleDateString("fa-IR")}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => copyText(item.content, item.id)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors hover:border-amber-400/50 ${bgSubtle}`}
                          >
                            {copiedKey === item.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                <span className="gh-success-text hidden sm:inline">کپی شد</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">کپی</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => startEditPrompt(item)}
                            title="ویرایش"
                            className={`p-1.5 rounded-lg border cursor-pointer hover:border-amber-400/50 ${bgSubtle}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>

                          {confirmDeleteId === item.id ? (
                            <button
                              type="button"
                              onClick={() => handleDeletePrompt(item.id)}
                              className="rounded-lg bg-rose-500/20 border border-rose-500/40 px-2.5 py-1.5 text-[11px] font-bold gh-danger-text cursor-pointer"
                            >
                              تایید حذف؟
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              title="حذف"
                              className={`p-1.5 rounded-lg border cursor-pointer hover:border-rose-500/40 ${bgSubtle}`}
                            >
                              <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div
                        dir="auto"
                        className={`mt-3.5 rounded-xl border p-3.5 text-xs sm:text-sm leading-7 whitespace-pre-wrap ${bgSubtle}`}
                      >
                        {item.content}
                      </div>

                      {item.relatedImage && (
                        <div className="mt-3 flex items-center gap-2.5">
                          <img
                            src={item.relatedImage}
                            alt="تصویر پیوست"
                            className="w-24 h-14 object-cover rounded-lg border border-zinc-700 cursor-pointer"
                            onClick={() => {
                              const idx = allPhotos.findIndex((p) => p.src === item.relatedImage);
                              if (idx >= 0) {
                                setGalleryCategory("all");
                                setActiveTab("gallery");
                                setLightboxIndex(idx);
                              }
                            }}
                          />
                          <span className={`text-[11px] ${mutedText}`}>
                            تصویر مرتبط از گالری (برای بزرگنمایی کلیک کن)
                          </span>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* ================= TAB 2: GALLERY ================= */}
        {activeTab === "gallery" && (
          <section className="space-y-5">
            {/* Gallery Filter Bar + Upload Button */}
            <div className={`rounded-2xl border p-3.5 flex flex-wrap items-center justify-between gap-3 ${bgCard}`}>
              <div className="flex items-center gap-1.5 flex-wrap">
                {GALLERY_FILTERS.map((cat) => {
                  const count =
                    cat.id === "all"
                      ? allPhotos.length
                      : allPhotos.filter((p) => p.category === cat.id).length;
                  const active = galleryCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setGalleryCategory(cat.id);
                        setLightboxIndex(null);
                      }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? "bg-amber-400/20 text-amber-400 border border-amber-400/30"
                          : darkUi
                          ? "text-zinc-400 hover:bg-zinc-800"
                          : "text-zinc-600 hover:bg-zinc-100"
                      }`}
                    >
                      {cat.label} ({count})
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setShowUploadModal(true)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold cursor-pointer hover:border-amber-400/50 ${bgSubtle}`}
              >
                <Upload className="w-3.5 h-3.5 text-amber-400" />
                <span>افزودن عکس جدید</span>
              </button>
            </div>

            {/* Gallery Grid */}
            {filteredPhotos.length === 0 ? (
              <div className={`rounded-2xl border p-10 text-center space-y-2 ${bgCard}`}>
                <ImageIcon className="w-8 h-8 text-zinc-500 mx-auto" />
                <div className="text-sm font-semibold">هنوز عکسی در این دسته نیست</div>
                <span className={`block text-xs ${mutedText}`}>
                  می‌توانی با دکمه «افزودن عکس جدید» اسکرین‌شات یا رفرنس جدید آپلود کنی.
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredPhotos.map((img, idx) => (
                  <div
                    key={img.id}
                    className={`group rounded-2xl border overflow-hidden flex flex-col transition-all hover:border-amber-400/40 ${bgCard}`}
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxIndex(idx)}
                      className="relative aspect-video w-full overflow-hidden bg-zinc-950 cursor-pointer block"
                    >
                      <img
                        src={img.src}
                        alt={img.title}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span className="absolute top-2.5 right-2.5 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-zinc-950/80 text-amber-300 border border-amber-400/30 backdrop-blur-sm">
                        {img.tag}
                      </span>
                    </button>

                    <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <div className="text-xs sm:text-sm font-bold leading-snug">
                          {img.title}
                        </div>
                        <span className={`block text-[11px] leading-5 mt-1.5 ${mutedText}`}>
                          {img.caption}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-800/40">
                        <span className="text-[11px] text-sky-400 flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {img.district}
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            openNewPromptForm({
                              district: img.district,
                              image: img.src,
                              title: `ویرایش ${img.title}`,
                            })
                          }
                          className="text-[11px] font-semibold text-amber-400 hover:underline cursor-pointer"
                        >
                          + پرامپت برای این عکس
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ================= TAB 3: GAME SPECS ================= */}
        {activeTab === "specs" && (
          <section className="space-y-6">
            {/* Project Overview Card */}
            <div className={`rounded-2xl border p-5 space-y-4 ${bgCard}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-base sm:text-lg font-bold">
                    {SOL_SANTOS_OVERVIEW.projectName} — {SOL_SANTOS_OVERVIEW.status}
                  </div>
                  <span className={`block text-xs mt-1 ${mutedText}`}>
                    {SOL_SANTOS_OVERVIEW.style}
                  </span>
                </div>
                <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  Audit 100% Passed
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {SOL_SANTOS_OVERVIEW.metrics.map((m) => (
                  <div key={m.label} className={`rounded-xl border p-3 ${bgSubtle}`}>
                    <span className={`block text-[11px] ${mutedText}`}>{m.label}</span>
                    <div className="text-base font-extrabold font-mono text-amber-400 mt-1">
                      {m.value}
                    </div>
                    <span className={`block text-[10px] mt-0.5 ${mutedText}`}>{m.sub}</span>
                  </div>
                ))}
              </div>

              {/* Latest Fixes */}
              <div className={`rounded-xl border p-4 space-y-2 ${bgSubtle}`}>
                <div className="text-xs font-bold text-emerald-400">
                  آخرین اصلاحات انجام‌شده در چت 01- ({SOL_SANTOS_OVERVIEW.lastUpdated}):
                </div>
                <ul className="space-y-1.5 text-xs leading-6 list-disc pr-4">
                  {SOL_SANTOS_OVERVIEW.recentFixes.map((fix, i) => (
                    <li key={i}>{fix}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* In-Game Controls */}
            <div className={`rounded-2xl border p-5 space-y-3 ${bgCard}`}>
              <div className="text-sm font-bold">کنترل‌های داخل بازی (Play Mode / Roblox Studio)</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SOL_SANTOS_CONTROLS.map((ctrl) => (
                  <div key={ctrl.key} className={`rounded-xl border p-3.5 flex items-start gap-3 ${bgSubtle}`}>
                    <span className="shrink-0 w-9 h-9 rounded-lg bg-amber-400/15 border border-amber-400/30 text-amber-400 font-mono font-bold text-xs flex items-center justify-center">
                      {ctrl.key}
                    </span>
                    <div>
                      <div className="text-xs font-bold">{ctrl.title}</div>
                      <span className={`block text-[11px] leading-5 mt-1 ${mutedText}`}>
                        {ctrl.desc}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 12 Districts Table/Grid */}
            <div className={`rounded-2xl border p-5 space-y-4 ${bgCard}`}>
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="text-sm font-bold">نقشه و مختصات هر ۱۲ منطقه Sol Santos</div>
                <span className={`text-[11px] ${mutedText}`}>
                  مختصات دقیق برای ارجاع سریع هنگام نوشتن پرامپت
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {SOL_SANTOS_DISTRICTS.map((d) => (
                  <div key={d.id} className={`rounded-xl border p-3.5 space-y-2 ${bgSubtle}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: d.accent }}
                        />
                        <div>
                          <div className="text-xs sm:text-sm font-bold">{d.nameFa}</div>
                          <span className={`block text-[10px] font-mono ${mutedText}`}>
                            {d.name}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          copyText(`${d.name} | Spawn: (${d.spawn}) | ${d.bounds}`, `dist-${d.id}`)
                        }
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-mono cursor-pointer ${bgCard}`}
                      >
                        {copiedKey === `dist-${d.id}` ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>کپی مختصات</span>
                      </button>
                    </div>

                    <span className={`block text-[11px] leading-5 ${mutedText}`}>
                      {d.highlights}
                    </span>

                    <div className="flex items-center justify-between gap-2 flex-wrap text-[10px] font-mono pt-1.5 border-t border-zinc-800/40 text-amber-400/90">
                      <span>Spawn: ({d.spawn})</span>
                      <span>{d.bounds}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Project Files Architecture */}
            <div className={`rounded-2xl border p-5 space-y-4 ${bgCard}`}>
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="text-sm font-bold flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-amber-400" />
                  <span>ساختار فایل‌های پروژه ({SOL_SANTOS_FILES.length} فایل)</span>
                </div>
                <div className="flex items-center gap-1 flex-wrap">
                  {[
                    { id: "all" as const, label: "همه" },
                    { id: "compiler" as const, label: "بیلد و تست" },
                    { id: "core" as const, label: "هسته" },
                    { id: "builders" as const, label: "بیلدرهای شهر" },
                    { id: "luau" as const, label: "اسکریپت‌های Luau" },
                  ].map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setFileGroupFilter(g.id)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] cursor-pointer ${
                        fileGroupFilter === g.id
                          ? "bg-amber-400/20 text-amber-400"
                          : mutedText
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className={`border-b ${darkUi ? "border-zinc-800" : "border-zinc-200"}`}>
                      <th className="py-2.5 px-3 text-right font-semibold">مسیر فایل</th>
                      <th className="py-2.5 px-3 text-center font-semibold">خطوط</th>
                      <th className="py-2.5 px-3 text-center font-semibold">حجم</th>
                      <th className="py-2.5 px-3 text-right font-semibold">وظیفه دقیق</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${darkUi ? "divide-zinc-800/70" : "divide-zinc-200"}`}>
                    {filteredFiles.map((f) => (
                      <tr key={f.path}>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-amber-400 whitespace-nowrap" dir="ltr">
                          {f.path}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono whitespace-nowrap">
                          {f.lines}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono whitespace-nowrap">
                          {f.size}
                        </td>
                        <td className={`py-2.5 px-3 leading-5 ${mutedText}`}>{f.role}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* ================= TAB 4: LUAU CODE & BUILD COMMANDS ================= */}
        {activeTab === "code" && (
          <section className="space-y-6">
            {/* Quick Build & Studio Commands */}
            <div className={`rounded-2xl border p-5 space-y-3 ${bgCard}`}>
              <div className="text-sm font-bold flex items-center gap-2">
                <Terminal className="w-4 h-4 text-amber-400" />
                <span>دستورات سریع بیلد، تست و Command Bar روبلوکس</span>
              </div>

              <div className="space-y-2.5">
                {SOL_SANTOS_COMMANDS.map((cmd) => (
                  <div
                    key={cmd.id}
                    className={`rounded-xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${bgSubtle}`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-400">
                          {cmd.env}
                        </span>
                        <span className="text-xs font-medium">{cmd.label}</span>
                      </div>
                      <code className="block text-[11px] sm:text-xs text-amber-300 bg-zinc-950 rounded-lg px-3 py-2 overflow-x-auto">
                        {cmd.command}
                      </code>
                    </div>

                    <button
                      type="button"
                      onClick={() => copyText(cmd.command, cmd.id)}
                      className={`shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer hover:border-amber-400/50 ${bgCard}`}
                    >
                      {copiedKey === cmd.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="gh-success-text">کپی شد</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>کپی</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Luau Script Viewer */}
            <div className={`rounded-2xl border p-5 space-y-4 ${bgCard}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm font-bold flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-amber-400" />
                  <span>اسکریپت‌های کامل Luau داخل پروژه ({SOL_SANTOS_LUAU_SCRIPTS.length} فایل)</span>
                </div>

                {activeScript && (
                  <button
                    type="button"
                    onClick={() => copyText(activeScript.code, `luau-${activeScript.id}`)}
                    className="gh-accent-btn inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 px-3.5 py-2 text-xs font-bold cursor-pointer"
                  >
                    {copiedKey === `luau-${activeScript.id}` ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>کل کد کپی شد</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>کپی کل این فایل</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Script Selector Pills */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {SOL_SANTOS_LUAU_SCRIPTS.map((s) => {
                  const selected = s.id === activeScript?.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setActiveScriptId(s.id)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-mono cursor-pointer transition-colors ${
                        selected
                          ? "bg-amber-400/15 border-amber-400/40 text-amber-400 font-bold"
                          : darkUi
                          ? "border-zinc-800 text-zinc-400 hover:text-zinc-200"
                          : "border-zinc-200 text-zinc-600 hover:text-zinc-900"
                      }`}
                    >
                      {s.filename}
                    </button>
                  );
                })}
              </div>

              {activeScript && (
                <div className="space-y-3">
                  <div className={`rounded-xl border p-3.5 flex flex-wrap items-center justify-between gap-2 ${bgSubtle}`}>
                    <div>
                      <div className="text-xs font-mono text-amber-400" dir="ltr">
                        {activeScript.pathLabel}
                      </div>
                      <span className={`block text-xs mt-1 ${mutedText}`}>
                        {activeScript.summary}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] font-mono">
                      <span className="px-2 py-0.5 rounded bg-violet-500/15 text-violet-400">
                        {activeScript.service}
                      </span>
                      <span className={mutedText}>{activeScript.lines} خط</span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-zinc-800 bg-[#0B0D12] text-zinc-200 overflow-hidden">
                    <pre className="p-4 text-[11.5px] leading-6 overflow-x-auto max-h-[540px] overflow-y-auto">
                      <code>{activeScript.code}</code>
                    </pre>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      {/* ================= UPLOAD PHOTO MODAL ================= */}
      {showUploadModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowUploadModal(false)}
        >
          <form
            onSubmit={handleUploadPhoto}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md rounded-2xl border p-5 space-y-4 ${
              darkUi ? "bg-zinc-900 border-zinc-800 text-zinc-100" : "bg-white border-zinc-200 text-zinc-900"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold flex items-center gap-2">
                <Upload className="w-4 h-4 text-amber-400" />
                <span>افزودن عکس جدید به گالری بازی</span>
              </span>
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="p-1 text-zinc-400 hover:text-zinc-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {uploadError && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs gh-danger-text">
                {uploadError}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <span className={`block text-[11px] mb-1.5 ${mutedText}`}>انتخاب تصویر (JPG / PNG / WEBP — حداکثر ۸ مگابایت) *</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  required
                  className={`w-full rounded-xl border px-3 py-2 text-xs ${inputCls}`}
                />
              </div>

              <div>
                <span className={`block text-[11px] mb-1.5 ${mutedText}`}>عنوان عکس</span>
                <input
                  type="text"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder="مثلاً: ایده طراحی ساختمان جدید..."
                  className={`w-full rounded-xl border px-3 py-2 text-xs focus:outline-none ${inputCls}`}
                />
              </div>

              <div>
                <span className={`block text-[11px] mb-1.5 ${mutedText}`}>منطقه مرتبط</span>
                <select
                  value={uploadDistrict}
                  onChange={(e) => setUploadDistrict(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-2 text-xs focus:outline-none ${inputCls}`}
                >
                  {DISTRICT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className={`block text-[11px] mb-1.5 ${mutedText}`}>توضیح کوتاه</span>
                <textarea
                  rows={3}
                  value={uploadCaption}
                  onChange={(e) => setUploadCaption(e.target.value)}
                  placeholder="یادداشت کوتاه درباره این عکس..."
                  className={`w-full rounded-xl border px-3 py-2 text-xs focus:outline-none ${inputCls}`}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className={`rounded-xl border px-4 py-2 text-xs cursor-pointer ${bgSubtle}`}
              >
                انصراف
              </button>
              <button
                type="submit"
                disabled={uploadingPhoto}
                className="gh-accent-btn inline-flex items-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 px-4 py-2 text-xs font-bold cursor-pointer"
              >
                {uploadingPhoto && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>آپلود و ذخیره</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ================= FULL-SCREEN IMAGE LIGHTBOX ================= */}
      {activeLightboxPhoto && lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6"
          onClick={() => setLightboxIndex(null)}
        >
          {/* Top Bar */}
          <div
            className="flex items-center justify-between gap-3 text-white max-w-6xl w-full mx-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-xs font-mono text-zinc-400">
              {lightboxIndex + 1} / {filteredPhotos.length} • {activeLightboxPhoto.district}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  openNewPromptForm({
                    district: activeLightboxPhoto.district,
                    image: activeLightboxPhoto.src,
                    title: `ویرایش ${activeLightboxPhoto.title}`,
                  })
                }
                className="gh-accent-btn inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 px-3 py-1.5 text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>ساخت پرامپت برای این عکس</span>
              </button>

              {activeLightboxPhoto.isCustom && (
                <button
                  type="button"
                  onClick={() => handleDeleteCustomPhoto(activeLightboxPhoto.id)}
                  className="inline-flex items-center gap-1 rounded-xl bg-rose-500/20 border border-rose-500/40 px-3 py-1.5 text-xs gh-danger-text cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                className="p-2 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-200 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Center Image + Prev/Next */}
          <div
            className="relative flex-1 flex items-center justify-center my-4 max-w-6xl w-full mx-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() =>
                setLightboxIndex((i) =>
                  i === null ? null : (i - 1 + filteredPhotos.length) % filteredPhotos.length
                )
              }
              className="absolute right-0 sm:right-2 z-10 p-2.5 rounded-full bg-zinc-900/80 border border-zinc-700 text-white hover:bg-zinc-800 cursor-pointer"
              aria-label="عکس قبلی"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <img
              src={activeLightboxPhoto.src}
              alt={activeLightboxPhoto.title}
              className="max-h-[72vh] max-w-[88vw] sm:max-w-[80vw] object-contain rounded-xl border border-zinc-800 shadow-2xl"
            />

            <button
              type="button"
              onClick={() =>
                setLightboxIndex((i) => (i === null ? null : (i + 1) % filteredPhotos.length))
              }
              className="absolute left-0 sm:left-2 z-10 p-2.5 rounded-full bg-zinc-900/80 border border-zinc-700 text-white hover:bg-zinc-800 cursor-pointer"
              aria-label="عکس بعدی"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          </div>

          {/* Bottom Caption */}
          <div
            className="gh-lightbox-text max-w-3xl w-full mx-auto text-center text-white space-y-1"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-sm font-bold">{activeLightboxPhoto.title}</div>
            <span className="block text-xs opacity-80 leading-5">
              {activeLightboxPhoto.caption}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
