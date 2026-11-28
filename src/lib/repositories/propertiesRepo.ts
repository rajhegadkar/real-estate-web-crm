import crypto from "node:crypto";
import { getSqliteDb, toPlainRow, toPlainRows } from "@/lib/db/sqlite";
import { formatINR, parseJsonSafe, slugify } from "@/lib/utils";
import type {
  AvailabilityStatus,
  ConstructionStatus,
  FloorPlanRoom,
  ListingType,
  Property,
  PropertyCategory,
  PropertyImage,
  PropertyLandmark,
} from "@/types/database";

interface RawPropertyRow {
  id: string;
  property_code: string;
  slug: string;
  title: string;
  category: PropertyCategory;
  listing_type: ListingType;
  price: number;
  price_display: string;
  location: string;
  city: string;
  address: string;
  bhk: number | null;
  bhk_label: string | null;
  carpet_area: number;
  builtup_area: number;
  floor_info: string | null;
  facing: string | null;
  parking: string | null;
  construction_status: ConstructionStatus;
  availability_status: AvailabilityStatus;
  description: string;
  amenities: string;
  landmarks: string;
  floor_plan_url: string | null;
  floor_plan_details: string;
  is_featured: number;
  is_published: number;
  views_count: number;
  likes_count: number;
  enquiries_count: number;
  whatsapp_clicks_count: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

interface RawPropertyImageRow {
  id: string;
  property_id: string;
  image_url: string;
  caption: string | null;
  sort_order: number;
  is_primary: number;
  created_at: string;
}

function mapImages(rows: RawPropertyImageRow[]): PropertyImage[] {
  return rows.map((r) => ({
    id: r.id,
    property_id: r.property_id,
    image_url: r.image_url,
    caption: r.caption,
    sort_order: r.sort_order,
    is_primary: Boolean(r.is_primary),
    created_at: r.created_at,
  }));
}

function hydrateProperties(rows: RawPropertyRow[]): Property[] {
  if (rows.length === 0) return [];
  const db = getSqliteDb();
  const ids = rows.map((r) => r.id);
  const placeholders = ids.map(() => "?").join(", ");
  const imageRows = toPlainRows<RawPropertyImageRow>(
    db
      .prepare(
        `SELECT * FROM property_images WHERE property_id IN (${placeholders}) ORDER BY is_primary DESC, sort_order ASC`
      )
      .all(...ids)
  );

  const imageMap = new Map<string, PropertyImage[]>();
  for (const img of mapImages(imageRows)) {
    const arr = imageMap.get(img.property_id) || [];
    arr.push(img);
    imageMap.set(img.property_id, arr);
  }

  return rows.map((row) => ({
    id: row.id,
    property_code: row.property_code,
    slug: row.slug,
    title: row.title,
    category: row.category,
    listing_type: row.listing_type,
    price: Number(row.price),
    price_display: row.price_display,
    location: row.location,
    city: row.city,
    address: row.address,
    bhk: row.bhk !== null ? Number(row.bhk) : null,
    bhk_label: row.bhk_label || (row.bhk ? `${row.bhk} BHK` : row.category),
    carpet_area: Number(row.carpet_area),
    builtup_area: Number(row.builtup_area),
    floor_info: row.floor_info,
    facing: row.facing,
    parking: row.parking,
    construction_status: row.construction_status,
    availability_status: row.availability_status,
    description: row.description,
    amenities: parseJsonSafe<string[]>(row.amenities, []),
    landmarks: parseJsonSafe<PropertyLandmark[]>(row.landmarks, []),
    floor_plan_url: row.floor_plan_url,
    floor_plan_details: parseJsonSafe<FloorPlanRoom[]>(row.floor_plan_details, []),
    is_featured: Boolean(row.is_featured),
    is_published: Boolean(row.is_published),
    views_count: Number(row.views_count),
    likes_count: Number(row.likes_count),
    enquiries_count: Number(row.enquiries_count),
    whatsapp_clicks_count: Number(row.whatsapp_clicks_count),
    created_by: row.created_by,
    created_at: row.created_at,
    updated_at: row.updated_at,
    images: imageMap.get(row.id) || [],
  }));
}

export interface PropertyFilterParams {
  search?: string;
  category?: string;
  city?: string;
  location?: string;
  listingType?: string;
  minPrice?: number;
  maxPrice?: number;
  bhk?: string;
  minArea?: number;
  maxArea?: number;
  constructionStatus?: string;
  availabilityStatus?: string;
  featuredOnly?: boolean;
  publishedOnly?: boolean;
  newestOnly?: boolean;
  sortBy?: "newest" | "price_asc" | "price_desc" | "popular";
  page?: number;
  limit?: number;
}

export function listProperties(params: PropertyFilterParams = {}) {
  const db = getSqliteDb();
  const where: string[] = [];
  const args: (string | number)[] = [];

  if (params.publishedOnly !== false) {
    where.push("is_published = 1");
  }
  if (params.search && params.search.trim()) {
    const q = `%${params.search.trim().toLowerCase()}%`;
    where.push(
      "(LOWER(title) LIKE ? OR LOWER(location) LIKE ? OR LOWER(city) LIKE ? OR LOWER(property_code) LIKE ? OR LOWER(description) LIKE ?)"
    );
    args.push(q, q, q, q, q);
  }
  if (params.category && params.category !== "All") {
    if (params.category === "Rental Properties") {
      where.push("(category = ? OR listing_type = 'Rent')");
      args.push(params.category);
    } else {
      where.push("category = ?");
      args.push(params.category);
    }
  }
  if (params.city && params.city !== "All") {
    where.push("LOWER(city) = LOWER(?)");
    args.push(params.city);
  }
  if (params.location && params.location !== "All" && params.location.trim()) {
    const loc = `%${params.location.trim().toLowerCase()}%`;
    where.push("(LOWER(location) LIKE ? OR LOWER(city) LIKE ?)");
    args.push(loc, loc);
  }
  if (params.listingType && params.listingType !== "All") {
    where.push("listing_type = ?");
    args.push(params.listingType);
  }
  if (typeof params.minPrice === "number" && params.minPrice > 0) {
    where.push("price >= ?");
    args.push(params.minPrice);
  }
  if (typeof params.maxPrice === "number" && params.maxPrice > 0) {
    where.push("price <= ?");
    args.push(params.maxPrice);
  }
  if (params.bhk && params.bhk !== "All") {
    if (params.bhk === "5+" || params.bhk === "4+") {
      const minBhk = parseInt(params.bhk, 10);
      where.push("bhk >= ?");
      args.push(minBhk);
    } else if (params.bhk === "Commercial") {
      where.push("bhk IS NULL");
    } else {
      const numBhk = parseInt(params.bhk, 10);
      if (!Number.isNaN(numBhk)) {
        where.push("bhk = ?");
        args.push(numBhk);
      }
    }
  }
  if (typeof params.minArea === "number" && params.minArea > 0) {
    where.push("carpet_area >= ?");
    args.push(params.minArea);
  }
  if (typeof params.maxArea === "number" && params.maxArea > 0) {
    where.push("carpet_area <= ?");
    args.push(params.maxArea);
  }
  if (params.constructionStatus && params.constructionStatus !== "All") {
    where.push("construction_status = ?");
    args.push(params.constructionStatus);
  }
  if (params.availabilityStatus && params.availabilityStatus !== "All") {
    where.push("availability_status = ?");
    args.push(params.availabilityStatus);
  }
  if (params.featuredOnly) {
    where.push("is_featured = 1");
  }
  if (params.newestOnly) {
    const cutoff = new Date(Date.now() - 1000 * 60 * 60 * 24 * 30).toISOString();
    where.push("created_at >= ?");
    args.push(cutoff);
  }

  const whereClause = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

  let orderClause = "ORDER BY is_featured DESC, created_at DESC";
  if (params.sortBy === "newest") {
    orderClause = "ORDER BY created_at DESC";
  } else if (params.sortBy === "price_asc") {
    orderClause = "ORDER BY price ASC";
  } else if (params.sortBy === "price_desc") {
    orderClause = "ORDER BY price DESC";
  } else if (params.sortBy === "popular") {
    orderClause = "ORDER BY (likes_count * 3 + enquiries_count * 5 + views_count) DESC";
  }

  const countRow = db
    .prepare(`SELECT COUNT(*) as total FROM properties ${whereClause}`)
    .get(...args) as { total: number };

  const page = Math.max(1, params.page || 1);
  const limit = Math.max(1, Math.min(100, params.limit || 24));
  const offset = (page - 1) * limit;

  const rows = toPlainRows<RawPropertyRow>(
    db
      .prepare(`SELECT * FROM properties ${whereClause} ${orderClause} LIMIT ? OFFSET ?`)
      .all(...args, limit, offset)
  );

  return {
    items: hydrateProperties(rows),
    total: Number(countRow?.total || 0),
    page,
    limit,
  };
}

export function getPropertyFacets() {
  const db = getSqliteDb();
  const cities = toPlainRows<{ city: string }>(
    db
      .prepare("SELECT DISTINCT city FROM properties WHERE is_published = 1 ORDER BY city ASC")
      .all()
  ).map((r) => r.city);

  const categoryCountsRaw = toPlainRows<{ category: string; count: number }>(
    db
      .prepare(
        "SELECT category, COUNT(*) as count FROM properties WHERE is_published = 1 GROUP BY category"
      )
      .all()
  );

  const categoryCounts: Record<string, number> = {};
  for (const row of categoryCountsRaw) {
    categoryCounts[row.category] = Number(row.count);
  }
  const rentalCountRow = db
    .prepare(
      "SELECT COUNT(*) as count FROM properties WHERE is_published = 1 AND (category = 'Rental Properties' OR listing_type = 'Rent')"
    )
    .get() as { count: number };
  if (rentalCountRow) {
    categoryCounts["Rental Properties"] = Number(rentalCountRow.count);
  }

  return { cities, categoryCounts };
}

export function getPropertyBySlugOrId(
  idOrSlug: string,
  options: { includeUnpublished?: boolean; incrementView?: boolean } = {}
): Property | null {
  const db = getSqliteDb();
  const pubCondition = options.includeUnpublished ? "" : "AND is_published = 1";
  const row = toPlainRow<RawPropertyRow>(
    db
      .prepare(
        `SELECT * FROM properties WHERE (id = ? OR slug = ? OR LOWER(property_code) = LOWER(?)) ${pubCondition} LIMIT 1`
      )
      .get(idOrSlug, idOrSlug, idOrSlug)
  );
  if (!row) return null;

  if (options.incrementView) {
    db.prepare("UPDATE properties SET views_count = views_count + 1 WHERE id = ?").run(row.id);
    row.views_count += 1;
  }

  return hydrateProperties([row])[0] || null;
}

export function getSimilarProperties(property: Property, limit = 3): Property[] {
  const db = getSqliteDb();
  const rows = toPlainRows<RawPropertyRow>(
    db
      .prepare(
        `SELECT * FROM properties
         WHERE is_published = 1 AND id != ?
         ORDER BY
           CASE WHEN category = ? THEN 0 ELSE 1 END,
           CASE WHEN city = ? THEN 0 ELSE 1 END,
           ABS(price - ?) ASC
         LIMIT ?`
      )
      .all(property.id, property.category, property.city, property.price, limit)
  );
  return hydrateProperties(rows);
}

export interface PropertyUpsertInput {
  property_code?: string;
  title: string;
  category: PropertyCategory;
  listing_type: ListingType;
  price: number;
  price_display?: string;
  location: string;
  city: string;
  address: string;
  bhk?: number | null;
  bhk_label?: string;
  carpet_area: number;
  builtup_area: number;
  floor_info?: string | null;
  facing?: string | null;
  parking?: string | null;
  construction_status: ConstructionStatus;
  availability_status: AvailabilityStatus;
  description: string;
  amenities: string[];
  landmarks?: PropertyLandmark[];
  floor_plan_url?: string | null;
  floor_plan_details?: FloorPlanRoom[];
  is_featured?: boolean;
  is_published?: boolean;
  images?: { url: string; caption?: string; is_primary?: boolean }[];
}

function generateNextPropertyCode(): string {
  const db = getSqliteDb();
  const row = db
    .prepare("SELECT COUNT(*) as total FROM properties")
    .get() as { total: number };
  const num = 101 + Number(row?.total || 0);
  let candidate = `RTP-${num}`;
  let suffix = 1;
  while (
    db.prepare("SELECT 1 FROM properties WHERE property_code = ?").get(candidate)
  ) {
    candidate = `RTP-${num + suffix}`;
    suffix++;
  }
  return candidate;
}

export function createProperty(input: PropertyUpsertInput, adminId: string | null): Property {
  const db = getSqliteDb();
  const id = `prop-${crypto.randomUUID().slice(0, 12)}`;
  const propertyCode = input.property_code?.trim() || generateNextPropertyCode();
  const baseSlug = slugify(`${input.title}-${input.city}`);
  let slug = baseSlug || id;
  if (db.prepare("SELECT 1 FROM properties WHERE slug = ?").get(slug)) {
    slug = `${slug}-${crypto.randomUUID().slice(0, 4)}`;
  }

  const nowIso = new Date().toISOString();
  const priceNum = Math.max(0, Math.round(Number(input.price)));
  const priceDisplay = input.price_display?.trim() || formatINR(priceNum, input.listing_type);
  const bhkVal = input.bhk !== undefined && input.bhk !== null && String(input.bhk) !== "" ? Number(input.bhk) : null;
  const bhkLabel = input.bhk_label?.trim() || (bhkVal ? `${bhkVal} BHK` : input.category);

  db.prepare(`
    INSERT INTO properties (
      id, property_code, slug, title, category, listing_type, price, price_display,
      location, city, address, bhk, bhk_label, carpet_area, builtup_area,
      floor_info, facing, parking, construction_status, availability_status,
      description, amenities, landmarks, floor_plan_url, floor_plan_details,
      is_featured, is_published, views_count, likes_count, enquiries_count,
      whatsapp_clicks_count, created_by, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, 0, ?, ?, ?)
  `).run(
    id,
    propertyCode,
    slug,
    input.title.trim(),
    input.category,
    input.listing_type,
    priceNum,
    priceDisplay,
    input.location.trim(),
    input.city.trim(),
    input.address.trim(),
    bhkVal,
    bhkLabel,
    Math.round(Number(input.carpet_area)),
    Math.round(Number(input.builtup_area)),
    input.floor_info?.trim() || null,
    input.facing?.trim() || null,
    input.parking?.trim() || null,
    input.construction_status,
    input.availability_status,
    input.description.trim(),
    JSON.stringify(input.amenities || []),
    JSON.stringify(input.landmarks || []),
    input.floor_plan_url || null,
    JSON.stringify(input.floor_plan_details || []),
    input.is_featured ? 1 : 0,
    input.is_published !== false ? 1 : 0,
    adminId,
    nowIso,
    nowIso
  );

  const images =
    input.images && input.images.length > 0
      ? input.images
      : [
          {
            url: "/images/properties/apartment-interior.jpg",
            caption: input.title,
            is_primary: true,
          },
        ];

  const insertImage = db.prepare(`
    INSERT INTO property_images (id, property_id, image_url, caption, sort_order, is_primary, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  images.forEach((img, idx) => {
    insertImage.run(
      crypto.randomUUID(),
      id,
      img.url,
      img.caption || null,
      idx,
      img.is_primary || idx === 0 ? 1 : 0,
      nowIso
    );
  });

  return getPropertyBySlugOrId(id, { includeUnpublished: true })!;
}

export function updateProperty(id: string, input: Partial<PropertyUpsertInput>): Property | null {
  const db = getSqliteDb();
  const existing = getPropertyBySlugOrId(id, { includeUnpublished: true });
  if (!existing) return null;

  const nowIso = new Date().toISOString();
  const listingType = input.listing_type ?? existing.listing_type;
  const priceNum =
    input.price !== undefined ? Math.max(0, Math.round(Number(input.price))) : existing.price;
  const priceDisplay =
    input.price_display !== undefined
      ? input.price_display.trim() || formatINR(priceNum, listingType)
      : input.price !== undefined
      ? formatINR(priceNum, listingType)
      : existing.price_display;

  const bhkVal =
    input.bhk !== undefined
      ? input.bhk !== null && String(input.bhk) !== ""
        ? Number(input.bhk)
        : null
      : existing.bhk;

  db.prepare(`
    UPDATE properties SET
      property_code = ?,
      title = ?,
      category = ?,
      listing_type = ?,
      price = ?,
      price_display = ?,
      location = ?,
      city = ?,
      address = ?,
      bhk = ?,
      bhk_label = ?,
      carpet_area = ?,
      builtup_area = ?,
      floor_info = ?,
      facing = ?,
      parking = ?,
      construction_status = ?,
      availability_status = ?,
      description = ?,
      amenities = ?,
      landmarks = ?,
      floor_plan_url = ?,
      floor_plan_details = ?,
      is_featured = ?,
      is_published = ?,
      updated_at = ?
    WHERE id = ?
  `).run(
    input.property_code?.trim() ?? existing.property_code,
    input.title?.trim() ?? existing.title,
    input.category ?? existing.category,
    listingType,
    priceNum,
    priceDisplay,
    input.location?.trim() ?? existing.location,
    input.city?.trim() ?? existing.city,
    input.address?.trim() ?? existing.address,
    bhkVal,
    input.bhk_label?.trim() ?? (bhkVal ? `${bhkVal} BHK` : existing.bhk_label),
    input.carpet_area !== undefined ? Math.round(Number(input.carpet_area)) : existing.carpet_area,
    input.builtup_area !== undefined ? Math.round(Number(input.builtup_area)) : existing.builtup_area,
    input.floor_info !== undefined ? input.floor_info : existing.floor_info,
    input.facing !== undefined ? input.facing : existing.facing,
    input.parking !== undefined ? input.parking : existing.parking,
    input.construction_status ?? existing.construction_status,
    input.availability_status ?? existing.availability_status,
    input.description?.trim() ?? existing.description,
    JSON.stringify(input.amenities ?? existing.amenities),
    JSON.stringify(input.landmarks ?? existing.landmarks),
    input.floor_plan_url !== undefined ? input.floor_plan_url : existing.floor_plan_url,
    JSON.stringify(input.floor_plan_details ?? existing.floor_plan_details),
    (input.is_featured !== undefined ? input.is_featured : existing.is_featured) ? 1 : 0,
    (input.is_published !== undefined ? input.is_published : existing.is_published) ? 1 : 0,
    nowIso,
    existing.id
  );

  if (input.images) {
    db.prepare("DELETE FROM property_images WHERE property_id = ?").run(existing.id);
    const insertImage = db.prepare(`
      INSERT INTO property_images (id, property_id, image_url, caption, sort_order, is_primary, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const hasExplicitPrimary = input.images.some((i) => i.is_primary);
    input.images.forEach((img, idx) => {
      insertImage.run(
        crypto.randomUUID(),
        existing.id,
        img.url,
        img.caption || null,
        idx,
        img.is_primary || (!hasExplicitPrimary && idx === 0) ? 1 : 0,
        nowIso
      );
    });
  }

  return getPropertyBySlugOrId(existing.id, { includeUnpublished: true });
}

export function deleteProperty(id: string): boolean {
  const db = getSqliteDb();
  const res = db.prepare("DELETE FROM properties WHERE id = ?").run(id);
  return Number(res.changes) > 0;
}
