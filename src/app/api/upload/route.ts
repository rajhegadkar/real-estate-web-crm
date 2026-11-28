import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { saveUploadedMedia } from "@/lib/db/supabase";

export async function POST(req: NextRequest) {
  try {
    await requireAdmin(["super_admin", "broker", "agent"]);
    const formData = await req.formData();
    const rawFolder = String(formData.get("folder") || "properties");
    const folder: "properties" | "branding" | "floorplans" =
      rawFolder === "branding" || rawFolder === "floorplans"
        ? rawFolder
        : "properties";
    const rawFiles = formData.getAll("files").filter((f): f is File => f instanceof File);
    const singleFile = formData.get("file");
    if (singleFile instanceof File && !rawFiles.length) {
      rawFiles.push(singleFile);
    }

    if (rawFiles.length === 0) {
      return NextResponse.json({ error: "No image files provided." }, { status: 400 });
    }

    const uploaded = [];
    for (const file of rawFiles) {
      const saved = await saveUploadedMedia(file, folder);
      uploaded.push({
        url: saved.url,
        storage: saved.storage,
        name: file.name,
      });
    }

    return NextResponse.json({ files: uploaded, url: uploaded[0]?.url });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Upload failed.";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Insufficient permissions." }, { status: 403 });
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
