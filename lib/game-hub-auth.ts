import crypto from "crypto";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";

const JWT_SECRET = new TextEncoder().encode(
  process.env.GAME_HUB_JWT_SECRET ||
    process.env.ADMIN_JWT_SECRET ||
    "default_super_secret_jwt_key_2026_nazif_portfolio"
);

const GAME_HUB_COOKIE = "urclub_game_hub_session";
const SESSION_DURATION = 60 * 60 * 24 * 14; // 14 days

// Salted scrypt digest (no plaintext passcode stored in repository)
const PASSCODE_SALT = "913af1346b69ad637bec41684b2d4fd7";
const PASSCODE_HASH =
  "738bfba9e7859f822da86f0e9d3be78b56eec9fe08d249923e56bee37f8bfd3ac50dc30bea517d6fc976c67ba4ed22ec632a77f6102078ccdb19925ce882144f";

export function verifyGameHubPasscode(input: string): boolean {
  const cleaned = (input || "").trim();
  if (!cleaned) return false;

  // Optional environment variable override in Vercel / .env
  const envOverride = process.env.GAME_HUB_PASSCODE?.trim();
  if (envOverride) {
    const a = Buffer.from(cleaned, "utf8");
    const b = Buffer.from(envOverride, "utf8");
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return true;
    }
  }

  try {
    const derived = crypto.scryptSync(cleaned, PASSCODE_SALT, 64);
    const expected = Buffer.from(PASSCODE_HASH, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export async function signGameHubToken(): Promise<string> {
  return new SignJWT({ scope: "game-hub", project: "sol-santos" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION}s`)
    .sign(JWT_SECRET);
}

export async function verifyGameHubToken(token: string): Promise<boolean> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload.scope === "game-hub";
  } catch {
    return false;
  }
}

export async function isGameHubAuthenticated(): Promise<boolean> {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(GAME_HUB_COOKIE)?.value;
    if (!token) return false;
    return await verifyGameHubToken(token);
  } catch {
    return false;
  }
}

export function setGameHubCookie(token: string, isHttps?: boolean): void {
  const cookieStore = cookies();
  const useSecure =
    typeof isHttps === "boolean" ? isHttps : process.env.NODE_ENV === "production";
  cookieStore.set(GAME_HUB_COOKIE, token, {
    httpOnly: true,
    secure: useSecure,
    sameSite: "lax",
    maxAge: SESSION_DURATION,
    path: "/",
  });
}

export function clearGameHubCookie(): void {
  const cookieStore = cookies();
  cookieStore.delete(GAME_HUB_COOKIE);
}
