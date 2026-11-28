export const PROPERTY_CATEGORIES = [
  "Flats and Apartments",
  "Residential Houses",
  "Villas and Bungalows",
  "Commercial Shops",
  "Office Spaces",
  "Plots and Land",
  "Rental Properties",
] as const;

export type PropertyCategory = (typeof PROPERTY_CATEGORIES)[number];

export const LISTING_TYPES = ["Sale", "Rent"] as const;
export type ListingType = (typeof LISTING_TYPES)[number];

export const CONSTRUCTION_STATUSES = [
  "Ready to Move",
  "Under Construction",
  "Plot / Open Land",
] as const;
export type ConstructionStatus = (typeof CONSTRUCTION_STATUSES)[number];

export const AVAILABILITY_STATUSES = [
  "Available",
  "Reserved",
  "Sold",
  "Rented",
] as const;
export type AvailabilityStatus = (typeof AVAILABILITY_STATUSES)[number];

export const LEAD_STATUSES = [
  "New Lead",
  "Contacted",
  "Interested",
  "Site Visit Scheduled",
  "Negotiation",
  "Converted",
  "Not Interested",
] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const ENQUIRY_SOURCES = [
  "Website Form",
  "WhatsApp",
  "Favourites Shortlist",
  "General Contact",
] as const;
export type EnquirySource = (typeof ENQUIRY_SOURCES)[number];

export type AdminRole = "super_admin" | "broker" | "agent";

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  phone: string | null;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
}

export interface PropertyImage {
  id: string;
  property_id: string;
  image_url: string;
  caption: string | null;
  sort_order: number;
  is_primary: boolean;
  created_at: string;
}

export interface PropertyLandmark {
  name: string;
  category: string;
  distance: string;
}

export interface FloorPlanRoom {
  room: string;
  dimensions: string;
}

export interface Property {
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
  bhk_label: string;
  carpet_area: number;
  builtup_area: number;
  floor_info: string | null;
  facing: string | null;
  parking: string | null;
  construction_status: ConstructionStatus;
  availability_status: AvailabilityStatus;
  description: string;
  amenities: string[];
  landmarks: PropertyLandmark[];
  floor_plan_url: string | null;
  floor_plan_details: FloorPlanRoom[];
  is_featured: boolean;
  is_published: boolean;
  views_count: number;
  likes_count: number;
  enquiries_count: number;
  whatsapp_clicks_count: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  images: PropertyImage[];
}

export interface Buyer {
  id: string;
  session_token: string | null;
  name: string | null;
  mobile: string | null;
  email: string | null;
  consent_given: boolean;
  lead_status: LeadStatus;
  follow_up_date: string | null;
  broker_notes: string | null;
  assigned_admin_id: string | null;
  created_at: string;
  updated_at: string;
  favourites?: Property[];
  enquiries_count?: number;
  interested_properties?: { id: string; title: string; property_code: string }[];
}

export interface Enquiry {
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
  consent_given: boolean;
  created_at: string;
  updated_at: string;
  property_title?: string | null;
  property_code?: string | null;
  property_location?: string | null;
  property_price_display?: string | null;
}

export interface LeadActivity {
  id: string;
  buyer_id: string | null;
  enquiry_id: string | null;
  admin_id: string | null;
  admin_name?: string | null;
  previous_status: string | null;
  new_status: string | null;
  note: string | null;
  follow_up_date: string | null;
  created_at: string;
}

export interface WhyChooseUsItem {
  title: string;
  description: string;
  metric: string;
}

export interface TestimonialItem {
  id: string;
  client_name: string;
  role: string;
  property_bought: string;
  quote: string;
  rating: number;
}

export interface CategoryConfigItem {
  name: PropertyCategory;
  slug: string;
  description: string;
  image_url: string;
  enabled: boolean;
}

export interface SocialLinks {
  instagram: string;
  linkedin: string;
  facebook: string;
  youtube: string;
}

export interface SiteSettings {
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
  why_choose_us: WhyChooseUsItem[];
  testimonials: TestimonialItem[];
  social_links: SocialLinks;
  categories_config: CategoryConfigItem[];
  seo_title: string;
  seo_description: string;
  updated_at: string;
}

export interface DashboardAnalytics {
  kpis: {
    totalProperties: number;
    activeListings: number;
    soldProperties: number;
    rentedProperties: number;
    totalBuyers: number;
    consentedBuyers: number;
    totalEnquiries: number;
    favouriteProperties: number;
    whatsappClicks: number;
    newLeads: number;
  };
  enquiriesTrend: {
    date: string;
    label: string;
    total: number;
    whatsapp: number;
    website: number;
  }[];
  leadFunnel: {
    status: LeadStatus;
    count: number;
  }[];
  categoryDistribution: {
    category: string;
    count: number;
    available: number;
  }[];
  topProperties: {
    id: string;
    property_code: string;
    title: string;
    location: string;
    price_display: string;
    likes_count: number;
    enquiries_count: number;
    whatsapp_clicks_count: number;
    primary_image: string | null;
  }[];
  upcomingFollowUps: {
    buyer_id: string;
    name: string;
    mobile: string | null;
    lead_status: LeadStatus;
    follow_up_date: string;
    broker_notes: string | null;
  }[];
}
