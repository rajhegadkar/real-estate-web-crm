import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      process.env.NEXT_PUBLIC_SUPABASE_URL.startsWith("http")
  );
}

let cachedSupabase: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (cachedSupabase) return cachedSupabase;
  cachedSupabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
  return cachedSupabase;
}

const ALLOWED_IMAGE_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/avif": ".avif",
};

const ALLOWED_FOLDERS = new Set(["properties", "branding", "floorplans"]);

export async function saveUploadedMedia(
  file: File,
  folder: "properties" | "branding" | "floorplans" = "properties"
): Promise<{ url: string; storage: "supabase" | "local" }> {
  const safeExt = ALLOWED_IMAGE_EXT[file.type];
  if (!safeExt) {
    throw new Error("Unsupported image format. Please upload JPG, PNG, WebP, or AVIF.");
  }
  const safeFolder = ALLOWED_FOLDERS.has(folder) ? folder : "properties";
  const maxSize = 10 * 1024 * 1024; // 10MB
  if (file.size > maxSize) {
    throw new Error("File exceeds the 10MB upload limit.");
  }

  const safeName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${safeExt}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const objectPath = `${safeFolder}/${safeName}`;
    const { error } = await supabase.storage
      .from("property-media")
      .upload(objectPath, buffer, {
        contentType: file.type,
        upsert: false,
      });
    if (!error) {
      const { data } = supabase.storage.from("property-media").getPublicUrl(objectPath);
      return { url: data.publicUrl, storage: "supabase" };
    }
  }

  const uploadDir = path.join(process.cwd(), "public", "uploads", safeFolder);
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  const destPath = path.join(uploadDir, safeName);
  fs.writeFileSync(destPath, buffer);
  return { url: `/uploads/${safeFolder}/${safeName}`, storage: "local" };
}
