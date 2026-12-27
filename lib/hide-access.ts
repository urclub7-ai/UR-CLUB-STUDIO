import crypto from "crypto";
import fs from "fs";
import path from "path";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { supabaseAdmin } from "@/lib/supabase";
import { verifyGameHubPasscode } from "@/lib/game-hub-auth";
import {
  HIDE_GALLERY_ITEMS,
  type HideGalleryCategory,
  type HideGalleryItem,
  type HideTimeOfDay,
} from "@/lib/hide-gallery-data";

export type HideRole = "owner" | "editor" | "viewer";
export type HideGuestRole = "editor" | "viewer";
export type HideStorageMode = "cloud" | "local" | "stateless";

export interface HideAccessKeyRecord {
  id: string;
  label: string;
  role: HideGuestRole;
  salt: string;
  hash: string;
  encryptedCode: string; // AES-256-GCM encrypted so Owner (Levi) can view & copy it
  active: boolean;
  createdAt: string;
  updatedAt: string;
  lastUsedAt?: string;
  useCount: number;
}

export interface HideAccessKeyPublic {
  id: string;
  label: string;
  role: HideGuestRole;
  code: string; // decrypted ONLY for Owner panel
  active: boolean;
  createdAt: string;
  updatedAt: string;
  lastUsedAt?: string;
  useCount: number;
  isStateless?: boolean;
}

export interface HideSession {
  authenticated: boolean;
  role: HideRole;
  label: string;
  keyId?: string;
  welcomeMessage: string;
  canEdit: boolean;
  canManageAccess: boolean;
}

export interface HideGalleryItemOverride {
  titleFa?: string;
  titleEn?: string;
  tag?: string;
  category?: HideGalleryCategory;
  time?: HideTimeOfDay;
  hidden?: boolean;
  updatedAt: string;
  updatedBy: string;
}

export interface HideGalleryCustomItem extends HideGalleryItem {
  isCustom: true;
  createdAt: string;
  createdBy: string;
}

export interface HideGalleryState {
  overrides: Record<string, HideGalleryItemOverride>;
  customItems: HideGalleryCustomItem[];
}

export interface HideResolvedGalleryItem extends HideGalleryItem {
  hidden?: boolean;
  isCustom?: boolean;
}

const RAW_SECRET =
  process.env.HIDE_ACCESS_SECRET ||
  process.env.GAME_HUB_JWT_SECRET ||
  process.env.ADMIN_JWT_SECRET ||
  "default_super_secret_jwt_key_2026_nazif_portfolio";

const JWT_SECRET = new TextEncoder().encode(RAW_SECRET);
const ENC_KEY = crypto.createHash("sha256").update(`hide-enc:${RAW_SECRET}`).digest();
const STATELESS_HMAC_KEY = crypto
  .createHash("sha256")
  .update(`hide-stateless:${RAW_SECRET}`)
  .digest();

const HIDE_COOKIE = "urclub_hide_session";
const SESSION_DURATION = 60 * 60 * 24 * 14; // 14 days

const PRIVATE_BUCKETS = ["hide-private", "uploads", "site", "portfolio"] as const;
const PUBLIC_MEDIA_BUCKETS = ["uploads", "site", "portfolio"] as const;

const KEYS_REMOTE_PATH = "hide-access/keys.json";
const GALLERY_REMOTE_PATH = "hide-access/gallery-state.json";

const LOCAL_DATA_DIR = path.join(process.cwd(), "data");
const KEYS_LOCAL_FILE = path.join(LOCAL_DATA_DIR, "hide-access-keys.json");
const GALLERY_LOCAL_FILE = path.join(LOCAL_DATA_DIR, "hide-gallery-state.json");

// Simple per-IP login rate limiter (15 failures / 5 minutes)
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

export function checkLoginRateLimit(ip: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    return { allowed: true };
  }
  if (entry.count >= 15) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { allowed: true };
}

export function recordFailedLogin(ip: string): void {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 5 * 60 * 1000 });
  } else {
    entry.count += 1;
  }
  // Cap map size to avoid unbounded memory growth
  if (loginAttempts.size > 500) {
    const firstKey = loginAttempts.keys().next().value;
    if (firstKey) loginAttempts.delete(firstKey);
  }
}

export function clearFailedLogin(ip: string): void {
  loginAttempts.delete(ip);
}

export function getWelcomeMessageForRole(role: HideRole): string {
  if (role === "viewer") {
    return "Levi شما ره ویور ست کرده هست";
  }
  if (role === "editor") {
    return "Levi شما ره ادیتور ست کرده هست";
  }
  return "خوش آمدی Levi — دسترسی کامل مالک و مدیریت پسوردها";
}

function hasSupabaseConfig(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "";
  return Boolean(url && !url.includes("placeholder") && key && !key.includes("placeholder"));
}

// ============================================================================
// CRYPTO HELPERS (SCRYPT HASH + AES-256-GCM DISPLAY CODE + STATELESS BACKUP)
// ============================================================================
export function hashAccessCode(code: string, salt?: string): { salt: string; hash: string } {
  const s = salt || crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(code, s, 64).toString("hex");
  return { salt: s, hash: derived };
}

export function verifyAccessCodeHash(code: string, salt: string, expectedHex: string): boolean {
  try {
    const derived = crypto.scryptSync(code, salt, 64);
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function encryptDisplayCode(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", ENC_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptDisplayCode(blob: string): string {
  try {
    const [ivB64, tagB64, dataB64] = blob.split(".");
    if (!ivB64 || !tagB64 || !dataB64) return "••••••";
    const iv = Buffer.from(ivB64, "base64url");
    const tag = Buffer.from(tagB64, "base64url");
    const data = Buffer.from(dataB64, "base64url");
    const decipher = crypto.createDecipheriv("aes-256-gcm", ENC_KEY, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  } catch {
    return "••••••";
  }
}

/**
 * Stateless signed fallback code (only used when neither cloud nor local disk is writable).
 * Format: LV-V-<4hex>-<6hex> (Viewer) or LV-E-<4hex>-<6hex> (Editor)
 */
export function generateStatelessSignedCode(role: HideGuestRole): string {
  const rChar = role === "editor" ? "E" : "V";
  const nonce = crypto.randomBytes(2).toString("hex").toUpperCase();
  const sig = crypto
    .createHmac("sha256", STATELESS_HMAC_KEY)
    .update(`${rChar}:${nonce}`)
    .digest("hex")
    .slice(0, 6)
    .toUpperCase();
  return `LV-${rChar}-${nonce}-${sig}`;
}

export function verifyStatelessSignedCode(code: string): { valid: boolean; role?: HideGuestRole } {
  const clean = code.trim().toUpperCase();
  const match = clean.match(/^LV-([VE])-([0-9A-F]{4})-([0-9A-F]{6})$/);
  if (!match) return { valid: false };
  const [, rChar, nonce, sig] = match;
  const expected = crypto
    .createHmac("sha256", STATELESS_HMAC_KEY)
    .update(`${rChar}:${nonce}`)
    .digest("hex")
    .slice(0, 6)
    .toUpperCase();
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false };
  }
  return { valid: true, role: rChar === "E" ? "editor" : "viewer" };
}

export function generateReadablePasscode(prefix = "SOL"): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(6);
  let body = "";
  for (let i = 0; i < 6; i++) {
    body += alphabet[bytes[i] % alphabet.length];
  }
  return `${prefix}-${body}`;
}

// ============================================================================
// CLOUD / LOCAL JSON STORAGE
// ============================================================================
function readLocalJson<T>(filePath: string): { ok: boolean; data?: T } {
  try {
    if (!fs.existsSync(filePath)) return { ok: false };
    const raw = fs.readFileSync(filePath, "utf8");
    return { ok: true, data: JSON.parse(raw) as T };
  } catch {
    return { ok: false };
  }
}

function writeLocalJson<T>(filePath: string, data: T): boolean {
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
    return true;
  } catch {
    return false;
  }
}

async function downloadCloudJson<T>(
  remotePath: string
): Promise<{ ok: boolean; found: boolean; bucket?: string; data?: T }> {
  if (!hasSupabaseConfig()) return { ok: false, found: false };
  let existingBucket: string | undefined;

  for (const bucket of PRIVATE_BUCKETS) {
    try {
      const { data, error } = await supabaseAdmin.storage.from(bucket).download(remotePath);
      if (!error && data) {
        const text = await data.text();
        return { ok: true, found: true, bucket, data: JSON.parse(text) as T };
      }
      if (error) {
        const msg = (error.message || "").toLowerCase();
        if (
          (msg.includes("not found") || msg.includes("404") || msg.includes("object not found")) &&
          !msg.includes("bucket")
        ) {
          existingBucket = existingBucket || bucket;
        }
      }
    } catch {
      return { ok: false, found: false };
    }
  }

  if (existingBucket) {
    return { ok: true, found: false, bucket: existingBucket };
  }
  return { ok: false, found: false };
}

async function uploadCloudJson<T>(remotePath: string, payload: T): Promise<boolean> {
  if (!hasSupabaseConfig()) return false;
  const buffer = Buffer.from(JSON.stringify(payload, null, 2), "utf8");

  for (const bucket of PRIVATE_BUCKETS) {
    try {
      const { error } = await supabaseAdmin.storage.from(bucket).upload(remotePath, buffer, {
        contentType: "application/json",
        upsert: true,
        cacheControl: "0",
      });
      if (!error) return true;

      const msg = (error.message || "").toLowerCase();
      if (bucket === "hide-private" && msg.includes("bucket") && msg.includes("not found")) {
        const created = await supabaseAdmin.storage.createBucket("hide-private", { public: false });
        if (!created.error) {
          const retry = await supabaseAdmin.storage
            .from("hide-private")
            .upload(remotePath, buffer, {
              contentType: "application/json",
              upsert: true,
              cacheControl: "0",
            });
          if (!retry.error) return true;
        }
      }
    } catch {
      return false;
    }
  }
  return false;
}

// ============================================================================
// ACCESS KEYS STORE
// ============================================================================
export async function loadAccessKeys(): Promise<{
  keys: HideAccessKeyRecord[];
  storageMode: HideStorageMode;
}> {
  const cloud = await downloadCloudJson<HideAccessKeyRecord[]>(KEYS_REMOTE_PATH);
  if (cloud.ok) {
    return {
      keys: cloud.found && Array.isArray(cloud.data) ? cloud.data : [],
      storageMode: "cloud",
    };
  }

  const local = readLocalJson<HideAccessKeyRecord[]>(KEYS_LOCAL_FILE);
  if (local.ok && Array.isArray(local.data)) {
    return { keys: local.data, storageMode: "local" };
  }

  return { keys: [], storageMode: "stateless" };
}

export async function saveAccessKeys(keys: HideAccessKeyRecord[]): Promise<{
  saved: boolean;
  storageMode: HideStorageMode;
}> {
  const cloudOk = await uploadCloudJson(KEYS_REMOTE_PATH, keys);
  const localOk = writeLocalJson(KEYS_LOCAL_FILE, keys);
  if (cloudOk) return { saved: true, storageMode: "cloud" };
  if (localOk) return { saved: true, storageMode: "local" };
  return { saved: false, storageMode: "stateless" };
}

export function toPublicAccessKey(rec: HideAccessKeyRecord): HideAccessKeyPublic {
  return {
    id: rec.id,
    label: rec.label,
    role: rec.role,
    code: decryptDisplayCode(rec.encryptedCode),
    active: rec.active,
    createdAt: rec.createdAt,
    updatedAt: rec.updatedAt,
    lastUsedAt: rec.lastUsedAt,
    useCount: rec.useCount || 0,
  };
}

// ============================================================================
// GALLERY STATE (OVERRIDES + CUSTOM UPLOADS BY OWNER/EDITOR)
// ============================================================================
const EMPTY_GALLERY_STATE: HideGalleryState = { overrides: {}, customItems: [] };

export async function loadHideGalleryState(): Promise<{
  state: HideGalleryState;
  storageMode: HideStorageMode;
}> {
  const cloud = await downloadCloudJson<HideGalleryState>(GALLERY_REMOTE_PATH);
  if (cloud.ok) {
    const d = cloud.found && cloud.data ? cloud.data : EMPTY_GALLERY_STATE;
    return {
      state: {
        overrides: d.overrides && typeof d.overrides === "object" ? d.overrides : {},
        customItems: Array.isArray(d.customItems) ? d.customItems : [],
      },
      storageMode: "cloud",
    };
  }

  const local = readLocalJson<HideGalleryState>(GALLERY_LOCAL_FILE);
  if (local.ok && local.data) {
    return {
      state: {
        overrides: local.data.overrides || {},
        customItems: Array.isArray(local.data.customItems) ? local.data.customItems : [],
      },
      storageMode: "local",
    };
  }

  return { state: { overrides: {}, customItems: [] }, storageMode: "stateless" };
}

export async function saveHideGalleryState(state: HideGalleryState): Promise<{
  saved: boolean;
  storageMode: HideStorageMode;
}> {
  const cloudOk = await uploadCloudJson(GALLERY_REMOTE_PATH, state);
  const localOk = writeLocalJson(GALLERY_LOCAL_FILE, state);
  if (cloudOk) return { saved: true, storageMode: "cloud" };
  if (localOk) return { saved: true, storageMode: "local" };
  return { saved: false, storageMode: "stateless" };
}

export function mergeGalleryItems(
  state: HideGalleryState,
  includeHidden: boolean
): HideResolvedGalleryItem[] {
  const mergedCustom: HideResolvedGalleryItem[] = state.customItems.map((item) => {
    const ov = state.overrides[item.id];
    return {
      ...item,
      ...(ov?.titleFa ? { titleFa: ov.titleFa } : {}),
      ...(ov?.titleEn ? { titleEn: ov.titleEn } : {}),
      ...(ov?.tag ? { tag: ov.tag } : {}),
      ...(ov?.category ? { category: ov.category } : {}),
      ...(ov?.time ? { time: ov.time } : {}),
      hidden: Boolean(ov?.hidden),
      isCustom: true,
    };
  });

  const mergedBuiltIn: HideResolvedGalleryItem[] = HIDE_GALLERY_ITEMS.map((item) => {
    const ov = state.overrides[item.id];
    return {
      ...item,
      ...(ov?.titleFa ? { titleFa: ov.titleFa } : {}),
      ...(ov?.titleEn ? { titleEn: ov.titleEn } : {}),
      ...(ov?.tag ? { tag: ov.tag } : {}),
      ...(ov?.category ? { category: ov.category } : {}),
      ...(ov?.time ? { time: ov.time } : {}),
      hidden: Boolean(ov?.hidden),
      isCustom: false,
    };
  });

  const all = [...mergedCustom, ...mergedBuiltIn];
  return includeHidden ? all : all.filter((item) => !item.hidden);
}

export async function uploadHideGalleryImage(
  fileBuffer: Buffer,
  originalName: string,
  contentType: string
): Promise<{ url: string | null; storageMode: HideStorageMode; error?: string }> {
  const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, "_").toLowerCase();
  const uniqueName = `${Date.now()}_${safeName || "image.webp"}`;
  const remotePath = `hide-gallery/media/${uniqueName}`;

  if (hasSupabaseConfig()) {
    for (const bucket of PUBLIC_MEDIA_BUCKETS) {
      try {
        const { error } = await supabaseAdmin.storage
          .from(bucket)
          .upload(remotePath, fileBuffer, {
            contentType,
            upsert: true,
            cacheControl: "3600",
          });
        if (!error) {
          const { data } = supabaseAdmin.storage.from(bucket).getPublicUrl(remotePath);
          if (data?.publicUrl) {
            return { url: data.publicUrl, storageMode: "cloud" };
          }
        }
      } catch {
        break;
      }
    }
  }

  try {
    const uploadsDir = path.join(process.cwd(), "public", "uploads", "hide-gallery");
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    fs.writeFileSync(path.join(uploadsDir, uniqueName), fileBuffer);
    return { url: `/uploads/hide-gallery/${uniqueName}`, storageMode: "local" };
  } catch {
    if (fileBuffer.length <= 1.2 * 1024 * 1024) {
      return {
        url: `data:${contentType};base64,${fileBuffer.toString("base64")}`,
        storageMode: "stateless",
      };
    }
    return {
      url: null,
      storageMode: "stateless",
      error: "حجم عکس برای ذخیره بدون فضای ابری نباید بالای ۱.۲ مگابایت باشد.",
    };
  }
}

// ============================================================================
// AUTHENTICATION & JWT SESSION COOKIE
// ============================================================================
export async function authenticateHidePasscode(input: string): Promise<{
  ok: boolean;
  role?: HideRole;
  label?: string;
  keyId?: string;
}> {
  const cleaned = (input || "").trim();
  if (!cleaned) return { ok: false };

  // 1. Check Levi's Master Owner Passcode (same secure scrypt hash as Game Hub + optional HIDE_OWNER_PASSCODE env)
  const envOwner = process.env.HIDE_OWNER_PASSCODE?.trim();
  if (envOwner) {
    const a = Buffer.from(cleaned, "utf8");
    const b = Buffer.from(envOwner, "utf8");
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return { ok: true, role: "owner", label: "Levi" };
    }
  }
  if (verifyGameHubPasscode(cleaned)) {
    return { ok: true, role: "owner", label: "Levi" };
  }

  // 2. Check Cloud / Local Access Keys created by Levi
  const { keys } = await loadAccessKeys();
  for (const key of keys) {
    if (!key.active) continue;
    if (verifyAccessCodeHash(cleaned, key.salt, key.hash)) {
      // Update usage stats best-effort
      key.useCount = (key.useCount || 0) + 1;
      key.lastUsedAt = new Date().toISOString();
      void saveAccessKeys(keys);
      return {
        ok: true,
        role: key.role,
        label: key.label || (key.role === "editor" ? "ادیتور مهمان" : "ویور مهمان"),
        keyId: key.id,
      };
    }
  }

  // 3. Check Stateless Signed Backup Code (LV-V-XXXX-XXXXXX / LV-E-XXXX-XXXXXX)
  const stateless = verifyStatelessSignedCode(cleaned);
  if (stateless.valid && stateless.role) {
    return {
      ok: true,
      role: stateless.role,
      label: stateless.role === "editor" ? "ادیتور مهمان" : "ویور مهمان",
    };
  }

  return { ok: false };
}

export async function signHideSessionToken(payload: {
  role: HideRole;
  label: string;
  keyId?: string;
}): Promise<string> {
  return new SignJWT({
    scope: "hide-gallery",
    role: payload.role,
    label: payload.label,
    keyId: payload.keyId || null,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION}s`)
    .sign(JWT_SECRET);
}

export function setHideSessionCookie(token: string, isHttps?: boolean): void {
  const cookieStore = cookies();
  const useSecure =
    typeof isHttps === "boolean" ? isHttps : process.env.NODE_ENV === "production";
  cookieStore.set(HIDE_COOKIE, token, {
    httpOnly: true,
    secure: useSecure,
    sameSite: "lax",
    maxAge: SESSION_DURATION,
    path: "/",
  });
}

export function clearHideSessionCookie(): void {
  const cookieStore = cookies();
  cookieStore.delete(HIDE_COOKIE);
}

export async function getHideSession(): Promise<HideSession | null> {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(HIDE_COOKIE)?.value;
    if (!token) return null;

    const { payload } = await jwtVerify(token, JWT_SECRET);
    if (payload.scope !== "hide-gallery") return null;

    let role = payload.role as HideRole;
    let label = typeof payload.label === "string" ? payload.label : "";
    const keyId = typeof payload.keyId === "string" && payload.keyId ? payload.keyId : undefined;

    if (role !== "owner" && role !== "editor" && role !== "viewer") {
      return null;
    }

    // Live revocation & instant role sync: if signed in via a Levi-managed key, verify it's still active & get current role!
    if (role !== "owner" && keyId) {
      const { keys, storageMode } = await loadAccessKeys();
      if (storageMode !== "stateless") {
        const match = keys.find((k) => k.id === keyId);
        if (!match || !match.active) {
          return null;
        }
        role = match.role;
        label = match.label || label;
      }
    }

    return {
      authenticated: true,
      role,
      label: label || (role === "owner" ? "Levi" : role === "editor" ? "ادیتور" : "ویور"),
      keyId,
      welcomeMessage: getWelcomeMessageForRole(role),
      canEdit: role === "owner" || role === "editor",
      canManageAccess: role === "owner",
    };
  } catch {
    return null;
  }
}
