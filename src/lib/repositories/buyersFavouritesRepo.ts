import crypto from "node:crypto";
import { getSqliteDb, toPlainRow, toPlainRows } from "@/lib/db/sqlite";
import { getPropertyBySlugOrId } from "./propertiesRepo";
import type { Buyer, LeadActivity, LeadStatus, Property } from "@/types/database";

interface RawBuyerRow {
  id: string;
  session_token: string | null;
  name: string | null;
  mobile: string | null;
  email: string | null;
  consent_given: number;
  lead_status: LeadStatus;
  follow_up_date: string | null;
  broker_notes: string | null;
  assigned_admin_id: string | null;
  created_at: string;
  updated_at: string;
}

export function getOrCreateBuyerBySession(sessionToken: string): Buyer {
  const db = getSqliteDb();
  const existing = toPlainRow<RawBuyerRow>(
    db.prepare("SELECT * FROM buyers WHERE session_token = ? LIMIT 1").get(sessionToken)
  );
  if (existing) {
    return {
      ...existing,
      consent_given: Boolean(existing.consent_given),
    };
  }

  const nowIso = new Date().toISOString();
  const id = `buyer-${crypto.randomUUID().slice(0, 12)}`;
  db.prepare(`
    INSERT INTO buyers (
      id, session_token, name, mobile, email, consent_given,
      lead_status, follow_up_date, broker_notes, assigned_admin_id,
      created_at, updated_at
    ) VALUES (?, ?, NULL, NULL, NULL, 0, 'New Lead', NULL, NULL, NULL, ?, ?)
  `).run(id, sessionToken, nowIso, nowIso);

  const created = toPlainRow<RawBuyerRow>(
    db.prepare("SELECT * FROM buyers WHERE id = ?").get(id)
  )!;
  return {
    ...created,
    consent_given: Boolean(created.consent_given),
  };
}

export function getBuyerProfileBySession(sessionToken: string | null): Buyer | null {
  if (!sessionToken) return null;
  const db = getSqliteDb();
  const row = toPlainRow<RawBuyerRow>(
    db.prepare("SELECT * FROM buyers WHERE session_token = ? LIMIT 1").get(sessionToken)
  );
  if (!row) return null;
  return {
    ...row,
    consent_given: Boolean(row.consent_given),
  };
}

export function getBuyerFavourites(sessionToken: string | null): {
  favouriteIds: string[];
  properties: Property[];
  buyer: Buyer | null;
} {
  if (!sessionToken) {
    return { favouriteIds: [], properties: [], buyer: null };
  }
  const db = getSqliteDb();
  const buyer = getBuyerProfileBySession(sessionToken);
  if (!buyer) {
    return { favouriteIds: [], properties: [], buyer: null };
  }

  const favRows = toPlainRows<{ property_id: string }>(
    db
      .prepare("SELECT property_id FROM favourites WHERE buyer_id = ? ORDER BY created_at DESC")
      .all(buyer.id)
  );

  const properties: Property[] = [];
  const favouriteIds: string[] = [];
  for (const row of favRows) {
    const prop = getPropertyBySlugOrId(row.property_id, { includeUnpublished: false });
    if (prop) {
      properties.push(prop);
      favouriteIds.push(prop.id);
    }
  }

  return { favouriteIds, properties, buyer };
}

export function toggleBuyerFavourite(
  sessionToken: string,
  propertyId: string
): { liked: boolean; likesCount: number; favouriteIds: string[] } {
  const db = getSqliteDb();
  const buyer = getOrCreateBuyerBySession(sessionToken);
  const prop = getPropertyBySlugOrId(propertyId, { includeUnpublished: false });
  if (!prop) {
    throw new Error("Property not found");
  }

  const existing = db
    .prepare("SELECT id FROM favourites WHERE buyer_id = ? AND property_id = ?")
    .get(buyer.id, prop.id) as { id: string } | undefined;

  let liked = false;
  if (existing) {
    db.prepare("DELETE FROM favourites WHERE id = ?").run(existing.id);
    db.prepare(
      "UPDATE properties SET likes_count = CASE WHEN likes_count > 0 THEN likes_count - 1 ELSE 0 END WHERE id = ?"
    ).run(prop.id);
    liked = false;
  } else {
    db.prepare("INSERT INTO favourites (id, buyer_id, property_id, created_at) VALUES (?, ?, ?, ?)").run(
      crypto.randomUUID(),
      buyer.id,
      prop.id,
      new Date().toISOString()
    );
    db.prepare("UPDATE properties SET likes_count = likes_count + 1 WHERE id = ?").run(prop.id);
    liked = true;
  }

  const updatedProp = db
    .prepare("SELECT likes_count FROM properties WHERE id = ?")
    .get(prop.id) as { likes_count: number };
  const favRows = toPlainRows<{ property_id: string }>(
    db.prepare("SELECT property_id FROM favourites WHERE buyer_id = ?").all(buyer.id)
  );

  return {
    liked,
    likesCount: Number(updatedProp?.likes_count || 0),
    favouriteIds: favRows.map((r) => r.property_id),
  };
}

export function saveBuyerProfileWithConsent(
  sessionToken: string,
  input: {
    name: string;
    mobile: string;
    email?: string | null;
    consentGiven: boolean;
  }
): Buyer {
  if (!input.consentGiven) {
    throw new Error("Explicit buyer consent is required before saving contact details with the broker.");
  }

  const db = getSqliteDb();
  const currentBuyer = getOrCreateBuyerBySession(sessionToken);
  const cleanMobile = input.mobile.replace(/\s+/g, "").trim();
  const cleanName = input.name.trim();
  const cleanEmail = input.email?.trim() || null;
  const nowIso = new Date().toISOString();

  // Check if an existing consented buyer has the same mobile number
  const existingByMobile = toPlainRow<RawBuyerRow>(
    db
      .prepare("SELECT * FROM buyers WHERE mobile = ? AND id != ? AND consent_given = 1 LIMIT 1")
      .get(cleanMobile, currentBuyer.id)
  );

  if (existingByMobile) {
    // Merge current session favourites & enquiries into existing buyer profile
    const sessionFavs = toPlainRows<{ property_id: string }>(
      db.prepare("SELECT property_id FROM favourites WHERE buyer_id = ?").all(currentBuyer.id)
    );
    for (const fav of sessionFavs) {
      db.prepare(
        "INSERT OR IGNORE INTO favourites (id, buyer_id, property_id, created_at) VALUES (?, ?, ?, ?)"
      ).run(crypto.randomUUID(), existingByMobile.id, fav.property_id, nowIso);
    }
    db.prepare("UPDATE enquiries SET buyer_id = ? WHERE buyer_id = ?").run(
      existingByMobile.id,
      currentBuyer.id
    );
    db.prepare("UPDATE buyers SET name = ?, email = COALESCE(?, email), updated_at = ? WHERE id = ?").run(
      cleanName,
      cleanEmail,
      nowIso,
      existingByMobile.id
    );
    // Keep session token attached to the primary buyer record
    db.prepare("DELETE FROM buyers WHERE id = ?").run(currentBuyer.id);
    db.prepare("UPDATE buyers SET session_token = ? WHERE id = ?").run(
      sessionToken,
      existingByMobile.id
    );

    const updated = toPlainRow<RawBuyerRow>(
      db.prepare("SELECT * FROM buyers WHERE id = ?").get(existingByMobile.id)
    )!;
    return { ...updated, consent_given: Boolean(updated.consent_given) };
  }

  db.prepare(`
    UPDATE buyers SET
      name = ?,
      mobile = ?,
      email = ?,
      consent_given = 1,
      updated_at = ?
    WHERE id = ?
  `).run(cleanName, cleanMobile, cleanEmail, nowIso, currentBuyer.id);

  const updated = toPlainRow<RawBuyerRow>(
    db.prepare("SELECT * FROM buyers WHERE id = ?").get(currentBuyer.id)
  )!;
  return { ...updated, consent_given: Boolean(updated.consent_given) };
}

export function listBuyersForAdmin(filters: {
  search?: string;
  leadStatus?: string;
  includeAnonymous?: boolean;
} = {}): { buyers: Buyer[]; anonymousShortlistCount: number } {
  const db = getSqliteDb();
  const anonRow = db
    .prepare(
      `SELECT COUNT(DISTINCT b.id) as count
       FROM buyers b
       INNER JOIN favourites f ON f.buyer_id = b.id
       WHERE b.consent_given = 0`
    )
    .get() as { count: number };

  const where: string[] = [];
  const args: string[] = [];

  if (!filters.includeAnonymous) {
    // Respect consent strictly: only display buyers who have consented to share info,
    // OR buyers with at least one favourite where we mask personal info cleanly.
    where.push(
      "(b.consent_given = 1 OR EXISTS (SELECT 1 FROM favourites f WHERE f.buyer_id = b.id))"
    );
  }
  if (filters.leadStatus && filters.leadStatus !== "All") {
    where.push("b.lead_status = ?");
    args.push(filters.leadStatus);
  }
  if (filters.search && filters.search.trim()) {
    const q = `%${filters.search.trim().toLowerCase()}%`;
    where.push(
      "((b.consent_given = 1 AND (LOWER(COALESCE(b.name, '')) LIKE ? OR LOWER(COALESCE(b.mobile, '')) LIKE ? OR LOWER(COALESCE(b.email, '')) LIKE ?)) OR LOWER(COALESCE(b.broker_notes, '')) LIKE ?)"
    );
    args.push(q, q, q, q);
  }

  const whereClause = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

  const rows = toPlainRows<RawBuyerRow>(
    db
      .prepare(`SELECT b.* FROM buyers b ${whereClause} ORDER BY b.consent_given DESC, b.updated_at DESC`)
      .all(...args)
  );

  const buyers: Buyer[] = rows.map((row) => {
    const favPropsRaw = toPlainRows<{
      id: string;
      title: string;
      property_code: string;
      price_display: string;
      location: string;
    }>(
      db
        .prepare(
          `SELECT p.id, p.title, p.property_code, p.price_display, p.location
           FROM favourites f
           INNER JOIN properties p ON p.id = f.property_id
           WHERE f.buyer_id = ?
           ORDER BY f.created_at DESC`
        )
        .all(row.id)
    );

    const enqPropsRaw = toPlainRows<{
      id: string;
      title: string;
      property_code: string;
    }>(
      db
        .prepare(
          `SELECT DISTINCT p.id, p.title, p.property_code
           FROM enquiries e
           INNER JOIN properties p ON p.id = e.property_id
           WHERE e.buyer_id = ?`
        )
        .all(row.id)
    );

    const enqCountRow = db
      .prepare("SELECT COUNT(*) as total FROM enquiries WHERE buyer_id = ?")
      .get(row.id) as { total: number };

    const consented = Boolean(row.consent_given);

    return {
      id: row.id,
      session_token: null, // never expose session token in admin CRM
      name: consented ? row.name : "Private Shortlist Visitor (No Contact Consent)",
      mobile: consented ? row.mobile : null,
      email: consented ? row.email : null,
      consent_given: consented,
      lead_status: row.lead_status,
      follow_up_date: row.follow_up_date,
      broker_notes: row.broker_notes,
      assigned_admin_id: row.assigned_admin_id,
      created_at: row.created_at,
      updated_at: row.updated_at,
      enquiries_count: Number(enqCountRow?.total || 0),
      favourites: favPropsRaw.map(
        (fp) =>
          ({
            id: fp.id,
            title: fp.title,
            property_code: fp.property_code,
            price_display: fp.price_display,
            location: fp.location,
          }) as Property
      ),
      interested_properties: enqPropsRaw.length > 0 ? enqPropsRaw : favPropsRaw.map((fp) => ({
        id: fp.id,
        title: fp.title,
        property_code: fp.property_code,
      })),
    };
  });

  return {
    buyers,
    anonymousShortlistCount: Number(anonRow?.count || 0),
  };
}

export function updateBuyerLead(
  buyerId: string,
  input: {
    leadStatus?: LeadStatus;
    followUpDate?: string | null;
    brokerNotes?: string | null;
    noteEntry?: string | null;
  },
  adminId: string | null
): Buyer | null {
  const db = getSqliteDb();
  const existing = toPlainRow<RawBuyerRow>(
    db.prepare("SELECT * FROM buyers WHERE id = ?").get(buyerId)
  );
  if (!existing) return null;

  const nowIso = new Date().toISOString();
  const nextStatus = input.leadStatus ?? existing.lead_status;
  const nextFollowUp =
    input.followUpDate !== undefined ? input.followUpDate || null : existing.follow_up_date;
  const nextNotes =
    input.brokerNotes !== undefined ? input.brokerNotes : existing.broker_notes;

  db.prepare(`
    UPDATE buyers SET
      lead_status = ?,
      follow_up_date = ?,
      broker_notes = ?,
      updated_at = ?
    WHERE id = ?
  `).run(nextStatus, nextFollowUp, nextNotes, nowIso, buyerId);

  // Also sync active enquiries for this buyer if status changed
  if (input.leadStatus) {
    db.prepare(
      "UPDATE enquiries SET lead_status = ?, follow_up_date = COALESCE(?, follow_up_date), updated_at = ? WHERE buyer_id = ?"
    ).run(nextStatus, nextFollowUp, nowIso, buyerId);
  }

  db.prepare(`
    INSERT INTO lead_activities (
      id, buyer_id, enquiry_id, admin_id, previous_status, new_status,
      note, follow_up_date, created_at
    ) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?)
  `).run(
    crypto.randomUUID(),
    buyerId,
    adminId,
    existing.lead_status,
    nextStatus,
    input.noteEntry ?? nextNotes ?? `Status updated to ${nextStatus}`,
    nextFollowUp,
    nowIso
  );

  const updated = toPlainRow<RawBuyerRow>(
    db.prepare("SELECT * FROM buyers WHERE id = ?").get(buyerId)
  )!;
  return { ...updated, consent_given: Boolean(updated.consent_given) };
}

export function getBuyerActivities(buyerId: string): LeadActivity[] {
  const db = getSqliteDb();
  return toPlainRows<LeadActivity>(
    db
      .prepare(
        `SELECT la.*, au.name as admin_name
         FROM lead_activities la
         LEFT JOIN admin_users au ON au.id = la.admin_id
         WHERE la.buyer_id = ?
         ORDER BY la.created_at DESC`
      )
      .all(buyerId)
  );
}

export function deleteBuyer(buyerId: string): boolean {
  const db = getSqliteDb();
  const favProps = toPlainRows<{ property_id: string }>(
    db.prepare("SELECT property_id FROM favourites WHERE buyer_id = ?").all(buyerId)
  );
  const res = db.prepare("DELETE FROM buyers WHERE id = ?").run(buyerId);
  if (Number(res.changes) > 0) {
    for (const fp of favProps) {
      db.prepare(
        "UPDATE properties SET likes_count = CASE WHEN likes_count > 0 THEN likes_count - 1 ELSE 0 END WHERE id = ?"
      ).run(fp.property_id);
    }
    return true;
  }
  return false;
}
