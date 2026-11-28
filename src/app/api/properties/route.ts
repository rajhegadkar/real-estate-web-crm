import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, requireAdmin } from "@/lib/auth";
import {
  createProperty,
  getPropertyFacets,
  listProperties,
} from "@/lib/repositories/propertiesRepo";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const includeUnpublished = sp.get("includeUnpublished") === "1";
    let publishedOnly = true;
    if (includeUnpublished) {
      const admin = await getAdminSession();
      if (admin) {
        publishedOnly = false;
      }
    }

    const result = listProperties({
      search: sp.get("search") || undefined,
      category: sp.get("category") || undefined,
      city: sp.get("city") || undefined,
      location: sp.get("location") || undefined,
      listingType: sp.get("listingType") || undefined,
      minPrice: sp.get("minPrice") ? Number(sp.get("minPrice")) : undefined,
      maxPrice: sp.get("maxPrice") ? Number(sp.get("maxPrice")) : undefined,
      bhk: sp.get("bhk") || undefined,
      minArea: sp.get("minArea") ? Number(sp.get("minArea")) : undefined,
      maxArea: sp.get("maxArea") ? Number(sp.get("maxArea")) : undefined,
      constructionStatus: sp.get("constructionStatus") || undefined,
      availabilityStatus: sp.get("availabilityStatus") || undefined,
      featuredOnly: sp.get("featured") === "1",
      newestOnly: sp.get("newest") === "1",
      publishedOnly,
      sortBy: (sp.get("sortBy") as "newest" | "price_asc" | "price_desc" | "popular") || "newest",
      page: sp.get("page") ? Number(sp.get("page")) : 1,
      limit: sp.get("limit") ? Number(sp.get("limit")) : 24,
    });

    const facets = getPropertyFacets();
    return NextResponse.json({ ...result, facets });
  } catch (err) {
    console.error("GET /api/properties error:", err);
    return NextResponse.json({ error: "Failed to fetch properties." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin(["super_admin", "broker", "agent"]);
    const body = await req.json();

    if (!body.title?.trim() || !body.category || !body.location?.trim() || !body.city?.trim()) {
      return NextResponse.json(
        { error: "Title, category, location, and city are required." },
        { status: 400 }
      );
    }
    if (!body.price || Number(body.price) <= 0) {
      return NextResponse.json({ error: "Please enter a valid positive price." }, { status: 400 });
    }
    if (!body.carpet_area || Number(body.carpet_area) <= 0 || !body.builtup_area || Number(body.builtup_area) <= 0) {
      return NextResponse.json(
        { error: "Valid carpet area and built-up area are required." },
        { status: 400 }
      );
    }

    const created = createProperty(body, admin.userId);
    return NextResponse.json({ property: created }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to create property.";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Insufficient permissions." }, { status: 403 });
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
