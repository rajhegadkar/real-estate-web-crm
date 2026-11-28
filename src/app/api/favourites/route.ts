import { NextRequest, NextResponse } from "next/server";
import {
  BUYER_SESSION_COOKIE,
  getBuyerSessionTokenOnly,
  getOrCreateBuyerSessionToken,
} from "@/lib/auth";
import {
  getBuyerFavourites,
  saveBuyerProfileWithConsent,
  toggleBuyerFavourite,
} from "@/lib/repositories/buyersFavouritesRepo";

export async function GET() {
  try {
    const token = await getBuyerSessionTokenOnly();
    const data = getBuyerFavourites(token);
    return NextResponse.json({
      favouriteIds: data.favouriteIds,
      properties: data.properties,
      profile:
        data.buyer && data.buyer.consent_given
          ? {
              name: data.buyer.name,
              mobile: data.buyer.mobile,
              email: data.buyer.email,
              consentGiven: true,
            }
          : null,
    });
  } catch (err) {
    console.error("GET /api/favourites error:", err);
    return NextResponse.json({ error: "Failed to load favourites." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { token, isNew } = await getOrCreateBuyerSessionToken();
    const body = await req.json();

    if (body.action === "save_profile") {
      if (!body.name?.trim() || !body.mobile?.trim()) {
        return NextResponse.json(
          { error: "Name and mobile number are required to save your profile." },
          { status: 400 }
        );
      }
      if (!body.consentGiven) {
        return NextResponse.json(
          { error: "Please check the consent box before sharing contact details with our broker." },
          { status: 400 }
        );
      }
      const buyer = saveBuyerProfileWithConsent(token, {
        name: body.name,
        mobile: body.mobile,
        email: body.email || null,
        consentGiven: true,
      });

      const response = NextResponse.json({
        success: true,
        profile: {
          name: buyer.name,
          mobile: buyer.mobile,
          email: buyer.email,
          consentGiven: true,
        },
      });
      if (isNew) {
        response.cookies.set(BUYER_SESSION_COOKIE, token, {
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          maxAge: 60 * 60 * 24 * 365,
        });
      }
      return response;
    }

    if (!body.propertyId) {
      return NextResponse.json({ error: "propertyId is required." }, { status: 400 });
    }

    const result = toggleBuyerFavourite(token, body.propertyId);
    const response = NextResponse.json(result);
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
    const msg = err instanceof Error ? err.message : "Failed to update favourites.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
