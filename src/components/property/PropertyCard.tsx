"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  BedDouble,
  Heart,
  MapPin,
  Maximize2,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import type { Property } from "@/types/database";
import { useStore } from "@/components/providers/StoreProvider";
import { cn } from "@/lib/utils";

const STATUS_STYLE: Record<string, string> = {
  Available: "bg-emerald-950/85 text-emerald-200 border-emerald-500/40",
  Reserved: "bg-amber-950/85 text-amber-200 border-amber-500/40",
  Sold: "bg-rose-950/90 text-rose-200 border-rose-500/40",
  Rented: "bg-indigo-950/90 text-indigo-200 border-indigo-500/40",
};

export function PropertyCard({ property }: { property: Property }) {
  const { isFavourite, toggleFavourite, triggerWhatsAppEnquiry } = useStore();
  const liked = isFavourite(property.id);
  const [pulseKey, setPulseKey] = useState(0);

  const primaryImage =
    property.images?.find((i) => i.is_primary)?.image_url ||
    property.images?.[0]?.image_url ||
    "/images/properties/apartment-interior.jpg";

  const handleLike = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setPulseKey((k) => k + 1);
    await toggleFavourite(property.id);
  };

  const handleWhatsApp = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    await triggerWhatsAppEnquiry({
      property: {
        id: property.id,
        title: property.title,
        property_code: property.property_code,
        location: property.location,
        price_display: property.price_display,
      },
    });
  };

  return (
    <motion.article
      whileHover={{ y: -6 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="group luxury-shadow hover:luxury-shadow-hover flex h-full flex-col overflow-hidden rounded-2xl border border-[#E8DFD1] bg-white transition-shadow duration-300"
    >
      {/* Image Header */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EBE3D5]">
        <Link href={`/properties/${property.slug}`} className="block h-full w-full">
          <img
            src={primaryImage}
            alt={property.title}
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D0D0F]/70 via-[#0D0D0F]/10 to-transparent" />
        </Link>

        {/* Top Badges */}
        <div className="pointer-events-none absolute top-3.5 right-3.5 left-3.5 flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full border border-white/20 bg-[#0D0D0F]/80 px-2.5 py-1 font-mono text-[11px] font-medium text-[#E2CB98] backdrop-blur-sm">
              {property.property_code}
            </span>
            <span
              className={cn(
                "rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-sm",
                STATUS_STYLE[property.availability_status] || STATUS_STYLE.Available
              )}
            >
              {property.availability_status}
            </span>
            {property.is_featured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#C5A059] px-2.5 py-1 text-[11px] font-semibold text-[#0D0D0F]">
                <Sparkles className="h-3 w-3" />
                Featured
              </span>
            )}
          </div>

          {/* Animated Like / Favourite Heart Button */}
          <motion.button
            type="button"
            onClick={handleLike}
            whileTap={{ scale: 0.85 }}
            aria-label={liked ? "Remove from favourites" : "Save to favourites"}
            className={cn(
              "pointer-events-auto relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border backdrop-blur-md transition",
              liked
                ? "border-[#C5A059] bg-[#0D0D0F]/90 text-[#C5A059]"
                : "border-white/30 bg-[#0D0D0F]/55 text-white hover:border-[#C5A059] hover:bg-[#0D0D0F]/85"
            )}
          >
            {pulseKey > 0 && liked && (
              <motion.span
                key={pulseKey}
                initial={{ scale: 0.6, opacity: 0.8 }}
                animate={{ scale: 1.9, opacity: 0 }}
                transition={{ duration: 0.55 }}
                className="absolute inset-0 rounded-full border-2 border-[#C5A059]"
              />
            )}
            <motion.div
              animate={liked ? { scale: [1, 1.28, 1] } : { scale: 1 }}
              transition={{ duration: 0.3 }}
            >
              <Heart
                className={cn(
                  "h-4.5 w-4.5 transition-colors",
                  liked ? "fill-[#C5A059] text-[#C5A059]" : "text-white"
                )}
              />
            </motion.div>
          </motion.button>
        </div>

        {/* Bottom Image Overlay: Price & Construction Status */}
        <div className="pointer-events-none absolute right-3.5 bottom-3 left-3.5 flex items-end justify-between gap-2 text-white">
          <div>
            <span className="block text-[11px] font-medium tracking-wider text-white/80 uppercase">
              {property.listing_type === "Rent" ? "Monthly Lease" : "Asking Price"}
            </span>
            <span className="font-serif text-2xl font-bold tracking-tight text-white">
              {property.price_display}
            </span>
          </div>
          <span className="rounded-lg border border-white/20 bg-white/15 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md">
            {property.construction_status}
          </span>
        </div>
      </div>

      {/* Card Content */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold tracking-wider text-[#A6823B] uppercase">
            {property.category}
          </span>
          <span className="rounded-md bg-[#F4EFE6] px-2 py-0.5 text-[11px] font-semibold text-[#3D3934]">
            {property.bhk_label}
          </span>
        </div>

        <Link
          href={`/properties/${property.slug}`}
          className="mt-2 line-clamp-1 font-serif text-xl font-semibold text-[#141416] transition-colors group-hover:text-[#A6823B]"
        >
          {property.title}
        </Link>

        <div className="mt-1.5 flex items-center gap-1.5 text-xs text-[#665F56]">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C5A059]" />
          <span className="line-clamp-1">{property.location}</span>
        </div>

        {/* Areas & Specs */}
        <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-[#EBE3D5] bg-[#FAF8F5] p-3 text-xs">
          <div className="flex items-center gap-2">
            <Maximize2 className="h-3.5 w-3.5 text-[#C5A059]" />
            <div>
              <span className="block text-[10px] text-[#665F56] uppercase">Carpet Area</span>
              <span className="font-semibold text-[#141416]">
                {property.carpet_area.toLocaleString("en-IN")} sq.ft.
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 border-l border-[#E8DFD1] pl-2.5">
            <BedDouble className="h-3.5 w-3.5 text-[#C5A059]" />
            <div>
              <span className="block text-[10px] text-[#665F56] uppercase">Built-up</span>
              <span className="font-semibold text-[#141416]">
                {property.builtup_area.toLocaleString("en-IN")} sq.ft.
              </span>
            </div>
          </div>
        </div>

        {/* Short Description */}
        <p className="mt-3.5 line-clamp-2 text-xs leading-relaxed text-[#665F56]">
          {property.description}
        </p>

        {/* Amenities Pills */}
        {property.amenities.length > 0 && (
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {property.amenities.slice(0, 3).map((amenity) => (
              <span
                key={amenity}
                className="rounded-md border border-[#E8DFD1] bg-[#FAF8F5] px-2 py-0.5 text-[11px] text-[#3D3934]"
              >
                {amenity}
              </span>
            ))}
            {property.amenities.length > 3 && (
              <span className="rounded-md bg-[#F4EFE6] px-2 py-0.5 text-[11px] font-medium text-[#8A6D34]">
                +{property.amenities.length - 3} more
              </span>
            )}
          </div>
        )}

        {/* Footer CTA Actions */}
        <div className="mt-auto flex items-center gap-2.5 border-t border-[#EBE3D5] pt-4">
          <Link
            href={`/properties/${property.slug}`}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0D0D0F] px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#232327]"
          >
            <span>View Details</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#C5A059]" />
          </Link>
          <button
            type="button"
            onClick={handleWhatsApp}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#25D366]/50 bg-[#25D366]/10 px-3.5 py-2.5 text-xs font-semibold text-[#126B34] transition hover:bg-[#25D366] hover:text-[#0D0D0F]"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>WhatsApp</span>
          </button>
        </div>
      </div>
    </motion.article>
  );
}
