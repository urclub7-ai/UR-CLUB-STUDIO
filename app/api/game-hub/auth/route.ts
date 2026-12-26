import { NextRequest, NextResponse } from "next/server";
import {
  clearGameHubCookie,
  isGameHubAuthenticated,
  setGameHubCookie,
  signGameHubToken,
  verifyGameHubPasscode,
} from "@/lib/game-hub-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const authenticated = await isGameHubAuthenticated();
  return NextResponse.json({ authenticated });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const passcode = typeof body?.passcode === "string" ? body.passcode : "";

    if (!verifyGameHubPasscode(passcode)) {
      // Small delay to discourage rapid guessing
      await new Promise((resolve) => setTimeout(resolve, 300));
      return NextResponse.json(
        { success: false, message: "کد ورود نادرست است. دوباره بررسی کنید." },
        { status: 401 }
      );
    }

    const token = await signGameHubToken();
    const forwardedProto = req.headers.get("x-forwarded-proto");
    const isHttps =
      forwardedProto === "https" || req.nextUrl.protocol === "https:";
    setGameHubCookie(token, isHttps);

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { success: false, message: "خطا در بررسی کد ورود" },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  clearGameHubCookie();
  return NextResponse.json({ success: true });
}
