import crypto from "node:crypto";
import { getSqliteDb, toPlainRow, toPlainRows } from "@/lib/db/sqlite";
import {
  buildGeneralWhatsAppMessage,
  buildPropertyWhatsAppMessage,
  buildWhatsAppUrl,
} from "@/lib/utils";
import {
  getBuyerProfileBySession,
  getOrCreateBuyerBySession,
  saveBuyerProfileWithConsent,
} from "./buyersFavouritesRepo";
import { getPropertyBySlugOrId } from "./propertiesRepo";
import { getSiteSettings } from "./settingsRepo";
import type { Enquiry, EnquirySource, LeadStatus } from "@/types/database";

interface RawEnquiryRow {
  id: string;
  enquiry_code: string;
  buyer_id: string | null;
  property_id: string | null;
  buyer_name: string | null;
  buyer_mobile: string | null;
  buyer_email: string | null;
  message: string | null;
  enquiry_source: EnquirySource;
  lead_status: LeadStatus;
  follow_up_date: string | null;
  broker_notes: string | null;
  preferred_visit_date: string | null;
  whatsapp_redirect_url: string | null;
  consent_given: number;
  created_at: string;
  updated_at: string;
  property_title?: string | null;
  property_code?: string | null;
  property_location?: string | null;
  property_price_display?: string | null;
}

function generateNextEnquiryCode(): string {
  const db = getSqliteDb();
  const row = db.prepare("SELECT COUNT(*) as total FROM enquiries").get() as { total: number };
  const num = 101 + Number(row?.total || 0);
  let candidate = `ENQ-2026-${num}`;
  let suffix = 1;
  while (db.prepare("SELECT 1 FROM enquiries WHERE enquiry_code = ?").get(candidate)) {
    candidate = `ENQ-2026-${num + suffix}`;
    suffix++;
  }
  return candidate;
}

export interface CreateEnquiryInput {
  sessionToken: string;
  propertyId?: string | null;
  buyerName?: string | null;
  buyerMobile?: string | null;
  buyerEmail?: string | null;
  message?: string | null;
  preferredVisitDate?: string | null;
  enquirySource: EnquirySource;
  consentGiven?: boolean;
}

export function createEnquiry(input: CreateEnquiryInput): {
  enquiry: Enquiry;
  whatsappUrl: string | null;
} {
  const db = getSqliteDb();
  const settings = getSiteSettings();
  const nowIso = new Date().toISOString();

  const property = input.propertyId
    ? getPropertyBySlugOrId(input.propertyId, { includeUnpublished: false })
    : null;

  let buyerId: string | null = null;
  let recordedName: string | null = null;
  let recordedMobile: string | null = null;
  let recordedEmail: string | null = null;
  let effectiveConsent = Boolean(input.consentGiven);

  const hasSubmittedContact = Boolean(input.buyerName?.trim() && input.buyerMobile?.trim());

  if (hasSubmittedContact && input.consentGiven) {
    const buyer = saveBuyerProfileWithConsent(input.sessionToken, {
      name: input.buyerName!.trim(),
      mobile: input.buyerMobile!.trim(),
      email: input.buyerEmail?.trim() || null,
      consentGiven: true,
    });
    buyerId = buyer.id;
    recordedName = buyer.name;
    recordedMobile = buyer.mobile;
    recordedEmail = buyer.email;
    effectiveConsent = true;
  } else {
    // Check if this session already consented previously
    const existingSessionBuyer = getBuyerProfileBySession(input.sessionToken);
    if (existingSessionBuyer && existingSessionBuyer.consent_given) {
      buyerId = existingSessionBuyer.id;
      recordedName = existingSessionBuyer.name;
      recordedMobile = existingSessionBuyer.mobile;
      recordedEmail = existingSessionBuyer.email;
      effectiveConsent = true;
    } else {
      // Anonymous tracking (no unconsented contact info exposed or stored)
      const anonBuyer = getOrCreateBuyerBySession(input.sessionToken);
      buyerId = anonBuyer.id;
      effectiveConsent = false;
    }
  }

  let whatsappUrl: string | null = null;
  if (input.enquirySource === "WhatsApp") {
    const waMessage = property
      ? buildPropertyWhatsAppMessage({
          propertyName: property.title,
          propertyId: property.property_code,
          location: property.location,
          price: property.price_display,
          buyerName: recordedName,
        })
      : buildGeneralWhatsAppMessage(settings.company_name, recordedName);
    whatsappUrl = buildWhatsAppUrl(settings.whatsapp_number, waMessage);
  }

  const enquiryId = `enq-${crypto.randomUUID().slice(0, 12)}`;
  const enquiryCode = generateNextEnquiryCode();

  const defaultMessage =
    input.message?.trim() ||
    (input.enquirySource === "WhatsApp"
      ? property
        ? `Initiated WhatsApp enquiry for ${property.title} (${property.property_code}).`
        : "Initiated general WhatsApp brokerage enquiry."
      : "Submitted property enquiry.");

  db.prepare(`
    INSERT INTO enquiries (
      id, enquiry_code, buyer_id, property_id, buyer_name, buyer_mobile,
      buyer_email, message, enquiry_source, lead_status, follow_up_date,
      broker_notes, preferred_visit_date, whatsapp_redirect_url,
      consent_given, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'New Lead', NULL, NULL, ?, ?, ?, ?, ?)
  `).run(
    enquiryId,
    enquiryCode,
    buyerId,
    property?.id || null,
    recordedName,
    recordedMobile,
    recordedEmail,
    defaultMessage,
    input.enquirySource,
    input.preferredVisitDate || null,
    whatsappUrl,
    effectiveConsent ? 1 : 0,
    nowIso,
    nowIso
  );

  if (property) {
    if (input.enquirySource === "WhatsApp") {
      db.prepare(
        "UPDATE properties SET enquiries_count = enquiries_count + 1, whatsapp_clicks_count = whatsapp_clicks_count + 1 WHERE id = ?"
      ).run(property.id);
    } else {
      db.prepare("UPDATE properties SET enquiries_count = enquiries_count + 1 WHERE id = ?").run(
        property.id
      );
    }
  }

  const created = getEnquiryById(enquiryId)!;
  return { enquiry: created, whatsappUrl };
}

export function getEnquiryById(id: string): Enquiry | null {
  const db = getSqliteDb();
  const row = toPlainRow<RawEnquiryRow>(
    db
      .prepare(
        `SELECT e.*, p.title as property_title, p.property_code as property_code,
                p.location as property_location, p.price_display as property_price_display
         FROM enquiries e
         LEFT JOIN properties p ON p.id = e.property_id
         WHERE e.id = ?`
      )
      .get(id)
  );
  if (!row) return null;
  return {
    ...row,
    consent_given: Boolean(row.consent_given),
  };
}

export interface EnquiryListParams {
  search?: string;
  source?: string;
  leadStatus?: string;
  propertyId?: string;
  sortBy?: "newest" | "oldest" | "status";
  page?: number;
  limit?: number;
}

export function listEnquiriesForAdmin(params: EnquiryListParams = {}) {
  const db = getSqliteDb();
  const where: string[] = [];
  const args: (string | number)[] = [];

  if (params.search && params.search.trim()) {
    const q = `%${params.search.trim().toLowerCase()}%`;
    where.push(
      `(LOWER(e.enquiry_code) LIKE ? OR LOWER(COALESCE(e.buyer_name, '')) LIKE ? OR LOWER(COALESCE(e.buyer_mobile, '')) LIKE ? OR LOWER(COALESCE(p.title, '')) LIKE ? OR LOWER(COALESCE(p.property_code, '')) LIKE ?)`
    );
    args.push(q, q, q, q, q);
  }
  if (params.source && params.source !== "All") {
    where.push("e.enquiry_source = ?");
    args.push(params.source);
  }
  if (params.leadStatus && params.leadStatus !== "All") {
    where.push("e.lead_status = ?");
    args.push(params.leadStatus);
  }
  if (params.propertyId && params.propertyId !== "All") {
    where.push("e.property_id = ?");
    args.push(params.propertyId);
  }

  const whereClause = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

  let orderClause = "ORDER BY e.created_at DESC";
  if (params.sortBy === "oldest") {
    orderClause = "ORDER BY e.created_at ASC";
  } else if (params.sortBy === "status") {
    orderClause = "ORDER BY e.lead_status ASC, e.created_at DESC";
  }

  const countRow = db
    .prepare(
      `SELECT COUNT(*) as total
       FROM enquiries e
       LEFT JOIN properties p ON p.id = e.property_id
       ${whereClause}`
    )
    .get(...args) as { total: number };

  const page = Math.max(1, params.page || 1);
  const limit = Math.max(1, Math.min(500, params.limit || 20));
  const offset = (page - 1) * limit;

  const rows = toPlainRows<RawEnquiryRow>(
    db
      .prepare(
        `SELECT e.*, p.title as property_title, p.property_code as property_code,
                p.location as property_location, p.price_display as property_price_display
         FROM enquiries e
         LEFT JOIN properties p ON p.id = e.property_id
         ${whereClause}
         ${orderClause}
         LIMIT ? OFFSET ?`
      )
      .all(...args, limit, offset)
  );

  const items: Enquiry[] = rows.map((row) => ({
    ...row,
    buyer_name: row.consent_given ? row.buyer_name : "Anonymous Visitor (No Consent)",
    buyer_mobile: row.consent_given ? row.buyer_mobile : null,
    buyer_email: row.consent_given ? row.buyer_email : null,
    consent_given: Boolean(row.consent_given),
  }));

  return {
    items,
    total: Number(countRow?.total || 0),
    page,
    limit,
  };
}

export function updateEnquiryLead(
  enquiryId: string,
  input: {
    leadStatus?: LeadStatus;
    followUpDate?: string | null;
    brokerNotes?: string | null;
  },
  adminId: string | null
): Enquiry | null {
  const db = getSqliteDb();
  const existing = getEnquiryById(enquiryId);
  if (!existing) return null;

  const nowIso = new Date().toISOString();
  const nextStatus = input.leadStatus ?? existing.lead_status;
  const nextFollowUp =
    input.followUpDate !== undefined ? input.followUpDate || null : existing.follow_up_date;
  const nextNotes =
    input.brokerNotes !== undefined ? input.brokerNotes : existing.broker_notes;

  db.prepare(`
    UPDATE enquiries SET
      lead_status = ?,
      follow_up_date = ?,
      broker_notes = ?,
      updated_at = ?
    WHERE id = ?
  `).run(nextStatus, nextFollowUp, nextNotes, nowIso, enquiryId);

  if (existing.buyer_id) {
    db.prepare(
      "UPDATE buyers SET lead_status = ?, follow_up_date = COALESCE(?, follow_up_date), broker_notes = COALESCE(?, broker_notes), updated_at = ? WHERE id = ?"
    ).run(nextStatus, nextFollowUp, nextNotes, nowIso, existing.buyer_id);
  }

  db.prepare(`
    INSERT INTO lead_activities (
      id, buyer_id, enquiry_id, admin_id, previous_status, new_status,
      note, follow_up_date, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    crypto.randomUUID(),
    existing.buyer_id,
    enquiryId,
    adminId,
    existing.lead_status,
    nextStatus,
    nextNotes ?? `Enquiry updated to ${nextStatus}`,
    nextFollowUp,
    nowIso
  );

  return getEnquiryById(enquiryId);
}

export function deleteEnquiry(enquiryId: string): boolean {
  const db = getSqliteDb();
  const res = db.prepare("DELETE FROM enquiries WHERE id = ?").run(enquiryId);
  return Number(res.changes) > 0;
}
