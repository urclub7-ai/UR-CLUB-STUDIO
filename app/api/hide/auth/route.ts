import { NextRequest, NextResponse } from "next/server";
import {
  authenticateHidePasscode,
  checkLoginRateLimit,
  clearFailedLogin,
  clearHideSessionCookie,
  getHideSession,
  getWelcomeMessageForRole,
  recordFailedLogin,
  setHideSessionCookie,
  signHideSessionToken,
} from "@/lib/hide-access";

export const dynamic = "force-dynamic";

function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
}

export async function GET() {
  const session = await getHideSession();
  if (!session) {
    return NextResponse.json({ authenticated: false });
  }
  return NextResponse.json(session);
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const limit = checkLoginRateLimit(ip);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        success: false,
        message: `تعداد تلاش‌های ناموفق زیاد بود. لطفاً ${limit.retryAfterSec || 60} ثانیه دیگر دوباره تلاش کنید.`,
      },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const passcode = typeof body?.passcode === "string" ? body.passcode : "";

    const result = await authenticateHidePasscode(passcode);
    if (!result.ok || !result.role) {
      recordFailedLogin(ip);
      await new Promise((resolve) => setTimeout(resolve, 350));
      return NextResponse.json(
        { success: false, message: "پسورد یا کد ورود نادرست یا غیرفعال است." },
        { status: 401 }
      );
    }

    clearFailedLogin(ip);
    const label = result.label || (result.role === "owner" ? "Levi" : "مهمان");
    const token = await signHideSessionToken({
      role: result.role,
      label,
      keyId: result.keyId,
    });

    const forwardedProto = req.headers.get("x-forwarded-proto");
    const isHttps = forwardedProto === "https" || req.nextUrl.protocol === "https:";
    setHideSessionCookie(token, isHttps);

    return NextResponse.json({
      success: true,
      role: result.role,
      label,
      welcomeMessage: getWelcomeMessageForRole(result.role),
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "خطا در بررسی کد ورود." },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  clearHideSessionCookie();
  return NextResponse.json({ success: true });
}
