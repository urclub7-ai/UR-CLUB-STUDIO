import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  encryptDisplayCode,
  generateReadablePasscode,
  generateStatelessSignedCode,
  getHideSession,
  hashAccessCode,
  loadAccessKeys,
  saveAccessKeys,
  toPublicAccessKey,
  verifyAccessCodeHash,
  type HideAccessKeyRecord,
  type HideGuestRole,
} from "@/lib/hide-access";

export const dynamic = "force-dynamic";

async function requireOwner() {
  const session = await getHideSession();
  if (!session) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  if (!session.canManageAccess) {
    return {
      error: NextResponse.json(
        { error: "فقط Levi (مالک سایت) مجاز به مدیریت پسوردها است." },
        { status: 403 }
      ),
    };
  }
  return { session };
}

export async function GET() {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  const { keys, storageMode } = await loadAccessKeys();
  return NextResponse.json({
    keys: keys.map(toPublicAccessKey),
    storageMode,
  });
}

export async function POST(req: NextRequest) {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const body = await req.json();
    const role: HideGuestRole = body?.role === "editor" ? "editor" : "viewer";
    const rawLabel = typeof body?.label === "string" ? body.label.trim() : "";
    const label = (rawLabel || (role === "editor" ? "ادیتور جدید" : "ویور جدید")).slice(0, 60);

    let code = typeof body?.code === "string" ? body.code.trim() : "";
    if (!code) {
      code = generateReadablePasscode(role === "editor" ? "ED" : "VW");
    }
    if (code.length < 3 || code.length > 64) {
      return NextResponse.json(
        { error: "طول پسورد باید بین ۳ تا ۶۴ کاراکتر باشد." },
        { status: 400 }
      );
    }

    const { keys } = await loadAccessKeys();
    const duplicate = keys.find((k) => verifyAccessCodeHash(code, k.salt, k.hash));
    if (duplicate) {
      return NextResponse.json(
        { error: "این پسورد قبلاً ساخته شده است. یک پسورد دیگر انتخاب کنید." },
        { status: 409 }
      );
    }

    const now = new Date().toISOString();
    const { salt, hash } = hashAccessCode(code);
    const newRecord: HideAccessKeyRecord = {
      id: `key-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
      label,
      role,
      salt,
      hash,
      encryptedCode: encryptDisplayCode(code),
      active: true,
      createdAt: now,
      updatedAt: now,
      useCount: 0,
    };

    const updated = [newRecord, ...keys];
    const saveRes = await saveAccessKeys(updated);

    if (saveRes.saved) {
      return NextResponse.json(
        {
          key: toPublicAccessKey(newRecord),
          keys: updated.map(toPublicAccessKey),
          storageMode: saveRes.storageMode,
        },
        { status: 201 }
      );
    }

    // Stateless cryptographic backup so the code STILL works across devices even if cloud storage is offline
    const portableCode = generateStatelessSignedCode(role);
    return NextResponse.json(
      {
        key: {
          id: newRecord.id,
          label,
          role,
          code: portableCode,
          active: true,
          createdAt: now,
          updatedAt: now,
          useCount: 0,
          isStateless: true,
        },
        keys: keys.map(toPublicAccessKey),
        storageMode: "stateless",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "خطا در ساخت پسورد جدید." }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const body = await req.json();
    const id = typeof body?.id === "string" ? body.id.trim() : "";
    if (!id) {
      return NextResponse.json({ error: "شناسه کلید مشخص نیست." }, { status: 400 });
    }

    const { keys } = await loadAccessKeys();
    const idx = keys.findIndex((k) => k.id === id);
    if (idx === -1) {
      return NextResponse.json({ error: "پسورد مورد نظر پیدا نشد." }, { status: 404 });
    }

    const target = { ...keys[idx] };
    if (body?.role === "viewer" || body?.role === "editor") {
      target.role = body.role;
    }
    if (typeof body?.active === "boolean") {
      target.active = body.active;
    }
    if (typeof body?.label === "string" && body.label.trim()) {
      target.label = body.label.trim().slice(0, 60);
    }
    target.updatedAt = new Date().toISOString();

    const updated = [...keys];
    updated[idx] = target;
    const saveRes = await saveAccessKeys(updated);

    return NextResponse.json({
      key: toPublicAccessKey(target),
      keys: updated.map(toPublicAccessKey),
      storageMode: saveRes.storageMode,
    });
  } catch {
    return NextResponse.json({ error: "خطا در بروزرسانی دسترسی." }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const guard = await requireOwner();
  if (guard.error) return guard.error;

  try {
    const { searchParams } = new URL(req.url);
    const id = (searchParams.get("id") || "").trim();
    if (!id) {
      return NextResponse.json({ error: "شناسه کلید مشخص نیست." }, { status: 400 });
    }

    const { keys } = await loadAccessKeys();
    const updated = keys.filter((k) => k.id !== id);
    const saveRes = await saveAccessKeys(updated);

    return NextResponse.json({
      keys: updated.map(toPublicAccessKey),
      storageMode: saveRes.storageMode,
    });
  } catch {
    return NextResponse.json({ error: "خطا در حذف پسورد." }, { status: 400 });
  }
}
