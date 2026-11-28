import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getSiteSettings, updateSiteSettings } from "@/lib/repositories/settingsRepo";

export async function GET() {
  try {
    const settings = getSiteSettings();
    return NextResponse.json({ settings });
  } catch (err) {
    console.error("GET /api/settings error:", err);
    return NextResponse.json({ error: "Failed to load site settings." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await requireAdmin(["super_admin", "broker"]);
    const body = await req.json();

    const payload: Record<string, unknown> = {};
    const allowedKeys = [
      "company_name",
      "tagline",
      "logo_url",
      "business_address",
      "phone_number",
      "whatsapp_number",
      "email",
      "broker_name",
      "broker_title",
      "broker_rera_id",
      "broker_bio",
      "broker_image_url",
      "hero_title",
      "hero_subtitle",
      "hero_image_url",
      "why_choose_us",
      "testimonials",
      "social_links",
      "categories_config",
      "seo_title",
      "seo_description",
    ] as const;
    for (const key of allowedKeys) {
      if (key in body) {
        payload[key] = body[key];
      }
    }

    if (payload.whatsapp_number) {
      const digits = String(payload.whatsapp_number).replace(/\D/g, "");
      if (digits.length < 10) {
        return NextResponse.json(
          { error: "Please enter a valid WhatsApp number including country code." },
          { status: 400 }
        );
      }
      payload.whatsapp_number = digits;
    }

    const updated = updateSiteSettings(payload);
    return NextResponse.json({ settings: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update site settings.";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Insufficient permissions." }, { status: 403 });
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
