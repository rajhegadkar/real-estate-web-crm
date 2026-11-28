import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { listBuyersForAdmin } from "@/lib/repositories/buyersFavouritesRepo";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const sp = req.nextUrl.searchParams;
    const data = listBuyersForAdmin({
      search: sp.get("search") || undefined,
      leadStatus: sp.get("leadStatus") || undefined,
      includeAnonymous: sp.get("includeAnonymous") === "1",
    });
    return NextResponse.json(data);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to fetch buyers.";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Insufficient permissions." }, { status: 403 });
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
