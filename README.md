# Royal Tech Properties Pvt. Ltd. — Real Estate Website & Property Management CRM

A full-stack real estate brokerage and property management platform for **Royal Tech Properties Pvt. Ltd.** (Punawale, Pimpri-Chinchwad, Pune) built with **Next.js (App Router)**, **Tailwind CSS**, **Framer Motion**, **WhatsApp Business click-to-chat**, and a relational database layer supporting **zero-config SQLite (`node:sqlite`)** out of the box alongside **Supabase / PostgreSQL + Supabase Storage**.

## Key Features

- **Luxury Editorial Storefront (`/`)**: Full-width architectural hero, multi-filter search bar (Location, Property Type, Budget, BHK), animated KPI counters, Featured & Newly Listed properties, 7 asset categories, Principal Broker showcase, testimonials, and private consultation form.
- **Property Catalogue (`/properties`)**: Advanced filtering by category, location, price range, BHK, carpet area, possession status (`Ready to Move` / `Under Construction`), featured, newest listings, and sorting (Price, Latest, Popularity).
- **Property Details (`/properties/[slug]`)**: Image gallery + fullscreen lightbox, specifications matrix, amenities, architectural floor plan & room dimensions, nearby landmarks, broker dossier, tracked enquiry form, WhatsApp integration, and similar properties.
- **Privacy-First Favourites & Shortlist (`/favourites`)**: Persistent cross-session heart likes backed by database `buyers` & `favourites` tables. Buyer contact details are only shared with the broker CRM when explicitly submitted with consent.
- **Tracked WhatsApp Business Integration**: Every WhatsApp button logs the enquiry in the database (`enquiry_source = 'WhatsApp'`) with property metadata and consented buyer contact info before opening `https://wa.me/...` with a pre-filled property enquiry message.
- **Role-Protected Admin CRM (`/admin`)**:
  - **Overview Analytics**: 9+ KPI metrics, 10-day Enquiries vs WhatsApp velocity chart, 7-stage Lead Funnel, Category distribution, Top properties, Upcoming follow-ups.
  - **Property Management**: Full CRUD, multi-image & floor plan uploads, amenities/landmarks, featured/publish toggles, and Sold/Rented status updates.
  - **Buyer Management**: Consent-protected buyer list, liked shortlists, follow-up dates, notes, activity logs, and direct WhatsApp outreach buttons.
  - **Lead Pipeline CRM**: 7-stage Kanban pipeline (`New Lead` → `Contacted` → `Interested` → `Site Visit Scheduled` → `Negotiation` → `Converted` / `Not Interested`).
  - **Enquiries & CSV Export**: Searchable, filterable, sortable, paginated enquiries table with RFC-4180 CSV export.
  - **Website Settings**: Dynamic management of brokerage name, logo, address, phone, WhatsApp number, hero banner, broker bio, categories, and SEO metadata.

## Running Locally

```bash
npm install
npm run dev
```

Visit `http://localhost:3000` for the storefront and `http://localhost:3000/admin/login` for the CRM Login.

### Default Admin Seed Accounts
- **Super Admin (Director)**: `admin@royaltechproperties.in` / `RoyalTech@2026`
- **Director / Senior Broker**: `danish@royaltechproperties.in` / `Broker@2026`

## Optional Supabase / PostgreSQL Setup

1. Create a Supabase project and run `supabase/schema.sql` in the SQL Editor.
2. Copy `.env.example` to `.env.local` and supply `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `ADMIN_SESSION_SECRET`.

## Deploy to Render

This repository includes a `render.yaml` Blueprint and `.node-version` (`24`) for one-click deployment on Render:

- **One-Click Blueprint URL**: https://render.com/deploy?repo=https://github.com/rajhegadkar/real-estate-web-crm
- Or create a **New Web Service** in the Render Dashboard connected to `rajhegadkar/real-estate-web-crm` with:
  - **Build Command**: `npm ci --include=dev && npm run build`
  - **Start Command**: `npm run start`
  - **Environment**: `NODE_VERSION=24`, `ADMIN_SESSION_SECRET` (auto-generated; note Render sets `NODE_ENV=production` automatically at runtime without breaking `devDependencies` during build)
  - Optional: Attach a Render Persistent Disk and set `DATA_DIR=/var/data` (or configure Supabase environment variables) to persist SQLite data across redeploys.
