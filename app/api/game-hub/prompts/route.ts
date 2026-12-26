import { NextRequest, NextResponse } from "next/server";
import { isGameHubAuthenticated } from "@/lib/game-hub-auth";
import { loadGamePrompts, saveGamePrompts } from "@/lib/game-hub-storage";
import type { GamePromptItem } from "@/lib/game-hub-data";

export const dynamic = "force-dynamic";

const ALLOWED_CATEGORIES = new Set([
  "map",
  "lighting",
  "gameplay",
  "luau",
  "ui",
  "optimization",
  "idea",
]);
const ALLOWED_PRIORITIES = new Set(["normal", "high", "urgent"]);

export async function GET() {
  const ok = await isGameHubAuthenticated();
  if (!ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { prompts, storageMode } = await loadGamePrompts();
  return NextResponse.json({ prompts, storageMode });
}

export async function POST(req: NextRequest) {
  const ok = await isGameHubAuthenticated();
  if (!ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const title = String(body?.title || "").trim();
    const content = String(body?.content || "").trim();
    const district = String(body?.district || "کل نقشه").trim();
    const category = ALLOWED_CATEGORIES.has(body?.category) ? body.category : "map";
    const priority = ALLOWED_PRIORITIES.has(body?.priority) ? body.priority : "normal";
    const relatedImage =
      typeof body?.relatedImage === "string" && body.relatedImage.trim()
        ? body.relatedImage.trim()
        : undefined;

    if (!title || !content) {
      return NextResponse.json(
        { error: "عنوان و متن پرامپت الزامی است." },
        { status: 400 }
      );
    }

    const { prompts } = await loadGamePrompts();
    const now = new Date().toISOString();
    const item: GamePromptItem = {
      id: `prompt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: title.slice(0, 160),
      content: content.slice(0, 8000),
      district: district.slice(0, 80),
      category,
      priority,
      status: "todo",
      relatedImage,
      createdAt: now,
      updatedAt: now,
    };

    const updated = [item, ...prompts];
    const { storageMode } = await saveGamePrompts(updated);

    return NextResponse.json({ item, prompts: updated, storageMode }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "خطا در ذخیره پرامپت" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const ok = await isGameHubAuthenticated();
  if (!ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const id = String(body?.id || "").trim();
    if (!id) {
      return NextResponse.json({ error: "شناسه پرامپت مشخص نیست." }, { status: 400 });
    }

    const { prompts } = await loadGamePrompts();
    let found = false;
    const now = new Date().toISOString();

    const updated = prompts.map((p) => {
      if (p.id !== id) return p;
      found = true;
      return {
        ...p,
        title: typeof body.title === "string" && body.title.trim() ? body.title.trim().slice(0, 160) : p.title,
        content: typeof body.content === "string" && body.content.trim() ? body.content.trim().slice(0, 8000) : p.content,
        district: typeof body.district === "string" && body.district.trim() ? body.district.trim().slice(0, 80) : p.district,
        category: ALLOWED_CATEGORIES.has(body.category) ? body.category : p.category,
        priority: ALLOWED_PRIORITIES.has(body.priority) ? body.priority : p.priority,
        status: body.status === "done" || body.status === "todo" ? body.status : p.status,
        updatedAt: now,
      };
    });

    if (!found) {
      return NextResponse.json({ error: "پرامپت پیدا نشد." }, { status: 404 });
    }

    const { storageMode } = await saveGamePrompts(updated);
    return NextResponse.json({ prompts: updated, storageMode });
  } catch {
    return NextResponse.json({ error: "خطا در بروزرسانی پرامپت" }, { status: 500 });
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
      return NextResponse.json({ error: "شناسه پرامپت مشخص نیست." }, { status: 400 });
    }

    const { prompts } = await loadGamePrompts();
    const updated = prompts.filter((p) => p.id !== id);
    const { storageMode } = await saveGamePrompts(updated);

    return NextResponse.json({ prompts: updated, storageMode });
  } catch {
    return NextResponse.json({ error: "خطا در حذف پرامپت" }, { status: 500 });
  }
}
