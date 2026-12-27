import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  getHideSession,
  loadHideGalleryState,
  mergeGalleryItems,
  saveHideGalleryState,
  uploadHideGalleryImage,
  type HideGalleryCustomItem,
} from "@/lib/hide-access";
import type { HideGalleryCategory, HideTimeOfDay } from "@/lib/hide-gallery-data";

export const dynamic = "force-dynamic";

const VALID_CATEGORIES = new Set<HideGalleryCategory>([
  "npcs",
  "vehicles",
  "city-life",
  "landmarks",
]);
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX_BYTES = 8 * 1024 * 1024; // 8 MB

async function requireEditor() {
  const session = await getHideSession();
  if (!session) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  if (!session.canEdit) {
    return {
      error: NextResponse.json(
        { error: "شما دسترسی ویور (فقط مشاهده) دارید و مجاز به ویرایش نیستید." },
        { status: 403 }
      ),
    };
  }
  return { session };
}

export async function PATCH(req: NextRequest) {
  const guard = await requireEditor();
  if (guard.error) return guard.error;

  try {
    const body = await req.json();
    const id = typeof body?.id === "string" ? body.id.trim() : "";
    if (!id) {
      return NextResponse.json({ error: "شناسه تصویر مشخص نیست." }, { status: 400 });
    }

    const { state } = await loadHideGalleryState();
    const prev = state.overrides[id] || {
      updatedAt: new Date().toISOString(),
      updatedBy: guard.session.label,
    };

    const next = { ...prev };
    if (typeof body?.titleFa === "string" && body.titleFa.trim()) {
      next.titleFa = body.titleFa.trim().slice(0, 140);
    }
    if (typeof body?.titleEn === "string" && body.titleEn.trim()) {
      next.titleEn = body.titleEn.trim().slice(0, 140);
    }
    if (typeof body?.tag === "string" && body.tag.trim()) {
      next.tag = body.tag.trim().slice(0, 40);
    }
    if (VALID_CATEGORIES.has(body?.category)) {
      next.category = body.category as HideGalleryCategory;
    }
    if (body?.time === "day" || body?.time === "night") {
      next.time = body.time as HideTimeOfDay;
    }
    if (typeof body?.hidden === "boolean") {
      next.hidden = body.hidden;
    }
    next.updatedAt = new Date().toISOString();
    next.updatedBy = guard.session.label;

    state.overrides[id] = next;
    const saveRes = await saveHideGalleryState(state);

    return NextResponse.json({
      items: mergeGalleryItems(state, true),
      storageMode: saveRes.storageMode,
    });
  } catch {
    return NextResponse.json({ error: "خطا در ذخیره تغییرات تصویر." }, { status: 400 });
  }
}

export async function POST(req: NextRequest) {
  const guard = await requireEditor();
  if (guard.error) return guard.error;

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const titleFa = String(formData.get("titleFa") || "").trim();
    const titleEn = String(formData.get("titleEn") || "").trim();
    const tag = String(formData.get("tag") || "آپلود جدید").trim();
    const rawCat = String(formData.get("category") || "landmarks").trim() as HideGalleryCategory;
    const rawTime = String(formData.get("time") || "day").trim();

    if (!file) {
      return NextResponse.json({ error: "فایل تصویر انتخاب نشده است." }, { status: 400 });
    }
    if (!ALLOWED_MIME.has(file.type)) {
      return NextResponse.json(
        { error: "فقط فرمت‌های JPG، PNG، WEBP یا GIF مجاز است." },
        { status: 400 }
      );
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "حجم فایل نباید بیشتر از ۸ مگابایت باشد." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const uploaded = await uploadHideGalleryImage(buffer, file.name, file.type);
    if (!uploaded.url) {
      return NextResponse.json(
        { error: uploaded.error || "خطا در آپلود تصویر." },
        { status: 500 }
      );
    }

    const category: HideGalleryCategory = VALID_CATEGORIES.has(rawCat) ? rawCat : "landmarks";
    const time: HideTimeOfDay = rawTime === "night" ? "night" : "day";
    const fallbackName = file.name.replace(/\.[^.]+$/, "");

    const newItem: HideGalleryCustomItem = {
      id: `custom-${Date.now()}-${crypto.randomBytes(2).toString("hex")}`,
      src: uploaded.url,
      category,
      time,
      titleFa: (titleFa || fallbackName).slice(0, 140),
      titleEn: (titleEn || fallbackName).slice(0, 140),
      tag: (tag || "آپلود جدید").slice(0, 40),
      isCustom: true,
      createdAt: new Date().toISOString(),
      createdBy: guard.session.label,
    };

    const { state } = await loadHideGalleryState();
    state.customItems = [newItem, ...state.customItems];
    const saveRes = await saveHideGalleryState(state);

    return NextResponse.json(
      {
        item: newItem,
        items: mergeGalleryItems(state, true),
        storageMode: saveRes.storageMode,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "خطا در افزودن تصویر جدید." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const guard = await requireEditor();
  if (guard.error) return guard.error;

  try {
    const { searchParams } = new URL(req.url);
    const id = (searchParams.get("id") || "").trim();
    if (!id) {
      return NextResponse.json({ error: "شناسه تصویر مشخص نیست." }, { status: 400 });
    }

    const { state } = await loadHideGalleryState();
    state.customItems = state.customItems.filter((item) => item.id !== id);
    delete state.overrides[id];
    const saveRes = await saveHideGalleryState(state);

    return NextResponse.json({
      items: mergeGalleryItems(state, true),
      storageMode: saveRes.storageMode,
    });
  } catch {
    return NextResponse.json({ error: "خطا در حذف تصویر." }, { status: 400 });
  }
}
