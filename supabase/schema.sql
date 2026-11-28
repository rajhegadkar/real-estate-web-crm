-- Aurelia Estates - Production Supabase / PostgreSQL Schema
-- Run this in Supabase SQL Editor if connecting an external Supabase project.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Admin Users (RBAC)
CREATE TABLE IF NOT EXISTS admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'broker', 'agent')) DEFAULT 'broker',
  password_hash TEXT NOT NULL,
  phone TEXT,
  avatar_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Properties
CREATE TABLE IF NOT EXISTS properties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_code TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN (
    'Flats and Apartments',
    'Residential Houses',
    'Villas and Bungalows',
    'Commercial Shops',
    'Office Spaces',
    'Plots and Land',
    'Rental Properties'
  )),
  listing_type TEXT NOT NULL CHECK (listing_type IN ('Sale', 'Rent')) DEFAULT 'Sale',
  price BIGINT NOT NULL,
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
  construction_status TEXT NOT NULL CHECK (construction_status IN ('Ready to Move', 'Under Construction', 'Plot / Open Land')) DEFAULT 'Ready to Move',
  availability_status TEXT NOT NULL CHECK (availability_status IN ('Available', 'Reserved', 'Sold', 'Rented')) DEFAULT 'Available',
  description TEXT NOT NULL,
  amenities JSONB NOT NULL DEFAULT '[]'::jsonb,
  landmarks JSONB NOT NULL DEFAULT '[]'::jsonb,
  floor_plan_url TEXT,
  floor_plan_details JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  views_count INTEGER NOT NULL DEFAULT 0,
  likes_count INTEGER NOT NULL DEFAULT 0,
  enquiries_count INTEGER NOT NULL DEFAULT 0,
  whatsapp_clicks_count INTEGER NOT NULL DEFAULT 0,
  created_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_properties_category ON properties(category);
CREATE INDEX IF NOT EXISTS idx_properties_city ON properties(city);
CREATE INDEX IF NOT EXISTS idx_properties_price ON properties(price);
CREATE INDEX IF NOT EXISTS idx_properties_published ON properties(is_published);

-- 3. Property Images
CREATE TABLE IF NOT EXISTS property_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  caption TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_property_images_property ON property_images(property_id);

-- 4. Buyers & CRM Profiles
CREATE TABLE IF NOT EXISTS buyers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_token TEXT UNIQUE,
  name TEXT,
  mobile TEXT,
  email TEXT,
  consent_given BOOLEAN NOT NULL DEFAULT FALSE,
  lead_status TEXT NOT NULL CHECK (lead_status IN (
    'New Lead',
    'Contacted',
    'Interested',
    'Site Visit Scheduled',
    'Negotiation',
    'Converted',
    'Not Interested'
  )) DEFAULT 'New Lead',
  follow_up_date DATE,
  broker_notes TEXT,
  assigned_admin_id UUID REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Favourites (Buyer <-> Property many-to-many)
CREATE TABLE IF NOT EXISTS favourites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id UUID NOT NULL REFERENCES buyers(id) ON DELETE CASCADE,
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(buyer_id, property_id)
);

CREATE INDEX IF NOT EXISTS idx_favourites_buyer ON favourites(buyer_id);
CREATE INDEX IF NOT EXISTS idx_favourites_property ON favourites(property_id);

-- 6. Enquiries
CREATE TABLE IF NOT EXISTS enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enquiry_code TEXT UNIQUE NOT NULL,
  buyer_id UUID REFERENCES buyers(id) ON DELETE SET NULL,
  property_id UUID REFERENCES properties(id) ON DELETE SET NULL,
  buyer_name TEXT,
  buyer_mobile TEXT,
  buyer_email TEXT,
  message TEXT,
  enquiry_source TEXT NOT NULL CHECK (enquiry_source IN ('Website Form', 'WhatsApp', 'Favourites Shortlist', 'General Contact')),
  lead_status TEXT NOT NULL CHECK (lead_status IN (
    'New Lead',
    'Contacted',
    'Interested',
    'Site Visit Scheduled',
    'Negotiation',
    'Converted',
    'Not Interested'
  )) DEFAULT 'New Lead',
  follow_up_date DATE,
  broker_notes TEXT,
  preferred_visit_date DATE,
  whatsapp_redirect_url TEXT,
  consent_given BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_enquiries_property ON enquiries(property_id);
CREATE INDEX IF NOT EXISTS idx_enquiries_buyer ON enquiries(buyer_id);
CREATE INDEX IF NOT EXISTS idx_enquiries_source ON enquiries(enquiry_source);

-- 7. Lead Follow-up Activities
CREATE TABLE IF NOT EXISTS lead_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id UUID REFERENCES buyers(id) ON DELETE CASCADE,
  enquiry_id UUID REFERENCES enquiries(id) ON DELETE CASCADE,
  admin_id UUID REFERENCES admin_users(id) ON DELETE SET NULL,
  previous_status TEXT,
  new_status TEXT,
  note TEXT,
  follow_up_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Website Settings
CREATE TABLE IF NOT EXISTS site_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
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
  why_choose_us JSONB NOT NULL DEFAULT '[]'::jsonb,
  testimonials JSONB NOT NULL DEFAULT '[]'::jsonb,
  social_links JSONB NOT NULL DEFAULT '{}'::jsonb,
  categories_config JSONB NOT NULL DEFAULT '[]'::jsonb,
  seo_title TEXT NOT NULL,
  seo_description TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Storage Bucket for Property Images & Logos
INSERT INTO storage.buckets (id, name, public)
VALUES ('property-media', 'property-media', true)
ON CONFLICT (id) DO NOTHING;

-- Row Level Security Policies
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE property_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE buyers ENABLE ROW LEVEL SECURITY;
ALTER TABLE favourites ENABLE ROW LEVEL SECURITY;
ALTER TABLE enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;

-- Public read access for published properties, images, and website settings
CREATE POLICY "Public can view published properties"
  ON properties FOR SELECT
  USING (is_published = TRUE);

CREATE POLICY "Public can view property images"
  ON property_images FOR SELECT
  USING (TRUE);

CREATE POLICY "Public can view site settings"
  ON site_settings FOR SELECT
  USING (TRUE);
