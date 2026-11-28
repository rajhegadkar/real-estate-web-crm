"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Building,
  Calendar,
  Car,
  CheckCircle2,
  Compass,
  Expand,
  Heart,
  Layers,
  Mail,
  MapPin,
  Maximize2,
  MessageCircle,
  Navigation,
  Phone,
  ShieldCheck,
  Sparkles,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { Property, SiteSettings } from "@/types/database";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { FloatingWhatsApp } from "@/components/common/FloatingWhatsApp";
import { PropertyCard } from "@/components/property/PropertyCard";
import { PageTransition } from "@/components/common/MotionPrimitives";
import { useStore } from "@/components/providers/StoreProvider";
import { cn } from "@/lib/utils";

interface PropertyDetailsClientProps {
  property: Property;
  similarProperties: Property[];
  initialSettings: SiteSettings;
}

export function PropertyDetailsClient({
  property,
  similarProperties,
  initialSettings,
}: PropertyDetailsClientProps) {
  const {
    settings: liveSettings,
    isFavourite,
    toggleFavourite,
    buyerProfile,
    triggerWhatsAppEnquiry,
    showToast,
  } = useStore();
  const settings = liveSettings || initialSettings;
  const liked = isFavourite(property.id);

  const images =
    property.images.length > 0
      ? property.images
      : [
          {
            id: "fallback",
            property_id: property.id,
            image_url: "/images/properties/apartment-interior.jpg",
            caption: property.title,
            sort_order: 0,
            is_primary: true,
            created_at: property.created_at,
          },
        ];

  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // Enquiry Form (null fields fall back to consented buyerProfile automatically)
  const [formEdits, setFormEdits] = useState<{
    buyerName: string | null;
    buyerMobile: string | null;
    buyerEmail: string | null;
    preferredVisitDate: string;
    message: string;
    consentGiven: boolean | null;
  }>({
    buyerName: null,
    buyerMobile: null,
    buyerEmail: null,
    preferredVisitDate: "",
    message: `I would like to receive the detailed dossier and arrange a private viewing for ${property.title} (${property.property_code}).`,
    consentGiven: null,
  });

  const form = {
    buyerName: formEdits.buyerName ?? buyerProfile?.name ?? "",
    buyerMobile: formEdits.buyerMobile ?? buyerProfile?.mobile ?? "",
    buyerEmail: formEdits.buyerEmail ?? buyerProfile?.email ?? "",
    preferredVisitDate: formEdits.preferredVisitDate,
    message: formEdits.message,
    consentGiven: formEdits.consentGiven ?? Boolean(buyerProfile?.consentGiven),
  };

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
      else if (e.key === "ArrowLeft" && images.length > 1) {
        setActiveImgIdx((i) => (i - 1 + images.length) % images.length);
      } else if (e.key === "ArrowRight" && images.length > 1) {
        setActiveImgIdx((i) => (i + 1) % images.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxOpen, images.length]);

  const [submitting, setSubmitting] = useState(false);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const pricePerSqFt =
    property.carpet_area > 0
      ? Math.round(property.price / property.carpet_area).toLocaleString("en-IN")
      : null;

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!form.buyerName.trim() || !form.buyerMobile.trim()) {
      setFormError("Please enter your full name and mobile number.");
      return;
    }
    const mobileDigits = form.buyerMobile.replace(/\D/g, "");
    if (mobileDigits.length < 10) {
      setFormError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (!form.consentGiven) {
      setFormError("Please confirm consent to share your details with the advisor.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId: property.id,
          buyerName: form.buyerName,
          buyerMobile: form.buyerMobile,
          buyerEmail: form.buyerEmail,
          preferredVisitDate: form.preferredVisitDate || null,
          message: form.message,
          enquirySource: "Website Form",
          consentGiven: form.consentGiven,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Unable to submit enquiry.");
        return;
      }
      setSubmittedCode(data.enquiry?.enquiry_code || "LOGGED");
      showToast({
        type: "success",
        title: "Property Enquiry Submitted",
        description: `Ref ${data.enquiry?.enquiry_code} registered for ${property.property_code}.`,
      });
    } catch {
      setFormError("Network error while submitting enquiry.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <Navbar />

      <PageTransition className="pt-24 pb-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb & Quick Actions */}
          <div className="flex flex-wrap items-center justify-between gap-4 py-4">
            <Link
              href="/properties"
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#665F56] transition hover:text-[#141416]"
            >
              <ArrowLeft className="h-4 w-4 text-[#C5A059]" />
              Back to Property Catalogue
            </Link>

            <div className="flex items-center gap-2.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => toggleFavourite(property.id)}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition",
                  liked
                    ? "border-[#C5A059] bg-[#0D0D0F] text-[#E2CB98]"
                    : "border-[#DFD5C5] bg-white text-[#141416] hover:border-[#C5A059]"
                )}
              >
                <Heart
                  className={cn(
                    "h-4 w-4",
                    liked ? "fill-[#C5A059] text-[#C5A059]" : "text-[#141416]"
                  )}
                />
                {liked ? "Saved in Favourites" : "Save to Favourites"}
              </motion.button>

              <button
                type="button"
                onClick={() =>
                  triggerWhatsAppEnquiry({
                    property: {
                      id: property.id,
                      title: property.title,
                      property_code: property.property_code,
                      location: property.location,
                      price_display: property.price_display,
                    },
                  })
                }
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#25D366] px-4 py-2 text-xs font-semibold text-[#0D0D0F] transition hover:brightness-105"
              >
                <MessageCircle className="h-4 w-4" />
                Enquire on WhatsApp
              </button>
            </div>
          </div>

          {/* 1. GALLERY SECTION */}
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="relative overflow-hidden rounded-3xl border border-[#E8DFD1] bg-[#0D0D0F] lg:col-span-9">
              <div className="relative aspect-[16/10] w-full overflow-hidden">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={images[activeImgIdx]?.image_url}
                    src={images[activeImgIdx]?.image_url}
                    alt={images[activeImgIdx]?.caption || property.title}
                    initial={{ opacity: 0.4, scale: 1.02 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0.4 }}
                    transition={{ duration: 0.45 }}
                    className="h-full w-full object-cover"
                  />
                </AnimatePresence>

                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="absolute right-4 bottom-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0D0D0F]/80 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-[#0D0D0F]"
                >
                  <Expand className="h-3.5 w-3.5 text-[#C5A059]" />
                  Expand Gallery ({images.length})
                </button>

                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveImgIdx((i) => (i - 1 + images.length) % images.length)
                      }
                      aria-label="Previous photograph"
                      className="absolute top-1/2 left-4 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-[#0D0D0F]/65 text-white backdrop-blur-md transition hover:bg-[#0D0D0F]"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveImgIdx((i) => (i + 1) % images.length)}
                      aria-label="Next photograph"
                      className="absolute top-1/2 right-4 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-[#0D0D0F]/65 text-white backdrop-blur-md transition hover:bg-[#0D0D0F]"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                )}
              </div>
              {images[activeImgIdx]?.caption && (
                <div className="border-t border-white/10 bg-[#141416] px-5 py-2.5 text-xs text-white/75">
                  {images[activeImgIdx].caption}
                </div>
              )}
            </div>

            {/* Thumbnail Column */}
            <div className="grid grid-cols-3 gap-3 lg:col-span-3 lg:grid-cols-1 lg:grid-rows-3">
              {images.slice(0, 3).map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImgIdx(idx)}
                  className={cn(
                    "group relative overflow-hidden rounded-2xl border-2 transition",
                    activeImgIdx === idx
                      ? "border-[#C5A059] shadow-lg"
                      : "border-[#E8DFD1] opacity-80 hover:opacity-100"
                  )}
                >
                  <img
                    src={img.image_url}
                    alt={img.caption || `View ${idx + 1}`}
                    className="h-full min-h-[100px] w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* 2. MAIN CONTENT & STICKY ENQUIRY SIDEBAR */}
          <div className="mt-10 grid gap-10 lg:grid-cols-12">
            {/* Left Details Column */}
            <div className="space-y-10 lg:col-span-8">
              {/* Property Overview Header */}
              <div className="rounded-3xl border border-[#E8DFD1] bg-white p-6 shadow-sm sm:p-8">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#0D0D0F] px-3 py-1 font-mono text-xs font-semibold text-[#E2CB98]">
                    {property.property_code}
                  </span>
                  <span className="rounded-full bg-[#F4EFE6] px-3 py-1 text-xs font-semibold text-[#8A6D34]">
                    {property.category}
                  </span>
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                    {property.availability_status}
                  </span>
                  <span className="rounded-full border border-[#DFD5C5] px-3 py-1 text-xs font-medium text-[#3D3934]">
                    {property.construction_status}
                  </span>
                  {property.is_featured && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#C5A059] px-3 py-1 text-xs font-semibold text-[#0D0D0F]">
                      <Sparkles className="h-3 w-3" /> Featured Mandate
                    </span>
                  )}
                </div>

                <div className="mt-5 flex flex-col justify-between gap-6 border-b border-[#EBE3D5] pb-6 sm:flex-row sm:items-end">
                  <div>
                    <h1 className="font-serif text-3xl font-semibold text-[#141416] sm:text-4xl">
                      {property.title}
                    </h1>
                    <p className="mt-2 flex items-center gap-1.5 text-sm text-[#665F56]">
                      <MapPin className="h-4 w-4 shrink-0 text-[#C5A059]" />
                      {property.address}
                    </p>
                  </div>
                  <div className="shrink-0 sm:text-right">
                    <span className="block text-[11px] font-semibold tracking-wider text-[#8A6D34] uppercase">
                      {property.listing_type === "Rent" ? "Monthly Rental" : "Guide Price"}
                    </span>
                    <span className="font-serif text-3xl font-bold text-[#0D0D0F] sm:text-4xl">
                      {property.price_display}
                    </span>
                    {pricePerSqFt && property.listing_type === "Sale" && (
                      <span className="mt-0.5 block text-xs text-[#665F56]">
                        ₹{pricePerSqFt} / sq.ft. (Carpet)
                      </span>
                    )}
                  </div>
                </div>

                {/* Key Highlights Bar */}
                <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div className="rounded-2xl bg-[#FAF8F5] p-3.5">
                    <span className="block text-[10px] font-semibold tracking-wider text-[#665F56] uppercase">
                      Configuration
                    </span>
                    <span className="mt-1 block text-sm font-bold text-[#141416]">
                      {property.bhk_label}
                    </span>
                  </div>
                  <div className="rounded-2xl bg-[#FAF8F5] p-3.5">
                    <span className="block text-[10px] font-semibold tracking-wider text-[#665F56] uppercase">
                      Carpet Area
                    </span>
                    <span className="mt-1 block text-sm font-bold text-[#141416]">
                      {property.carpet_area.toLocaleString("en-IN")} sq.ft.
                    </span>
                  </div>
                  <div className="rounded-2xl bg-[#FAF8F5] p-3.5">
                    <span className="block text-[10px] font-semibold tracking-wider text-[#665F56] uppercase">
                      Built-up Area
                    </span>
                    <span className="mt-1 block text-sm font-bold text-[#141416]">
                      {property.builtup_area.toLocaleString("en-IN")} sq.ft.
                    </span>
                  </div>
                  <div className="rounded-2xl bg-[#FAF8F5] p-3.5">
                    <span className="block text-[10px] font-semibold tracking-wider text-[#665F56] uppercase">
                      Orientation
                    </span>
                    <span className="mt-1 block text-sm font-bold text-[#141416]">
                      {property.facing || "Panoramic View"}
                    </span>
                  </div>
                </div>

                <div className="mt-6">
                  <h2 className="font-serif text-2xl font-semibold text-[#141416]">
                    Architectural Overview
                  </h2>
                  <p className="mt-3 text-sm leading-7 text-[#3D3934]">
                    {property.description}
                  </p>
                </div>
              </div>

              {/* Property Specifications */}
              <div className="rounded-3xl border border-[#E8DFD1] bg-white p-6 shadow-sm sm:p-8">
                <h2 className="font-serif text-2xl font-semibold text-[#141416]">
                  Property Specifications
                </h2>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {[
                    { icon: Building, label: "Property ID", value: property.property_code },
                    { icon: Layers, label: "Asset Category", value: property.category },
                    {
                      icon: Maximize2,
                      label: "Carpet / Built-up Area",
                      value: `${property.carpet_area.toLocaleString("en-IN")} / ${property.builtup_area.toLocaleString("en-IN")} sq.ft.`,
                    },
                    {
                      icon: Compass,
                      label: "Floor & Elevation",
                      value: property.floor_info || "Private Wing",
                    },
                    {
                      icon: Car,
                      label: "Reserved Parking",
                      value: property.parking || "Dedicated Covered Parking",
                    },
                    {
                      icon: ShieldCheck,
                      label: "Possession Status",
                      value: `${property.construction_status} (${property.availability_status})`,
                    },
                  ].map((spec) => (
                    <div
                      key={spec.label}
                      className="flex items-center gap-3.5 rounded-2xl border border-[#EBE3D5] bg-[#FAF8F5] p-4"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0D0D0F] text-[#C5A059]">
                        <spec.icon className="h-4.5 w-4.5" />
                      </div>
                      <div>
                        <span className="block text-[11px] text-[#665F56] uppercase">
                          {spec.label}
                        </span>
                        <span className="text-sm font-semibold text-[#141416]">
                          {spec.value}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Amenities & Facilities */}
              {property.amenities.length > 0 && (
                <div className="rounded-3xl border border-[#E8DFD1] bg-white p-6 shadow-sm sm:p-8">
                  <h2 className="font-serif text-2xl font-semibold text-[#141416]">
                    Amenities & Facilities
                  </h2>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                    {property.amenities.map((item) => (
                      <div
                        key={item}
                        className="flex items-center gap-2.5 rounded-xl border border-[#EBE3D5] bg-[#FAF8F5] px-4 py-3 text-sm font-medium text-[#141416]"
                      >
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#C5A059]" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Floor Plan Section (when available) */}
              {(property.floor_plan_url || property.floor_plan_details.length > 0) && (
                <div className="rounded-3xl border border-[#E8DFD1] bg-white p-6 shadow-sm sm:p-8">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-2xl font-semibold text-[#141416]">
                      Architectural Floor Plan
                    </h2>
                    <span className="rounded-full bg-[#F4EFE6] px-3 py-1 text-[11px] font-semibold text-[#8A6D34]">
                      Indicative Layout
                    </span>
                  </div>

                  {property.floor_plan_url && (
                    <div className="mt-5 overflow-hidden rounded-2xl border border-[#DFD5C5] bg-[#F7F4EF] p-3">
                      <img
                        src={property.floor_plan_url}
                        alt={`${property.title} Floor Plan`}
                        className="w-full rounded-xl object-contain"
                      />
                    </div>
                  )}

                  {property.floor_plan_details.length > 0 && (
                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      {property.floor_plan_details.map((room) => (
                        <div
                          key={room.room}
                          className="flex items-center justify-between rounded-xl border border-[#EBE3D5] bg-[#FAF8F5] px-4 py-3 text-xs"
                        >
                          <span className="font-semibold text-[#141416]">{room.room}</span>
                          <span className="font-mono text-[#8A6D34]">
                            {room.dimensions}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Nearby Landmarks */}
              {property.landmarks.length > 0 && (
                <div className="rounded-3xl border border-[#E8DFD1] bg-white p-6 shadow-sm sm:p-8">
                  <h2 className="font-serif text-2xl font-semibold text-[#141416]">
                    Nearby Landmarks & Connectivity
                  </h2>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    {property.landmarks.map((lm) => (
                      <div
                        key={lm.name}
                        className="flex items-center justify-between rounded-xl border border-[#EBE3D5] bg-[#FAF8F5] px-4 py-3.5"
                      >
                        <div className="flex items-center gap-3">
                          <Navigation className="h-4 w-4 text-[#C5A059]" />
                          <div>
                            <p className="text-sm font-semibold text-[#141416]">{lm.name}</p>
                            <p className="text-[11px] text-[#665F56]">{lm.category}</p>
                          </div>
                        </div>
                        <span className="rounded-full bg-white px-3 py-1 font-mono text-xs font-semibold text-[#8A6D34] shadow-xs">
                          {lm.distance}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Sticky Sidebar: Broker Card + Enquiry Form */}
            <div className="space-y-6 lg:col-span-4">
              <div className="sticky top-28 space-y-6">
                {/* Broker Details Card */}
                <div className="rounded-3xl border border-[#DFD5C5] bg-[#0D0D0F] p-6 text-white shadow-xl">
                  <div className="flex items-center gap-4">
                    <img
                      src={settings.broker_image_url || "/images/properties/office-space.jpg"}
                      alt={settings.broker_name}
                      className="h-16 w-16 rounded-2xl object-cover ring-2 ring-[#C5A059]/60"
                    />
                    <div>
                      <span className="text-[10px] font-semibold tracking-widest text-[#C5A059] uppercase">
                        Dedicated Mandate Partner
                      </span>
                      <h3 className="font-serif text-xl font-semibold text-white">
                        {settings.broker_name}
                      </h3>
                      <p className="text-xs text-white/70">{settings.broker_title}</p>
                    </div>
                  </div>
                  <div className="mt-4 space-y-2 border-t border-white/10 pt-4 text-xs text-white/75">
                    <p className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-[#C5A059]" />
                      {settings.broker_rera_id}
                    </p>
                    <p className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-[#C5A059]" />
                      {settings.phone_number}
                    </p>
                    <p className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-[#C5A059]" />
                      {settings.email}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      triggerWhatsAppEnquiry({
                        property: {
                          id: property.id,
                          title: property.title,
                          property_code: property.property_code,
                          location: property.location,
                          price_display: property.price_display,
                        },
                      })
                    }
                    className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 text-sm font-semibold text-[#0D0D0F] transition hover:brightness-105"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Enquire on WhatsApp
                  </button>
                </div>

                {/* Property Enquiry Form */}
                <div className="rounded-3xl border border-[#DFD5C5] bg-white p-6 shadow-lg">
                  <h3 className="font-serif text-2xl font-semibold text-[#141416]">
                    Schedule a Private Viewing
                  </h3>
                  <p className="mt-1 text-xs text-[#665F56]">
                    Request floor plans, legal dossier, or chauffeur-assisted tour for{" "}
                    <span className="font-mono font-semibold text-[#8A6D34]">
                      {property.property_code}
                    </span>
                    .
                  </p>

                  {submittedCode ? (
                    <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
                      <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-700" />
                      <p className="mt-2 text-sm font-semibold text-emerald-950">
                        Viewing Request Registered
                      </p>
                      <p className="mt-1 text-xs text-emerald-800">
                        Reference:{" "}
                        <span className="font-mono font-bold">{submittedCode}</span>
                      </p>
                      <button
                        type="button"
                        onClick={() => setSubmittedCode(null)}
                        className="mt-4 rounded-lg bg-[#0D0D0F] px-4 py-2 text-xs font-semibold text-[#E2CB98]"
                      >
                        Send Another Note
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleEnquirySubmit} className="mt-5 space-y-3.5">
                      {formError && (
                        <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                          {formError}
                        </div>
                      )}
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#3D3934]">
                          Your Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={form.buyerName}
                          onChange={(e) =>
                            setFormEdits((prev) => ({ ...prev, buyerName: e.target.value }))
                          }
                          placeholder="Full name"
                          className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#C5A059] focus:bg-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#3D3934]">
                          Mobile Number *
                        </label>
                        <input
                          type="tel"
                          required
                          value={form.buyerMobile}
                          onChange={(e) =>
                            setFormEdits((prev) => ({ ...prev, buyerMobile: e.target.value }))
                          }
                          placeholder="+91 98200 00000"
                          className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#C5A059] focus:bg-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#3D3934]">
                          Email (Optional)
                        </label>
                        <input
                          type="email"
                          value={form.buyerEmail}
                          onChange={(e) =>
                            setFormEdits((prev) => ({ ...prev, buyerEmail: e.target.value }))
                          }
                          placeholder="email@domain.com"
                          className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#C5A059] focus:bg-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[#3D3934]">
                          <Calendar className="h-3.5 w-3.5 text-[#C5A059]" />
                          Preferred Visit Date
                        </label>
                        <input
                          type="date"
                          value={form.preferredVisitDate}
                          onChange={(e) =>
                            setFormEdits((prev) => ({
                              ...prev,
                              preferredVisitDate: e.target.value,
                            }))
                          }
                          className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#C5A059] focus:bg-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#3D3934]">
                          Message
                        </label>
                        <textarea
                          rows={3}
                          value={form.message}
                          onChange={(e) =>
                            setFormEdits((prev) => ({ ...prev, message: e.target.value }))
                          }
                          className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2 text-xs leading-relaxed outline-none focus:border-[#C5A059] focus:bg-white"
                        />
                      </div>

                      <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-[#EBE3D5] bg-[#FAF8F5] p-3 text-[11px] leading-relaxed text-[#665F56]">
                        <input
                          type="checkbox"
                          checked={form.consentGiven}
                          onChange={(e) =>
                            setFormEdits((prev) => ({
                              ...prev,
                              consentGiven: e.target.checked,
                            }))
                          }
                          className="mt-0.5 h-4 w-4 accent-[#0D0D0F]"
                        />
                        <span>
                          I consent to sharing my contact details and shortlisted
                          preferences with {settings.company_name} for this enquiry.
                        </span>
                      </label>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full cursor-pointer rounded-xl bg-[#0D0D0F] px-5 py-3 text-sm font-semibold text-[#E2CB98] transition hover:bg-[#232327] disabled:opacity-60"
                      >
                        {submitting ? "Submitting..." : "Submit Property Enquiry"}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 3. SIMILAR PROPERTIES */}
          {similarProperties.length > 0 && (
            <section className="mt-20 border-t border-[#E8DFD1] pt-14">
              <div className="flex items-end justify-between">
                <div>
                  <span className="text-xs font-semibold tracking-[0.22em] text-[#A6823B] uppercase">
                    Recommended Mandates
                  </span>
                  <h2 className="mt-1 font-serif text-3xl font-semibold text-[#141416]">
                    Similar Properties You May Consider
                  </h2>
                </div>
                <Link
                  href={`/properties?category=${encodeURIComponent(property.category)}`}
                  className="text-xs font-semibold text-[#8A6D34] hover:underline"
                >
                  View More in {property.category} →
                </Link>
              </div>
              <div className="mt-8 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
                {similarProperties.map((sim) => (
                  <PropertyCard key={sim.id} property={sim} />
                ))}
              </div>
            </section>
          )}
        </div>
      </PageTransition>

      {/* Lightbox Gallery Modal */}
      <AnimatePresence>
        {lightboxOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxOpen(false)}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0D0D0F]/95 p-4 backdrop-blur-md"
          >
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="absolute top-6 right-6 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
              aria-label="Close gallery"
            >
              <X className="h-5 w-5" />
            </button>
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[85vh] max-w-5xl"
            >
              <img
                src={images[activeImgIdx]?.image_url}
                alt={images[activeImgIdx]?.caption || property.title}
                className="max-h-[80vh] w-auto rounded-2xl object-contain"
              />
              {images[activeImgIdx]?.caption && (
                <p className="mt-3 text-center text-sm text-white/80">
                  {images[activeImgIdx].caption}
                </p>
              )}
              {images.length > 1 && (
                <div className="mt-4 flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveImgIdx((i) => (i - 1 + images.length) % images.length)
                    }
                    className="rounded-full bg-white/10 px-4 py-2 text-xs text-white hover:bg-white/20"
                  >
                    ← Prev
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveImgIdx((i) => (i + 1) % images.length)}
                    className="rounded-full bg-white/10 px-4 py-2 text-xs text-white hover:bg-white/20"
                  >
                    Next →
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
      <FloatingWhatsApp />
    </div>
  );
}
