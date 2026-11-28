"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  Compass,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Quote,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import type { Property, SiteSettings } from "@/types/database";
import { PROPERTY_CATEGORIES } from "@/types/database";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { FloatingWhatsApp } from "@/components/common/FloatingWhatsApp";
import { PropertyCard } from "@/components/property/PropertyCard";
import {
  AnimatedCounter,
  RevealSection,
  StaggerGrid,
  StaggerItem,
} from "@/components/common/MotionPrimitives";
import { useStore } from "@/components/providers/StoreProvider";

interface HomeClientProps {
  initialSettings: SiteSettings;
  featuredProperties: Property[];
  newestProperties: Property[];
  cities: string[];
  categoryCounts: Record<string, number>;
}

const BUDGET_PRESETS = [
  { label: "Any Budget", min: "", max: "", listingType: "" },
  { label: "Up to ₹75 L", min: "", max: "7500000", listingType: "Sale" },
  { label: "₹75 L – ₹1.5 Cr", min: "7500000", max: "15000000", listingType: "Sale" },
  { label: "₹1.5 Cr – ₹3 Cr", min: "15000000", max: "30000000", listingType: "Sale" },
  { label: "₹3 Cr+", min: "30000000", max: "", listingType: "Sale" },
  { label: "Rental Properties", min: "", max: "", listingType: "Rent" },
];

export function HomeClient({
  initialSettings,
  featuredProperties,
  newestProperties,
  cities,
  categoryCounts,
}: HomeClientProps) {
  const router = useRouter();
  const { settings: liveSettings, triggerWhatsAppEnquiry, showToast } = useStore();
  const settings = liveSettings || initialSettings;

  // Search bar state
  const [searchCity, setSearchCity] = useState("All");
  const [searchCategory, setSearchCategory] = useState("All");
  const [searchBudgetIdx, setSearchBudgetIdx] = useState("0");
  const [searchBhk, setSearchBhk] = useState("All");

  // Contact form state
  const [contactForm, setContactForm] = useState({
    buyerName: "",
    buyerMobile: "",
    buyerEmail: "",
    message: "",
    consentGiven: false,
  });
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactSuccessCode, setContactSuccessCode] = useState<string | null>(null);
  const [contactError, setContactError] = useState<string | null>(null);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const qs = new URLSearchParams();
    if (searchCity !== "All") qs.set("city", searchCity);
    if (searchCategory !== "All") qs.set("category", searchCategory);
    if (searchBhk !== "All") qs.set("bhk", searchBhk);

    const budget = BUDGET_PRESETS[Number(searchBudgetIdx)] || BUDGET_PRESETS[0];
    if (budget.min) qs.set("minPrice", budget.min);
    if (budget.max) qs.set("maxPrice", budget.max);
    if (budget.listingType) qs.set("listingType", budget.listingType);

    router.push(`/properties${qs.toString() ? `?${qs.toString()}` : ""}`);
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError(null);
    if (!contactForm.buyerName.trim() || !contactForm.buyerMobile.trim()) {
      setContactError("Please enter your full name and mobile number.");
      return;
    }
    if (contactForm.buyerMobile.replace(/\D/g, "").length < 10) {
      setContactError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (!contactForm.consentGiven) {
      setContactError("Please confirm consent so our advisor may reach out.");
      return;
    }

    setContactSubmitting(true);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          buyerName: contactForm.buyerName,
          buyerMobile: contactForm.buyerMobile,
          buyerEmail: contactForm.buyerEmail,
          message: contactForm.message || "General consultation request from homepage.",
          enquirySource: "General Contact",
          consentGiven: contactForm.consentGiven,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setContactError(data.error || "Unable to submit consultation request.");
        return;
      }
      setContactSuccessCode(data.enquiry?.enquiry_code || "SUBMITTED");
      setContactForm({
        buyerName: "",
        buyerMobile: "",
        buyerEmail: "",
        message: "",
        consentGiven: false,
      });
      showToast({
        type: "success",
        title: "Consultation Request Recorded",
        description: `Reference ${data.enquiry?.enquiry_code}. Our managing advisor will contact you shortly.`,
      });
    } catch {
      setContactError("Network error while submitting enquiry.");
    } finally {
      setContactSubmitting(false);
    }
  };

  const categoriesToDisplay =
    settings.categories_config?.filter((c) => c.enabled) ||
    PROPERTY_CATEGORIES.map((name) => ({
      name,
      slug: name.toLowerCase().replace(/\s+/g, "-"),
      description: "Curated residential & investment mandates.",
      image_url: "/images/properties/apartment-exterior.jpg",
      enabled: true,
    }));

  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <Navbar transparentOnTop />

      {/* 1. HERO SECTION */}
      <section className="relative flex min-h-[92vh] items-center justify-center overflow-hidden bg-[#0D0D0F] pt-28 pb-16 text-white">
        {/* Background Image with Slow Subtle Scale */}
        <motion.div
          initial={{ scale: 1.08, opacity: 0.7 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0"
        >
          <img
            src={settings.hero_image_url || "/images/hero-villa.jpg"}
            alt="Luxury Architectural Residence"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0D0D0F]/75 via-[#0D0D0F]/55 to-[#0D0D0F]/90" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0D0D0F]/70 via-transparent to-[#0D0D0F]/40" />
        </motion.div>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl text-center">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#C5A059]/45 bg-[#0D0D0F]/60 px-4 py-1.5 text-xs font-medium tracking-[0.2em] text-[#E2CB98] uppercase backdrop-blur-md"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#C5A059]" />
              {settings.company_name} • {settings.tagline}
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12, duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
              className="font-serif text-4xl leading-[1.08] font-semibold tracking-tight text-white sm:text-6xl lg:text-7xl"
            >
              {settings.hero_title || "Find Your Perfect Property"}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25, duration: 0.7 }}
              className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg"
            >
              {settings.hero_subtitle}
            </motion.p>
          </div>

          {/* SEARCH BAR WITH FILTERS */}
          <motion.form
            onSubmit={handleHeroSearch}
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.38, duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto mt-10 max-w-5xl rounded-2xl border border-white/20 bg-white/95 p-3 text-[#141416] shadow-2xl backdrop-blur-xl sm:p-4"
          >
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {/* Location */}
              <div className="rounded-xl border border-[#E8DFD1] bg-[#FAF8F5] px-3.5 py-2.5">
                <label className="block text-[10px] font-semibold tracking-wider text-[#8A6D34] uppercase">
                  Location
                </label>
                <select
                  value={searchCity}
                  onChange={(e) => setSearchCity(e.target.value)}
                  className="mt-0.5 w-full bg-transparent text-sm font-semibold text-[#141416] outline-none"
                >
                  <option value="All">All Prime Cities</option>
                  {cities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {/* Property Type */}
              <div className="rounded-xl border border-[#E8DFD1] bg-[#FAF8F5] px-3.5 py-2.5">
                <label className="block text-[10px] font-semibold tracking-wider text-[#8A6D34] uppercase">
                  Property Type
                </label>
                <select
                  value={searchCategory}
                  onChange={(e) => setSearchCategory(e.target.value)}
                  className="mt-0.5 w-full bg-transparent text-sm font-semibold text-[#141416] outline-none"
                >
                  <option value="All">All Categories</option>
                  {PROPERTY_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Budget */}
              <div className="rounded-xl border border-[#E8DFD1] bg-[#FAF8F5] px-3.5 py-2.5">
                <label className="block text-[10px] font-semibold tracking-wider text-[#8A6D34] uppercase">
                  Budget
                </label>
                <select
                  value={searchBudgetIdx}
                  onChange={(e) => setSearchBudgetIdx(e.target.value)}
                  className="mt-0.5 w-full bg-transparent text-sm font-semibold text-[#141416] outline-none"
                >
                  {BUDGET_PRESETS.map((b, i) => (
                    <option key={b.label} value={String(i)}>
                      {b.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* BHK */}
              <div className="rounded-xl border border-[#E8DFD1] bg-[#FAF8F5] px-3.5 py-2.5">
                <label className="block text-[10px] font-semibold tracking-wider text-[#8A6D34] uppercase">
                  BHK / Config
                </label>
                <select
                  value={searchBhk}
                  onChange={(e) => setSearchBhk(e.target.value)}
                  className="mt-0.5 w-full bg-transparent text-sm font-semibold text-[#141416] outline-none"
                >
                  <option value="All">Any Configuration</option>
                  <option value="1">1 BHK</option>
                  <option value="2">2 BHK</option>
                  <option value="3">3 BHK</option>
                  <option value="4">4 BHK</option>
                  <option value="5+">5+ BHK</option>
                  <option value="Commercial">Commercial / Plot</option>
                </select>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0D0D0F] px-5 py-3 text-sm font-semibold text-[#E2CB98] transition hover:bg-[#1E1E22] sm:col-span-2 lg:col-span-1"
              >
                <Search className="h-4 w-4 text-[#C5A059]" />
                <span>Explore</span>
              </button>
            </div>
          </motion.form>

          {/* Hero Quick Actions & Verified Location Badge */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.55, duration: 0.6 }}
            className="mt-6 flex flex-wrap items-center justify-center gap-4 text-xs text-white/80"
          >
            <Link
              href="/properties"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2 font-medium text-white backdrop-blur-sm transition hover:border-[#C5A059] hover:text-[#E2CB98]"
            >
              Browse Full Catalogue
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => triggerWhatsAppEnquiry({ property: null })}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#25D366]/45 bg-[#25D366]/15 px-4 py-2 font-medium text-[#A9F5C2] backdrop-blur-sm transition hover:bg-[#25D366] hover:text-[#0D0D0F]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Speak with Advisor on WhatsApp
            </button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.65, duration: 0.6 }}
            className="mx-auto mt-6 flex w-fit flex-wrap items-center justify-center gap-3 rounded-2xl border border-[#C5A059]/35 bg-[#0D0D0F]/70 px-5 py-2.5 backdrop-blur-md"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#C5A059]/20 text-[#C5A059]">
              <Compass className="h-4 w-4" />
            </div>
            <div className="text-left">
              <p className="text-[10px] font-medium tracking-wider text-[#E2CB98] uppercase">
                4.6★ Google Rating • 207 Reviews
              </p>
              <p className="font-serif text-sm font-semibold text-white sm:text-base">
                Punawale • Wakad • Thergaon • Pune
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. ANIMATED METRICS STRIP */}
      <section className="border-b border-[#E8DFD1] bg-[#F4EFE6]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-10 sm:px-6 md:grid-cols-4 lg:px-8">
          <div className="text-center md:text-left">
            <p className="font-serif text-3xl font-bold text-[#0D0D0F] sm:text-4xl">
              4.6★ (<AnimatedCounter value={207} suffix="+" />)
            </p>
            <p className="mt-1 text-xs font-medium tracking-wider text-[#665F56] uppercase">
              Verified Google Client Reviews
            </p>
          </div>
          <div className="text-center md:text-left">
            <p className="font-serif text-3xl font-bold text-[#0D0D0F] sm:text-4xl">
              <AnimatedCounter value={450} suffix="+" />
            </p>
            <p className="mt-1 text-xs font-medium tracking-wider text-[#665F56] uppercase">
              Flats, Row Houses & Offices Managed
            </p>
          </div>
          <div className="text-center md:text-left">
            <p className="font-serif text-3xl font-bold text-[#0D0D0F] sm:text-4xl">
              1–<AnimatedCounter value={4} suffix=" BHK" />
            </p>
            <p className="mt-1 text-xs font-medium tracking-wider text-[#665F56] uppercase">
              Buy • Sell • Rent • Agreements
            </p>
          </div>
          <div className="text-center md:text-left">
            <p className="font-serif text-3xl font-bold text-[#0D0D0F] sm:text-4xl">
              Est. <AnimatedCounter value={2016} formatLocale={false} />
            </p>
            <p className="mt-1 text-xs font-medium tracking-wider text-[#665F56] uppercase">
              RoC Pune Registered Pvt. Ltd.
            </p>
          </div>
        </div>
      </section>

      {/* 3. FEATURED PROPERTIES */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <RevealSection className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-semibold tracking-[0.22em] text-[#A6823B] uppercase">
              Signature Collection
            </span>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#141416] sm:text-4xl">
              Featured Luxury Properties
            </h2>
            <p className="mt-2 max-w-xl text-sm text-[#665F56]">
              Hand-selected architectural residences, beachfront villas, and institutional
              commercial assets with verified provenance.
            </p>
          </div>
          <Link
            href="/properties?featured=1"
            className="inline-flex items-center gap-2 rounded-full border border-[#DFD5C5] bg-white px-5 py-2.5 text-xs font-semibold text-[#141416] transition hover:border-[#C5A059] hover:bg-[#F4EFE6]"
          >
            View All Featured
            <ArrowRight className="h-3.5 w-3.5 text-[#C5A059]" />
          </Link>
        </RevealSection>

        <StaggerGrid className="mt-10 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
          {featuredProperties.map((prop) => (
            <StaggerItem key={prop.id}>
              <PropertyCard property={prop} />
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>

      {/* 4. PROPERTY CATEGORIES */}
      <section className="border-y border-[#E8DFD1] bg-[#0D0D0F] py-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealSection className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-semibold tracking-[0.22em] text-[#C5A059] uppercase">
                Curated Asset Classes
              </span>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-white sm:text-4xl">
                Residential & Commercial Categories
              </h2>
            </div>
            <Link
              href="/properties"
              className="inline-flex items-center gap-2 rounded-full border border-[#C5A059]/45 px-5 py-2.5 text-xs font-semibold text-[#E2CB98] transition hover:bg-[#C5A059] hover:text-[#0D0D0F]"
            >
              Explore Full Inventory
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </RevealSection>

          <StaggerGrid className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {categoriesToDisplay.map((cat) => {
              const count = categoryCounts[cat.name] || 0;
              return (
                <StaggerItem key={cat.name}>
                  <Link
                    href={`/properties?category=${encodeURIComponent(cat.name)}`}
                    className="group relative flex h-64 flex-col justify-end overflow-hidden rounded-2xl border border-white/10 bg-[#18181B] p-5 transition hover:border-[#C5A059]/60"
                  >
                    <img
                      src={cat.image_url}
                      alt={cat.name}
                      className="absolute inset-0 h-full w-full object-cover opacity-55 transition duration-700 group-hover:scale-108 group-hover:opacity-70"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0D0D0F] via-[#0D0D0F]/50 to-transparent" />
                    <div className="relative z-10">
                      <span className="inline-block rounded-full border border-[#C5A059]/40 bg-[#0D0D0F]/75 px-2.5 py-0.5 text-[11px] font-medium text-[#E2CB98]">
                        {count} {count === 1 ? "Listing" : "Listings"}
                      </span>
                      <h3 className="mt-2 font-serif text-xl font-semibold text-white group-hover:text-[#E2CB98]">
                        {cat.name}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs text-white/70">
                        {cat.description}
                      </p>
                    </div>
                  </Link>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        </div>
      </section>

      {/* 5. NEWLY LISTED PROPERTIES */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <RevealSection className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-semibold tracking-[0.22em] text-[#A6823B] uppercase">
              Fresh Acquisitions
            </span>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#141416] sm:text-4xl">
              Newly Listed Properties
            </h2>
            <p className="mt-2 max-w-xl text-sm text-[#665F56]">
              Explore our latest residential and commercial mandates added to the private
              catalogue.
            </p>
          </div>
          <Link
            href="/properties?sortBy=newest"
            className="inline-flex items-center gap-2 rounded-full bg-[#0D0D0F] px-5 py-2.5 text-xs font-semibold text-[#E2CB98] transition hover:bg-[#232327]"
          >
            Sort by Newest
            <ArrowRight className="h-3.5 w-3.5 text-[#C5A059]" />
          </Link>
        </RevealSection>

        <StaggerGrid className="mt-10 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
          {newestProperties.map((prop) => (
            <StaggerItem key={prop.id}>
              <PropertyCard property={prop} />
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>

      {/* 6. ABOUT THE BROKER */}
      <section className="border-y border-[#E8DFD1] bg-[#F4EFE6] py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <RevealSection className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-3xl border border-[#DFD5C5] bg-white p-3 shadow-xl">
              <div className="overflow-hidden rounded-2xl">
                <img
                  src={settings.broker_image_url || "/images/properties/office-space.jpg"}
                  alt={settings.broker_name}
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#0D0D0F] px-4 py-3 text-white">
                <div>
                  <p className="font-serif text-base font-semibold text-[#E2CB98]">
                    {settings.broker_name}
                  </p>
                  <p className="text-xs text-white/70">{settings.broker_title}</p>
                </div>
                <span className="rounded-lg border border-[#C5A059]/40 bg-[#C5A059]/15 px-2.5 py-1 font-mono text-[10px] text-[#E2CB98]">
                  {settings.broker_rera_id}
                </span>
              </div>
            </div>
          </RevealSection>

          <RevealSection delay={0.12} className="lg:col-span-7">
            <span className="text-xs font-semibold tracking-[0.22em] text-[#A6823B] uppercase">
              Punawale & PCMC Property Specialists
            </span>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#141416] sm:text-5xl">
              Trusted Real Estate & Property Management
            </h2>
            <p className="mt-5 text-base leading-relaxed text-[#3D3934]">
              {settings.broker_bio}
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#DFD5C5] bg-white p-4">
                <ShieldCheck className="h-5 w-5 text-[#C5A059]" />
                <h4 className="mt-2 font-serif text-lg font-semibold text-[#141416]">
                  Online Rent Agreement & Police Verification
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-[#665F56]">
                  End-to-end e-registration rent agreements, tenant verification, and clear
                  title diligence across Pune & Pimpri-Chinchwad.
                </p>
              </div>
              <div className="rounded-2xl border border-[#DFD5C5] bg-white p-4">
                <Award className="h-5 w-5 text-[#C5A059]" />
                <h4 className="mt-2 font-serif text-lg font-semibold text-[#141416]">
                  4.6★ Rated on Google (207 Reviews)
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-[#665F56]">
                  Open daily until 8:30 PM at Siddheshhila Elae Theia Business Park, Kate
                  Wasti Road, Punawale.
                </p>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => triggerWhatsAppEnquiry({ property: null })}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#0D0D0F] px-6 py-3.5 text-sm font-semibold text-[#E2CB98] transition hover:bg-[#232327]"
              >
                <MessageCircle className="h-4 w-4 text-[#25D366]" />
                Connect on WhatsApp
              </button>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-xl border border-[#DFD5C5] bg-white px-6 py-3.5 text-sm font-semibold text-[#141416] transition hover:border-[#C5A059]"
              >
                Schedule Private Office Visit
              </Link>
            </div>
          </RevealSection>
        </div>
      </section>

      {/* 7. WHY CHOOSE US */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <RevealSection className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-semibold tracking-[0.22em] text-[#A6823B] uppercase">
            Royal Tech Services
          </span>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-[#141416] sm:text-4xl">
            Why Pune Homebuyers & Landlords Choose Us
          </h2>
        </RevealSection>

        <StaggerGrid className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {settings.why_choose_us.map((item, idx) => (
            <StaggerItem key={item.title}>
              <div className="flex h-full flex-col justify-between rounded-2xl border border-[#E8DFD1] bg-white p-6 transition hover:border-[#C5A059] hover:shadow-lg">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-[#C5A059]">
                      0{idx + 1}
                    </span>
                    <span className="rounded-full bg-[#F4EFE6] px-2.5 py-0.5 text-[11px] font-semibold text-[#8A6D34]">
                      {item.metric}
                    </span>
                  </div>
                  <h3 className="mt-4 font-serif text-xl font-semibold text-[#141416]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#665F56]">
                    {item.description}
                  </p>
                </div>
              </div>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>

      {/* 8. TESTIMONIALS */}
      <section className="border-t border-[#E8DFD1] bg-[#FAF8F5] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealSection className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-semibold tracking-[0.22em] text-[#A6823B] uppercase">
              Client Perspectives
            </span>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#141416] sm:text-4xl">
              Trusted by Founders & Families
            </h2>
          </RevealSection>

          <StaggerGrid className="mt-12 grid gap-6 md:grid-cols-3">
            {settings.testimonials.map((t) => (
              <StaggerItem key={t.id}>
                <div className="flex h-full flex-col justify-between rounded-2xl border border-[#E8DFD1] bg-white p-7 luxury-shadow">
                  <div>
                    <div className="flex items-center justify-between">
                      <Quote className="h-7 w-7 text-[#C5A059]/60" />
                      <div className="flex gap-0.5">
                        {Array.from({ length: t.rating }).map((_, i) => (
                          <Star
                            key={i}
                            className="h-3.5 w-3.5 fill-[#C5A059] text-[#C5A059]"
                          />
                        ))}
                      </div>
                    </div>
                    <p className="mt-4 font-serif text-lg leading-relaxed italic text-[#141416]">
                      &ldquo;{t.quote}&rdquo;
                    </p>
                  </div>
                  <div className="mt-6 border-t border-[#EBE3D5] pt-4">
                    <p className="text-sm font-semibold text-[#141416]">{t.client_name}</p>
                    <p className="text-xs text-[#665F56]">{t.role}</p>
                    <p className="mt-1 text-[11px] font-medium text-[#A6823B]">
                      {t.property_bought}
                    </p>
                  </div>
                </div>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </section>

      {/* 9. CONTACT & ENQUIRY SECTION */}
      <section className="border-t border-[#E8DFD1] bg-[#F4EFE6] py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <RevealSection className="lg:col-span-5">
            <span className="text-xs font-semibold tracking-[0.22em] text-[#A6823B] uppercase">
              Private Consultation
            </span>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#141416] sm:text-4xl">
              Begin Your Acquisition Brief
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#665F56]">
              Share your desired locations, configuration, and timeline. Our advisory desk
              will prepare a private shortlist and arrange confidential viewings.
            </p>

            <div className="mt-8 space-y-4 text-sm text-[#3D3934]">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0D0D0F] text-[#C5A059]">
                  <MapPin className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-semibold text-[#141416]">Advisory Lounge</p>
                  <p className="text-xs text-[#665F56]">{settings.business_address}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0D0D0F] text-[#C5A059]">
                  <Phone className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-semibold text-[#141416]">Direct Telephone</p>
                  <p className="text-xs text-[#665F56]">{settings.phone_number}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0D0D0F] text-[#C5A059]">
                  <Mail className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-semibold text-[#141416]">Concierge Email</p>
                  <p className="text-xs text-[#665F56]">{settings.email}</p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => triggerWhatsAppEnquiry({ property: null })}
              className="mt-8 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#25D366] px-5 py-3 text-sm font-semibold text-[#0D0D0F] shadow-md transition hover:brightness-105"
            >
              <MessageCircle className="h-4 w-4" />
              Instant WhatsApp Advisory
            </button>
          </RevealSection>

          <RevealSection delay={0.1} className="lg:col-span-7">
            <div className="rounded-3xl border border-[#DFD5C5] bg-white p-6 shadow-xl sm:p-8">
              {contactSuccessCode ? (
                <div className="py-10 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                    <CheckCircle2 className="h-7 w-7" />
                  </div>
                  <h3 className="mt-4 font-serif text-2xl font-semibold text-[#141416]">
                    Enquiry Logged Successfully
                  </h3>
                  <p className="mt-2 text-sm text-[#665F56]">
                    Reference ID:{" "}
                    <span className="font-mono font-semibold text-[#0D0D0F]">
                      {contactSuccessCode}
                    </span>
                    . A senior partner will connect with you shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setContactSuccessCode(null)}
                    className="mt-6 rounded-xl bg-[#0D0D0F] px-5 py-2.5 text-xs font-semibold text-[#E2CB98]"
                  >
                    Submit Another Enquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-4">
                  <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#A6823B] uppercase">
                    <Building2 className="h-4 w-4" />
                    Request Callback or Site Tour
                  </div>
                  {contactError && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                      {contactError}
                    </div>
                  )}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#3D3934]">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={contactForm.buyerName}
                        onChange={(e) =>
                          setContactForm({ ...contactForm, buyerName: e.target.value })
                        }
                        placeholder="e.g. Rohan Mehta"
                        className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-4 py-2.5 text-sm outline-none transition focus:border-[#C5A059] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#3D3934]">
                        Mobile / WhatsApp Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={contactForm.buyerMobile}
                        onChange={(e) =>
                          setContactForm({ ...contactForm, buyerMobile: e.target.value })
                        }
                        placeholder="+91 98200 00000"
                        className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-4 py-2.5 text-sm outline-none transition focus:border-[#C5A059] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#3D3934]">
                      Email Address (Optional)
                    </label>
                    <input
                      type="email"
                      value={contactForm.buyerEmail}
                      onChange={(e) =>
                        setContactForm({ ...contactForm, buyerEmail: e.target.value })
                      }
                      placeholder="name@company.com"
                      className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-4 py-2.5 text-sm outline-none transition focus:border-[#C5A059] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#3D3934]">
                      Requirement Brief
                    </label>
                    <textarea
                      rows={3}
                      value={contactForm.message}
                      onChange={(e) =>
                        setContactForm({ ...contactForm, message: e.target.value })
                      }
                      placeholder="Tell us your preferred neighborhood, configuration, or commercial specs..."
                      className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-4 py-2.5 text-sm outline-none transition focus:border-[#C5A059] focus:bg-white"
                    />
                  </div>

                  <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#EBE3D5] bg-[#FAF8F5] p-3 text-xs text-[#665F56]">
                    <input
                      type="checkbox"
                      checked={contactForm.consentGiven}
                      onChange={(e) =>
                        setContactForm({ ...contactForm, consentGiven: e.target.checked })
                      }
                      className="mt-0.5 h-4 w-4 accent-[#0D0D0F]"
                    />
                    <span>
                      I consent to sharing my name and contact number with{" "}
                      {settings.company_name} so an advisor may reach out regarding my
                      property search.
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={contactSubmitting}
                    className="w-full cursor-pointer rounded-xl bg-[#0D0D0F] px-6 py-3.5 text-sm font-semibold text-[#E2CB98] transition hover:bg-[#232327] disabled:opacity-60"
                  >
                    {contactSubmitting ? "Recording Enquiry..." : "Submit Private Enquiry"}
                  </button>
                </form>
              )}
            </div>
          </RevealSection>
        </div>
      </section>

      <Footer />
      <FloatingWhatsApp />
    </div>
  );
}
