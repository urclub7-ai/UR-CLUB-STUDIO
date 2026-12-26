import fs from "fs";
import path from "path";
import { supabaseAdmin } from "@/lib/supabase";
import {
  DEFAULT_GAME_PROMPTS,
  type GamePromptItem,
  type GalleryImageItem,
} from "@/lib/game-hub-data";

export type StorageMode = "cloud" | "local" | "browser";

const STORAGE_BUCKETS = ["uploads", "site", "portfolio"] as const;
const PROMPTS_REMOTE_PATH = "game-hub/sol-santos-prompts.json";
const PHOTOS_REMOTE_PATH = "game-hub/sol-santos-photos.json";

const LOCAL_DATA_DIR = path.join(process.cwd(), "data");
const PROMPTS_LOCAL_FILE = path.join(LOCAL_DATA_DIR, "game-hub-prompts.json");
const PHOTOS_LOCAL_FILE = path.join(LOCAL_DATA_DIR, "game-hub-photos.json");

function hasSupabaseConfig(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "";
  return Boolean(url && !url.includes("placeholder") && key && !key.includes("placeholder"));
}

function readLocalJson<T>(filePath: string, fallback: T): { ok: boolean; data: T } {
  try {
    if (!fs.existsSync(filePath)) return { ok: false, data: fallback };
    const raw = fs.readFileSync(filePath, "utf8");
    return { ok: true, data: JSON.parse(raw) as T };
  } catch {
    return { ok: false, data: fallback };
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
    // Vercel serverless filesystem is read-only — handled gracefully via browser fallback
    return false;
  }
}

async function downloadCloudJson<T>(
  remotePath: string
): Promise<{ ok: boolean; found: boolean; bucket?: string; data?: T }> {
  if (!hasSupabaseConfig()) {
    return { ok: false, found: false };
  }
  for (const bucket of STORAGE_BUCKETS) {
    try {
      const { data, error } = await supabaseAdmin.storage
        .from(bucket)
        .download(remotePath);

      if (!error && data) {
        const text = await data.text();
        const parsed = JSON.parse(text) as T;
        return { ok: true, found: true, bucket, data: parsed };
      }

      if (error) {
        const msg = (error.message || "").toLowerCase();
        if (msg.includes("not found") || msg.includes("404") || msg.includes("object not found")) {
          // Bucket exists, file just hasn't been created yet
          if (!msg.includes("bucket")) {
            return { ok: true, found: false, bucket };
          }
        }
      }
    } catch {
      // Network/DNS error — stop trying further buckets
      return { ok: false, found: false };
    }
  }
  return { ok: false, found: false };
}

async function uploadCloudJson<T>(remotePath: string, payload: T): Promise<boolean> {
  if (!hasSupabaseConfig()) return false;
  const buffer = Buffer.from(JSON.stringify(payload, null, 2), "utf8");
  for (const bucket of STORAGE_BUCKETS) {
    try {
      const { error } = await supabaseAdmin.storage
        .from(bucket)
        .upload(remotePath, buffer, {
          contentType: "application/json",
          upsert: true,
          cacheControl: "0",
        });
      if (!error) return true;
    } catch {
      return false;
    }
  }
  return false;
}

export async function loadGamePrompts(): Promise<{
  prompts: GamePromptItem[];
  storageMode: StorageMode;
}> {
  const cloud = await downloadCloudJson<GamePromptItem[]>(PROMPTS_REMOTE_PATH);
  if (cloud.ok) {
    if (cloud.found && Array.isArray(cloud.data)) {
      return { prompts: cloud.data, storageMode: "cloud" };
    }
    const seeded = [...DEFAULT_GAME_PROMPTS];
    const saved = await uploadCloudJson(PROMPTS_REMOTE_PATH, seeded);
    if (saved) {
      return { prompts: seeded, storageMode: "cloud" };
    }
  }

  const local = readLocalJson<GamePromptItem[]>(PROMPTS_LOCAL_FILE, DEFAULT_GAME_PROMPTS);
  if (local.ok && Array.isArray(local.data)) {
    return { prompts: local.data, storageMode: "local" };
  }

  // Test if local disk is writable (local dev vs read-only Vercel serverless)
  const writable = writeLocalJson(PROMPTS_LOCAL_FILE, DEFAULT_GAME_PROMPTS);
  return {
    prompts: DEFAULT_GAME_PROMPTS,
    storageMode: writable ? "local" : "browser",
  };
}

export async function saveGamePrompts(prompts: GamePromptItem[]): Promise<{
  saved: boolean;
  storageMode: StorageMode;
}> {
  const cloudOk = await uploadCloudJson(PROMPTS_REMOTE_PATH, prompts);
  const localOk = writeLocalJson(PROMPTS_LOCAL_FILE, prompts);
  if (cloudOk) {
    return { saved: true, storageMode: "cloud" };
  }
  if (localOk) {
    return { saved: true, storageMode: "local" };
  }
  // Client mirrors to localStorage automatically
  return { saved: true, storageMode: "browser" };
}

export async function loadCustomPhotos(): Promise<{
  photos: GalleryImageItem[];
  storageMode: StorageMode;
}> {
  const cloud = await downloadCloudJson<GalleryImageItem[]>(PHOTOS_REMOTE_PATH);
  if (cloud.ok) {
    if (cloud.found && Array.isArray(cloud.data)) {
      return { photos: cloud.data, storageMode: "cloud" };
    }
    return { photos: [], storageMode: "cloud" };
  }
  const local = readLocalJson<GalleryImageItem[]>(PHOTOS_LOCAL_FILE, []);
  return {
    photos: Array.isArray(local.data) ? local.data : [],
    storageMode: local.ok ? "local" : "browser",
  };
}

export async function saveCustomPhotos(photos: GalleryImageItem[]): Promise<{
  saved: boolean;
  storageMode: StorageMode;
}> {
  const cloudOk = await uploadCloudJson(PHOTOS_REMOTE_PATH, photos);
  const localOk = writeLocalJson(PHOTOS_LOCAL_FILE, photos);
  if (cloudOk) return { saved: true, storageMode: "cloud" };
  if (localOk) return { saved: true, storageMode: "local" };
  return { saved: true, storageMode: "browser" };
}

export async function uploadGameHubImage(
  fileBuffer: Buffer,
  originalName: string,
  contentType: string
): Promise<{ url: string | null; storageMode: StorageMode; error?: string }> {
  const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, "_").toLowerCase();
  const uniqueName = `${Date.now()}_${safeName || "image.png"}`;
  const remotePath = `game-hub/media/${uniqueName}`;

  if (hasSupabaseConfig()) {
    for (const bucket of STORAGE_BUCKETS) {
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
    const uploadsDir = path.join(process.cwd(), "public", "uploads", "game-hub");
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    fs.writeFileSync(path.join(uploadsDir, uniqueName), fileBuffer);
    return { url: `/uploads/game-hub/${uniqueName}`, storageMode: "local" };
  } catch {
    // Fallback to inline data URL when running on read-only serverless without cloud bucket (capped for safety)
    if (fileBuffer.length <= 1.5 * 1024 * 1024) {
      const dataUrl = `data:${contentType};base64,${fileBuffer.toString("base64")}`;
      return { url: dataUrl, storageMode: "browser" };
    }
    return {
      url: null,
      storageMode: "browser",
      error: "برای آپلود عکس بالای ۱.۵ مگابایت بدون فضای ابری، عکس را کمی کم‌حجم‌تر انتخاب کنید.",
    };
  }
}
