"use client";

import React from "react";
import Link from "next/link";
import {
  Building2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { PROPERTY_CATEGORIES } from "@/types/database";

export function Footer() {
  const { settings, triggerWhatsAppEnquiry } = useStore();

  const companyName = settings?.company_name || "Royal Tech Properties Pvt. Ltd.";
  const socials = settings?.social_links;

  return (
    <footer className="border-t border-[#C5A059]/25 bg-[#0D0D0F] text-white">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div>
            <Link href="/" className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#C5A059]/50 bg-[#18181B] text-[#C5A059]">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <span className="block font-serif text-xl font-semibold tracking-wide text-white">
                  {companyName}
                </span>
                <span className="block text-[10px] tracking-[0.2em] text-[#C5A059] uppercase">
                  {settings?.tagline || "Private Luxury Real Estate"}
                </span>
              </div>
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-white/65">
              4.6★ Google rated property management &amp; real estate advisory in Punawale,
              Thergaon, Wakad &amp; Pune — covering 1–4 BHK flats, row houses, commercial
              offices, online rent agreements, and police verification.
            </p>
            <div className="mt-6 flex items-center gap-3">
              {socials?.instagram && (
                <a
                  href={socials.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:border-[#C5A059] hover:text-[#C5A059]"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                  </svg>
                </a>
              )}
              {socials?.linkedin && (
                <a
                  href={socials.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:border-[#C5A059] hover:text-[#C5A059]"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                    <rect width="4" height="12" x="2" y="9" />
                    <circle cx="4" cy="4" r="2" />
                  </svg>
                </a>
              )}
              {socials?.facebook && (
                <a
                  href={socials.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:border-[#C5A059] hover:text-[#C5A059]"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                  </svg>
                </a>
              )}
              {socials?.youtube && (
                <a
                  href={socials.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:border-[#C5A059] hover:text-[#C5A059]"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
                    <path d="m10 15 5-3-5-3v6Z" />
                  </svg>
                </a>
              )}
            </div>
          </div>

          {/* Categories */}
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#E2CB98]">
              Property Portfolio
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/70">
              {PROPERTY_CATEGORIES.map((cat) => (
                <li key={cat}>
                  <Link
                    href={`/properties?category=${encodeURIComponent(cat)}`}
                    className="transition hover:text-[#C5A059]"
                  >
                    {cat}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Navigation */}
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#E2CB98]">
              Client Services
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/70">
              <li>
                <Link href="/properties" className="transition hover:text-[#C5A059]">
                  Browse All Listings
                </Link>
              </li>
              <li>
                <Link href="/properties?featured=1" className="transition hover:text-[#C5A059]">
                  Featured Signature Mandates
                </Link>
              </li>
              <li>
                <Link href="/properties?listingType=Rent" className="transition hover:text-[#C5A059]">
                  Rentals &amp; Commercial Leases
                </Link>
              </li>
              <li>
                <Link href="/favourites" className="transition hover:text-[#C5A059]">
                  My Shortlisted Properties
                </Link>
              </li>
              <li>
                <Link href="/contact" className="transition hover:text-[#C5A059]">
                  Schedule Private Consultation
                </Link>
              </li>
              <li>
                <Link href="/admin" className="transition hover:text-[#C5A059]">
                  CRM Login
                </Link>
              </li>
            </ul>
          </div>

          {/* Office & WhatsApp */}
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#E2CB98]">
              Advisory Desk
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-white/70">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C5A059]" />
                <span>
                  {settings?.business_address ||
                    "Office No. 404, Siddheshhila Elae Theia Business Park, Kate Wasti Rd, Punawale, Pune 411033"}
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#C5A059]" />
                <span>{settings?.phone_number || "+91 88889 92323"}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#C5A059]" />
                <span>{settings?.email || "envizigroup@gmail.com"}</span>
              </li>
            </ul>
            <button
              type="button"
              onClick={() => triggerWhatsAppEnquiry({ property: null })}
              className="mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 text-sm font-semibold text-[#0D0D0F] transition hover:brightness-110"
            >
              <MessageCircle className="h-4 w-4" />
              Chat on WhatsApp Business
            </button>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-white/50 sm:flex-row">
          <p>
            © {new Date().getFullYear()} {companyName}.{" "}
            {settings?.broker_rera_id || "CIN: U45309PN2016PTC158991"} • Open until 8:30 PM.
          </p>
          <p>Private Real Estate Brokerage & Property Management CRM</p>
        </div>
      </div>
    </footer>
  );
}
