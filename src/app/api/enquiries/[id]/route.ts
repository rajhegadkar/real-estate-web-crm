import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { deleteEnquiry, updateEnquiryLead } from "@/lib/repositories/enquiriesRepo";
import { LEAD_STATUSES } from "@/types/database";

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

    const updated = updateEnquiryLead(
      id,
      {
        leadStatus: body.leadStatus,
        followUpDate: body.followUpDate,
        brokerNotes: body.brokerNotes,
      },
      admin.userId
    );
    if (!updated) {
      return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
    }
    return NextResponse.json({ enquiry: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update enquiry.";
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
    const deleted = deleteEnquiry(id);
    if (!deleted) {
      return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to delete enquiry.";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Insufficient permissions." }, { status: 403 });
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
