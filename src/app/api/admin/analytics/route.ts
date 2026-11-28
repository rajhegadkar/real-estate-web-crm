import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDashboardAnalytics } from "@/lib/repositories/analyticsRepo";

export async function GET() {
  try {
    await requireAdmin();
    const analytics = getDashboardAnalytics();
    return NextResponse.json(analytics);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to load analytics.";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Insufficient permissions." }, { status: 403 });
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
