import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, requireAdmin } from "@/lib/auth";
import {
  deleteProperty,
  getPropertyBySlugOrId,
  getSimilarProperties,
  updateProperty,
} from "@/lib/repositories/propertiesRepo";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const admin = await getAdminSession();
    const incrementView = req.nextUrl.searchParams.get("trackView") === "1";
    const property = getPropertyBySlugOrId(id, {
      includeUnpublished: Boolean(admin),
      incrementView,
    });
    if (!property) {
      return NextResponse.json({ error: "Property not found." }, { status: 404 });
    }
    const similar = getSimilarProperties(property, 3);
    return NextResponse.json({ property, similar });
  } catch (err) {
    console.error("GET /api/properties/[id] error:", err);
    return NextResponse.json({ error: "Failed to load property." }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin(["super_admin", "broker", "agent"]);
    const { id } = await context.params;
    const body = await req.json();
    const updated = updateProperty(id, body);
    if (!updated) {
      return NextResponse.json({ error: "Property not found." }, { status: 404 });
    }
    return NextResponse.json({ property: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update property.";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Insufficient permissions." }, { status: 403 });
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin(["super_admin", "broker"]);
    const { id } = await context.params;
    const deleted = deleteProperty(id);
    if (!deleted) {
      return NextResponse.json({ error: "Property not found." }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to delete property.";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Insufficient permissions." }, { status: 403 });
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
