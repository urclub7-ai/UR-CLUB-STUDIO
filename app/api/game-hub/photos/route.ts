import { NextRequest, NextResponse } from "next/server";
import { isGameHubAuthenticated } from "@/lib/game-hub-auth";
import {
  loadCustomPhotos,
  saveCustomPhotos,
  uploadGameHubImage,
} from "@/lib/game-hub-storage";
import type { GalleryImageItem } from "@/lib/game-hub-data";

export const dynamic = "force-dynamic";

const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const MAX_BYTES = 8 * 1024 * 1024; // 8 MB

export async function GET() {
  const ok = await isGameHubAuthenticated();
  if (!ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { photos, storageMode } = await loadCustomPhotos();
  return NextResponse.json({ photos, storageMode });
}

export async function POST(req: NextRequest) {
  const ok = await isGameHubAuthenticated();
  if (!ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const title = String(formData.get("title") || "").trim();
    const caption = String(formData.get("caption") || "").trim();
    const district = String(formData.get("district") || "کل نقشه").trim();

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
        { error: "حجم عکس نباید بیشتر از ۸ مگابایت باشد." },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const uploaded = await uploadGameHubImage(buffer, file.name, file.type);

    if (!uploaded.url) {
      return NextResponse.json(
        { error: uploaded.error || "خطا در آپلود عکس" },
        { status: 500 }
      );
    }

    const { photos } = await loadCustomPhotos();
    const newPhoto: GalleryImageItem = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      src: uploaded.url,
      title: (title || file.name.replace(/\.[^.]+$/, "")).slice(0, 120),
      caption: caption.slice(0, 600) || "تصویر اضافه‌شده به گالری پروژه Sol Santos",
      district: district.slice(0, 60),
      category: "custom",
      tag: "آپلود من",
      isCustom: true,
      createdAt: new Date().toISOString(),
    };

    const updated = [newPhoto, ...photos];
    const { storageMode } = await saveCustomPhotos(updated);

    return NextResponse.json({ photo: newPhoto, photos: updated, storageMode }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "خطا در ثبت تصویر" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const ok = await isGameHubAuthenticated();
  if (!ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = (searchParams.get("id") || "").trim();
    if (!id) {
      return NextResponse.json({ error: "شناسه تصویر مشخص نیست." }, { status: 400 });
    }

    const { photos } = await loadCustomPhotos();
    const updated = photos.filter((p) => p.id !== id);
    const { storageMode } = await saveCustomPhotos(updated);

    return NextResponse.json({ photos: updated, storageMode });
  } catch {
    return NextResponse.json({ error: "خطا در حذف تصویر" }, { status: 500 });
  }
}
