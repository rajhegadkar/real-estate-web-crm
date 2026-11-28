import { NextRequest, NextResponse } from "next/server";
import {
  BUYER_SESSION_COOKIE,
  getOrCreateBuyerSessionToken,
  requireAdmin,
} from "@/lib/auth";
import {
  createEnquiry,
  listEnquiriesForAdmin,
} from "@/lib/repositories/enquiriesRepo";
import { sanitizeCsvCell } from "@/lib/utils";
import type { EnquirySource } from "@/types/database";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const sp = req.nextUrl.searchParams;
    const format = sp.get("format");

    const result = listEnquiriesForAdmin({
      search: sp.get("search") || undefined,
      source: sp.get("source") || undefined,
      leadStatus: sp.get("leadStatus") || undefined,
      propertyId: sp.get("propertyId") || undefined,
      sortBy: (sp.get("sortBy") as "newest" | "oldest" | "status") || "newest",
      page: format === "csv" ? 1 : sp.get("page") ? Number(sp.get("page")) : 1,
      limit: format === "csv" ? 500 : sp.get("limit") ? Number(sp.get("limit")) : 15,
    });

    if (format === "csv") {
      const headers = [
        "Enquiry ID",
        "Buyer Name",
        "Mobile Number",
        "Email",
        "Property Name",
        "Property ID",
        "Enquiry Source",
        "Lead Status",
        "Follow-Up Date",
        "Date",
        "Message",
      ];
      const rows = result.items.map((e) =>
        [
          sanitizeCsvCell(e.enquiry_code),
          sanitizeCsvCell(e.buyer_name || "Anonymous"),
          sanitizeCsvCell(e.buyer_mobile || "Not Shared"),
          sanitizeCsvCell(e.buyer_email || ""),
          sanitizeCsvCell(e.property_title || "General Brokerage"),
          sanitizeCsvCell(e.property_code || "GENERAL"),
          sanitizeCsvCell(e.enquiry_source),
          sanitizeCsvCell(e.lead_status),
          sanitizeCsvCell(e.follow_up_date || ""),
          sanitizeCsvCell(e.created_at),
          sanitizeCsvCell(e.message || ""),
        ].join(",")
      );
      const csv = [headers.map(sanitizeCsvCell).join(","), ...rows].join("\r\n");
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="royaltech-enquiries-${new Date()
            .toISOString()
            .slice(0, 10)}.csv"`,
        },
      });
    }

    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to fetch enquiries.";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Insufficient permissions." }, { status: 403 });
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { token, isNew } = await getOrCreateBuyerSessionToken();
    const body = await req.json();

    const enquirySource: EnquirySource = body.enquirySource || "Website Form";

    if (enquirySource !== "WhatsApp") {
      if (!body.buyerName?.trim() || !body.buyerMobile?.trim()) {
        return NextResponse.json(
          { error: "Please provide your full name and mobile number." },
          { status: 400 }
        );
      }
      const digits = String(body.buyerMobile).replace(/\D/g, "");
      if (digits.length < 10) {
        return NextResponse.json(
          { error: "Please enter a valid 10-digit mobile number." },
          { status: 400 }
        );
      }
      if (!body.consentGiven) {
        return NextResponse.json(
          { error: "Please confirm your consent so our broker may contact you." },
          { status: 400 }
        );
      }
    }

    const result = createEnquiry({
      sessionToken: token,
      propertyId: body.propertyId || null,
      buyerName: body.buyerName || null,
      buyerMobile: body.buyerMobile || null,
      buyerEmail: body.buyerEmail || null,
      message: body.message || null,
      preferredVisitDate: body.preferredVisitDate || null,
      enquirySource,
      consentGiven: Boolean(body.consentGiven),
    });

    const response = NextResponse.json(result, { status: 201 });
    if (isNew) {
      response.cookies.set(BUYER_SESSION_COOKIE, token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
      });
    }
    return response;
  } catch (err) {
    console.error("POST /api/enquiries error:", err);
    return NextResponse.json({ error: "Unable to record enquiry." }, { status: 400 });
  }
}
