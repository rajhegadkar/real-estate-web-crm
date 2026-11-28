import { getSqliteDb, toPlainRow } from "@/lib/db/sqlite";
import { parseJsonSafe } from "@/lib/utils";
import type {
  CategoryConfigItem,
  SiteSettings,
  SocialLinks,
  TestimonialItem,
  WhyChooseUsItem,
} from "@/types/database";

interface RawSiteSettingsRow {
  id: string;
  company_name: string;
  tagline: string;
  logo_url: string | null;
  business_address: string;
  phone_number: string;
  whatsapp_number: string;
  email: string;
  broker_name: string;
  broker_title: string;
  broker_rera_id: string;
  broker_bio: string;
  broker_image_url: string | null;
  hero_title: string;
  hero_subtitle: string;
  hero_image_url: string | null;
  why_choose_us: string;
  testimonials: string;
  social_links: string;
  categories_config: string;
  seo_title: string;
  seo_description: string;
  updated_at: string;
}

function mapSettings(row: RawSiteSettingsRow): SiteSettings {
  return {
    id: row.id,
    company_name: row.company_name,
    tagline: row.tagline,
    logo_url: row.logo_url,
    business_address: row.business_address,
    phone_number: row.phone_number,
    whatsapp_number: row.whatsapp_number,
    email: row.email,
    broker_name: row.broker_name,
    broker_title: row.broker_title,
    broker_rera_id: row.broker_rera_id,
    broker_bio: row.broker_bio,
    broker_image_url: row.broker_image_url,
    hero_title: row.hero_title,
    hero_subtitle: row.hero_subtitle,
    hero_image_url: row.hero_image_url,
    why_choose_us: parseJsonSafe<WhyChooseUsItem[]>(row.why_choose_us, []),
    testimonials: parseJsonSafe<TestimonialItem[]>(row.testimonials, []),
    social_links: parseJsonSafe<SocialLinks>(row.social_links, {
      instagram: "",
      linkedin: "",
      facebook: "",
      youtube: "",
    }),
    categories_config: parseJsonSafe<CategoryConfigItem[]>(row.categories_config, []),
    seo_title: row.seo_title,
    seo_description: row.seo_description,
    updated_at: row.updated_at,
  };
}

export function getSiteSettings(): SiteSettings {
  const db = getSqliteDb();
  const row = toPlainRow<RawSiteSettingsRow>(
    db.prepare("SELECT * FROM site_settings WHERE id = 'default'").get()
  );
  if (!row) {
    throw new Error("Site settings not initialized.");
  }
  return mapSettings(row);
}

export function updateSiteSettings(input: Partial<SiteSettings>): SiteSettings {
  const db = getSqliteDb();
  const current = getSiteSettings();
  const merged: SiteSettings = {
    ...current,
    ...input,
    why_choose_us: input.why_choose_us ?? current.why_choose_us,
    testimonials: input.testimonials ?? current.testimonials,
    social_links: input.social_links ?? current.social_links,
    categories_config: input.categories_config ?? current.categories_config,
    updated_at: new Date().toISOString(),
  };

  db.prepare(`
    UPDATE site_settings SET
      company_name = ?,
      tagline = ?,
      logo_url = ?,
      business_address = ?,
      phone_number = ?,
      whatsapp_number = ?,
      email = ?,
      broker_name = ?,
      broker_title = ?,
      broker_rera_id = ?,
      broker_bio = ?,
      broker_image_url = ?,
      hero_title = ?,
      hero_subtitle = ?,
      hero_image_url = ?,
      why_choose_us = ?,
      testimonials = ?,
      social_links = ?,
      categories_config = ?,
      seo_title = ?,
      seo_description = ?,
      updated_at = ?
    WHERE id = 'default'
  `).run(
    merged.company_name,
    merged.tagline,
    merged.logo_url,
    merged.business_address,
    merged.phone_number,
    merged.whatsapp_number,
    merged.email,
    merged.broker_name,
    merged.broker_title,
    merged.broker_rera_id,
    merged.broker_bio,
    merged.broker_image_url,
    merged.hero_title,
    merged.hero_subtitle,
    merged.hero_image_url,
    JSON.stringify(merged.why_choose_us),
    JSON.stringify(merged.testimonials),
    JSON.stringify(merged.social_links),
    JSON.stringify(merged.categories_config),
    merged.seo_title,
    merged.seo_description,
    merged.updated_at
  );

  return getSiteSettings();
}
