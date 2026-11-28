import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import {
  deleteBuyer,
  getBuyerActivities,
  updateBuyerLead,
} from "@/lib/repositories/buyersFavouritesRepo";
import { LEAD_STATUSES } from "@/types/database";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const activities = getBuyerActivities(id);
    return NextResponse.json({ activities });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to fetch buyer activities.";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = await req.json();

    if (body.leadStatus && !LEAD_STATUSES.includes(body.leadStatus)) {
      return NextResponse.json({ error: "Invalid lead status." }, { status: 400 });
    }

    const updated = updateBuyerLead(
      id,
      {
        leadStatus: body.leadStatus,
        followUpDate: body.followUpDate,
        brokerNotes: body.brokerNotes,
        noteEntry: body.noteEntry,
      },
      admin.userId
    );
    if (!updated) {
      return NextResponse.json({ error: "Buyer not found." }, { status: 404 });
    }
    const activities = getBuyerActivities(id);
    return NextResponse.json({ buyer: updated, activities });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update buyer lead.";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Authentication required." }, { status: 401 });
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
    const deleted = deleteBuyer(id);
    if (!deleted) {
      return NextResponse.json({ error: "Buyer not found." }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to delete buyer.";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Insufficient permissions." }, { status: 403 });
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
