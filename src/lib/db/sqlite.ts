import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type { DatabaseSync as DatabaseSyncType } from "node:sqlite";
import { hashPassword } from "@/lib/auth";
import {
  SEED_BUYERS,
  SEED_CATEGORIES_CONFIG,
  SEED_ENQUIRIES,
  SEED_PROPERTIES,
  SEED_TESTIMONIALS,
  SEED_WHY_CHOOSE_US,
} from "./seedData";

declare global {
  var __aureliaSqliteDb: DatabaseSyncType | undefined;
}

export function toPlainRow<T = Record<string, unknown>>(row: unknown): T | null {
  if (!row || typeof row !== "object") return null;
  return { ...(row as Record<string, unknown>) } as T;
}

export function toPlainRows<T = Record<string, unknown>>(rows: unknown[]): T[] {
  return rows.map((r) => ({ ...(r as Record<string, unknown>) }) as T);
}

function createSchema(db: DatabaseSyncType) {
  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('super_admin', 'broker', 'agent')) DEFAULT 'broker',
      password_hash TEXT NOT NULL,
      phone TEXT,
      avatar_url TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS properties (
      id TEXT PRIMARY KEY,
      property_code TEXT UNIQUE NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      listing_type TEXT NOT NULL CHECK (listing_type IN ('Sale', 'Rent')) DEFAULT 'Sale',
      price INTEGER NOT NULL,
      price_display TEXT NOT NULL,
      location TEXT NOT NULL,
      city TEXT NOT NULL,
      address TEXT NOT NULL,
      bhk INTEGER,
      bhk_label TEXT,
      carpet_area INTEGER NOT NULL,
      builtup_area INTEGER NOT NULL,
      floor_info TEXT,
      facing TEXT,
      parking TEXT,
      construction_status TEXT NOT NULL DEFAULT 'Ready to Move',
      availability_status TEXT NOT NULL DEFAULT 'Available',
      description TEXT NOT NULL,
      amenities TEXT NOT NULL DEFAULT '[]',
      landmarks TEXT NOT NULL DEFAULT '[]',
      floor_plan_url TEXT,
      floor_plan_details TEXT NOT NULL DEFAULT '[]',
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1,
      views_count INTEGER NOT NULL DEFAULT 0,
      likes_count INTEGER NOT NULL DEFAULT 0,
      enquiries_count INTEGER NOT NULL DEFAULT 0,
      whatsapp_clicks_count INTEGER NOT NULL DEFAULT 0,
      created_by TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_properties_category ON properties(category);
    CREATE INDEX IF NOT EXISTS idx_properties_city ON properties(city);
    CREATE INDEX IF NOT EXISTS idx_properties_price ON properties(price);
    CREATE INDEX IF NOT EXISTS idx_properties_published ON properties(is_published);

    CREATE TABLE IF NOT EXISTS property_images (
      id TEXT PRIMARY KEY,
      property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
      image_url TEXT NOT NULL,
      caption TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_primary INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_property_images_property ON property_images(property_id);

    CREATE TABLE IF NOT EXISTS buyers (
      id TEXT PRIMARY KEY,
      session_token TEXT UNIQUE,
      name TEXT,
      mobile TEXT,
      email TEXT,
      consent_given INTEGER NOT NULL DEFAULT 0,
      lead_status TEXT NOT NULL DEFAULT 'New Lead',
      follow_up_date TEXT,
      broker_notes TEXT,
      assigned_admin_id TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS favourites (
      id TEXT PRIMARY KEY,
      buyer_id TEXT NOT NULL REFERENCES buyers(id) ON DELETE CASCADE,
      property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      UNIQUE(buyer_id, property_id)
    );

    CREATE INDEX IF NOT EXISTS idx_favourites_buyer ON favourites(buyer_id);
    CREATE INDEX IF NOT EXISTS idx_favourites_property ON favourites(property_id);

    CREATE TABLE IF NOT EXISTS enquiries (
      id TEXT PRIMARY KEY,
      enquiry_code TEXT UNIQUE NOT NULL,
      buyer_id TEXT REFERENCES buyers(id) ON DELETE SET NULL,
      property_id TEXT REFERENCES properties(id) ON DELETE SET NULL,
      buyer_name TEXT,
      buyer_mobile TEXT,
      buyer_email TEXT,
      message TEXT,
      enquiry_source TEXT NOT NULL,
      lead_status TEXT NOT NULL DEFAULT 'New Lead',
      follow_up_date TEXT,
      broker_notes TEXT,
      preferred_visit_date TEXT,
      whatsapp_redirect_url TEXT,
      consent_given INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_enquiries_property ON enquiries(property_id);
    CREATE INDEX IF NOT EXISTS idx_enquiries_buyer ON enquiries(buyer_id);

    CREATE TABLE IF NOT EXISTS lead_activities (
      id TEXT PRIMARY KEY,
      buyer_id TEXT REFERENCES buyers(id) ON DELETE CASCADE,
      enquiry_id TEXT REFERENCES enquiries(id) ON DELETE CASCADE,
      admin_id TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
      previous_status TEXT,
      new_status TEXT,
      note TEXT,
      follow_up_date TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      id TEXT PRIMARY KEY,
      company_name TEXT NOT NULL,
      tagline TEXT NOT NULL,
      logo_url TEXT,
      business_address TEXT NOT NULL,
      phone_number TEXT NOT NULL,
      whatsapp_number TEXT NOT NULL,
      email TEXT NOT NULL,
      broker_name TEXT NOT NULL,
      broker_title TEXT NOT NULL,
      broker_rera_id TEXT NOT NULL,
      broker_bio TEXT NOT NULL,
      broker_image_url TEXT,
      hero_title TEXT NOT NULL,
      hero_subtitle TEXT NOT NULL,
      hero_image_url TEXT,
      why_choose_us TEXT NOT NULL DEFAULT '[]',
      testimonials TEXT NOT NULL DEFAULT '[]',
      social_links TEXT NOT NULL DEFAULT '{}',
      categories_config TEXT NOT NULL DEFAULT '[]',
      seo_title TEXT NOT NULL,
      seo_description TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
}

function seedDatabase(db: DatabaseSyncType) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const existingAdmin = db.prepare("SELECT COUNT(*) as count FROM admin_users").get() as {
      count: number;
    };
    if (existingAdmin && existingAdmin.count > 0) {
      db.exec("COMMIT");
      return;
    }

  const now = new Date();
  const nowIso = now.toISOString();

  const superAdminId = "admin-super-1";
  const brokerAdminId = "admin-broker-2";
  const defaultEmail = process.env.ADMIN_SEED_EMAIL || "admin@royaltechproperties.in";
  const defaultPassword = process.env.ADMIN_SEED_PASSWORD || "RoyalTech@2026";

  const insertAdmin = db.prepare(`
    INSERT INTO admin_users (id, email, name, role, password_hash, phone, avatar_url, is_active, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertAdmin.run(
    superAdminId,
    defaultEmail,
    "Fahem Buniyad Kazi",
    "super_admin",
    hashPassword(defaultPassword),
    "+91 88889 92323",
    "/images/properties/office-space.jpg",
    1,
    nowIso
  );
  insertAdmin.run(
    brokerAdminId,
    "danish@royaltechproperties.in",
    "Mohammad Buniyad Danish",
    "broker",
    hashPassword("Broker@2026"),
    "+91 88886 62323",
    null,
    1,
    nowIso
  );

  // Seed Site Settings
  db.prepare(`
    INSERT INTO site_settings (
      id, company_name, tagline, logo_url, business_address, phone_number,
      whatsapp_number, email, broker_name, broker_title, broker_rera_id,
      broker_bio, broker_image_url, hero_title, hero_subtitle, hero_image_url,
      why_choose_us, testimonials, social_links, categories_config,
      seo_title, seo_description, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    "default",
    "Royal Tech Properties Pvt. Ltd.",
    "Property Management & Real Estate • Pune",
    null,
    "Office No. 404, Siddheshhila Elae Theia Business Park, Kate Wasti Rd, Opp. Vcc Viara, Punawale, Pimpri-Chinchwad, Pune, Maharashtra 411033",
    "+91 88889 92323",
    "918888992323",
    "envizigroup@gmail.com",
    "Fahem Buniyad Kazi & Mohammad Buniyad Danish",
    "Directors • Royal Tech Properties Pvt. Ltd.",
    "CIN: U45309PN2016PTC158991",
    "Incorporated in 2016 (CIN: U45309PN2016PTC158991) and serving Pimpri-Chinchwad and Pune since 2008, Royal Tech Properties Pvt. Ltd. is led by Directors Fahem Buniyad Kazi and Mohammad Buniyad Danish. Rated 4.6★ across 207+ Google reviews, we provide 1, 2, 3 & 4 BHK flat sales, rentals, row houses, commercial office spaces, online rent agreements, online police verification, and complete property management.",
    "/images/properties/office-space.jpg",
    "Find Your Perfect Property",
    "Royal Tech Properties Pvt. Ltd. — 4.6★ rated Pune & Pimpri-Chinchwad real estate & property management specialists for 1–4 BHK flats, row houses, commercial offices, and online rent agreements.",
    "/images/hero-villa.jpg",
    JSON.stringify(SEED_WHY_CHOOSE_US),
    JSON.stringify(SEED_TESTIMONIALS),
    JSON.stringify({
      instagram: "https://www.instagram.com/",
      linkedin: "https://royaltechproperties.in",
      facebook: "https://www.facebook.com/",
      youtube: "https://www.google.com/maps/place/Royal+Tech+Properties+Pvt.Ltd./data=!4m2!3m1!1s0x0:0x30cf2f8f21018300",
    }),
    JSON.stringify(SEED_CATEGORIES_CONFIG),
    "Royal Tech Properties Pvt. Ltd. | Punawale, Wakad & Pune Real Estate",
    "Rated 4.6★ (207+ Google Reviews). 1, 2, 3 & 4 BHK Flats, Row Houses, Commercial Office Spaces, Online Rent Agreements & Police Verification in Punawale, Thergaon, Wakad, Pimpri-Chinchwad, Pune.",
    nowIso
  );

  // Seed Properties & Images
  const insertProperty = db.prepare(`
    INSERT INTO properties (
      id, property_code, slug, title, category, listing_type, price, price_display,
      location, city, address, bhk, bhk_label, carpet_area, builtup_area,
      floor_info, facing, parking, construction_status, availability_status,
      description, amenities, landmarks, floor_plan_url, floor_plan_details,
      is_featured, is_published, views_count, likes_count, enquiries_count,
      whatsapp_clicks_count, created_by, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertImage = db.prepare(`
    INSERT INTO property_images (id, property_id, image_url, caption, sort_order, is_primary, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  SEED_PROPERTIES.forEach((prop, idx) => {
    const createdDate = new Date(now.getTime() - (SEED_PROPERTIES.length - idx) * 86400000 * 2).toISOString();
    insertProperty.run(
      prop.id,
      prop.property_code,
      prop.slug,
      prop.title,
      prop.category,
      prop.listing_type,
      prop.price,
      prop.price_display,
      prop.location,
      prop.city,
      prop.address,
      prop.bhk,
      prop.bhk_label,
      prop.carpet_area,
      prop.builtup_area,
      prop.floor_info,
      prop.facing,
      prop.parking,
      prop.construction_status,
      prop.availability_status,
      prop.description,
      JSON.stringify(prop.amenities),
      JSON.stringify(prop.landmarks),
      prop.floor_plan_url,
      JSON.stringify(prop.floor_plan_details),
      prop.is_featured ? 1 : 0,
      prop.is_published ? 1 : 0,
      prop.views_count,
      prop.likes_count,
      prop.enquiries_count,
      prop.whatsapp_clicks_count,
      superAdminId,
      createdDate,
      createdDate
    );

    prop.images.forEach((img, imgIdx) => {
      insertImage.run(
        crypto.randomUUID(),
        prop.id,
        img.url,
        img.caption,
        imgIdx,
        img.is_primary ? 1 : 0,
        createdDate
      );
    });
  });

  // Seed Buyers & Favourites
  const insertBuyer = db.prepare(`
    INSERT INTO buyers (
      id, session_token, name, mobile, email, consent_given,
      lead_status, follow_up_date, broker_notes, assigned_admin_id,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertFav = db.prepare(`
    INSERT INTO favourites (id, buyer_id, property_id, created_at)
    VALUES (?, ?, ?, ?)
  `);

  SEED_BUYERS.forEach((buyer, idx) => {
    const dt = new Date(now.getTime() - idx * 86400000 * 2).toISOString();
    insertBuyer.run(
      buyer.id,
      buyer.session_token,
      buyer.name,
      buyer.mobile,
      buyer.email,
      buyer.consent_given ? 1 : 0,
      buyer.lead_status,
      buyer.follow_up_date,
      buyer.broker_notes,
      superAdminId,
      dt,
      dt
    );
    buyer.favourite_property_ids.forEach((propId) => {
      insertFav.run(crypto.randomUUID(), buyer.id, propId, dt);
    });
  });

  // Seed Enquiries
  const insertEnquiry = db.prepare(`
    INSERT INTO enquiries (
      id, enquiry_code, buyer_id, property_id, buyer_name, buyer_mobile,
      buyer_email, message, enquiry_source, lead_status, follow_up_date,
      broker_notes, preferred_visit_date, whatsapp_redirect_url,
      consent_given, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertActivity = db.prepare(`
    INSERT INTO lead_activities (
      id, buyer_id, enquiry_id, admin_id, previous_status, new_status,
      note, follow_up_date, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  SEED_ENQUIRIES.forEach((enq) => {
    const dt = new Date(now.getTime() - enq.days_ago * 86400000).toISOString();
    insertEnquiry.run(
      enq.id,
      enq.enquiry_code,
      enq.buyer_id,
      enq.property_id,
      enq.buyer_name,
      enq.buyer_mobile,
      enq.buyer_email,
      enq.message,
      enq.enquiry_source,
      enq.lead_status,
      enq.follow_up_date,
      enq.broker_notes,
      enq.follow_up_date,
      enq.enquiry_source === "WhatsApp" ? "https://wa.me/919820012345" : null,
      1,
      dt,
      dt
    );

    insertActivity.run(
      crypto.randomUUID(),
      enq.buyer_id,
      enq.id,
      superAdminId,
      "New Lead",
      enq.lead_status,
      enq.broker_notes,
      enq.follow_up_date,
      dt
    );
  });
  db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function getSqliteDb(): DatabaseSyncType {
  if (globalThis.__aureliaSqliteDb) {
    return globalThis.__aureliaSqliteDb;
  }
  const dataDir = process.env.DATA_DIR || path.join(/*turbopackIgnore: true*/ process.cwd(), "data");
  if (!fs.existsSync(/*turbopackIgnore: true*/ dataDir)) {
    fs.mkdirSync(/*turbopackIgnore: true*/ dataDir, { recursive: true });
  }
  const dbPath = path.join(dataDir, "aurelia.db");
  const sqliteMod = process.getBuiltinModule("node:sqlite") as
    | typeof import("node:sqlite")
    | undefined;
  if (!sqliteMod?.DatabaseSync) {
    throw new Error("Node built-in node:sqlite module is unavailable in this runtime.");
  }
  const db = new sqliteMod.DatabaseSync(dbPath);
  createSchema(db);
  seedDatabase(db);
  globalThis.__aureliaSqliteDb = db;
  return db;
}
