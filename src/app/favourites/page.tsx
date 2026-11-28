"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Heart,
  Lock,
  MessageCircle,
  Send,
  UserCheck,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { FloatingWhatsApp } from "@/components/common/FloatingWhatsApp";
import { PropertyCard } from "@/components/property/PropertyCard";
import { PageTransition } from "@/components/common/MotionPrimitives";
import { useStore } from "@/components/providers/StoreProvider";

export default function FavouritesPage() {
  const {
    favouriteProperties,
    buyerProfile,
    saveBuyerProfile,
    triggerWhatsAppEnquiry,
    showToast,
    settings,
  } = useStore();

  const [nameInput, setNameInput] = useState<string | null>(null);
  const [mobileInput, setMobileInput] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState<string | null>(null);
  const [consentInput, setConsentInput] = useState<boolean | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const name = nameInput ?? buyerProfile?.name ?? "";
  const mobile = mobileInput ?? buyerProfile?.mobile ?? "";
  const email = emailInput ?? buyerProfile?.email ?? "";
  const consentGiven = consentInput ?? Boolean(buyerProfile?.consentGiven);

  const [selectedPropertyId, setSelectedPropertyId] = useState<string>("");
  const activeSelectedPropertyId =
    selectedPropertyId && favouriteProperties.some((p) => p.id === selectedPropertyId)
      ? selectedPropertyId
      : favouriteProperties[0]?.id || "";

  const [enquiryNote, setEnquiryNote] = useState("");
  const [sendingShortlistEnquiry, setSendingShortlistEnquiry] = useState(false);
  const [enquiryRef, setEnquiryRef] = useState<string | null>(null);

  const validateContact = (): string | null => {
    if (!name.trim() || !mobile.trim()) {
      return "Full name and mobile number are required.";
    }
    const digits = mobile.replace(/\D/g, "");
    if (digits.length < 10) {
      return "Please enter a valid 10-digit mobile number.";
    }
    if (!consentGiven) {
      return "Please check the consent box before sharing contact details with our broker.";
    }
    return null;
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateContact();
    if (validationError) {
      setProfileError(validationError);
      return;
    }
    setProfileError(null);
    setSavingProfile(true);
    try {
      await saveBuyerProfile({
        name: name.trim(),
        mobile: mobile.trim(),
        email: email.trim(),
        consentGiven,
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleShortlistEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateContact();
    if (validationError) {
      showToast({
        type: "error",
        title: "Contact Details & Consent Required",
        description: validationError,
      });
      return;
    }

    setSendingShortlistEnquiry(true);
    try {
      const targetProp =
        favouriteProperties.find((p) => p.id === activeSelectedPropertyId) ||
        favouriteProperties[0];
      const codes = favouriteProperties.map((p) => p.property_code).join(", ");
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId: targetProp?.id || null,
          buyerName: name.trim(),
          buyerMobile: mobile.trim(),
          buyerEmail: email.trim(),
          consentGiven,
          enquirySource: "Favourites Shortlist",
          message:
            enquiryNote.trim() ||
            `Shortlist enquiry for ${favouriteProperties.length} saved properties (${codes}).`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast({
          type: "error",
          title: "Could not send enquiry",
          description: data.error || "Please verify your details.",
        });
        return;
      }
      setEnquiryRef(data.enquiry?.enquiry_code || "SENT");
      showToast({
        type: "success",
        title: "Shortlist Enquiry Logged",
        description: `Ref ${data.enquiry?.enquiry_code}. Our advisor has received your shortlist request.`,
      });
    } finally {
      setSendingShortlistEnquiry(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <Navbar />

      <PageTransition className="pt-[65px] pb-20">
        <section className="border-b border-[#E8DFD1] bg-[#0D0D0F] py-14 text-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <span className="text-xs font-semibold tracking-[0.22em] text-[#C5A059] uppercase">
              Personal Shortlist
            </span>
            <div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h1 className="font-serif text-3xl font-semibold text-white sm:text-5xl">
                  Your Liked &amp; Saved Properties
                </h1>
                <p className="mt-2 max-w-2xl text-sm text-white/70">
                  Your liked residences and investment mandates are preserved across
                  sessions. Optionally link your buyer profile with consent to receive
                  private floor plans and tour slots.
                </p>
              </div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#C5A059]/40 bg-white/5 px-4 py-2 text-xs">
                <Heart className="h-4 w-4 fill-[#C5A059] text-[#C5A059]" />
                <span>{favouriteProperties.length} Saved</span>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12">
            {/* Liked Properties Grid */}
            <div className="lg:col-span-8">
              {favouriteProperties.length === 0 ? (
                <div className="rounded-3xl border border-[#E8DFD1] bg-white px-6 py-16 text-center shadow-sm">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#F4EFE6] text-[#C5A059]">
                    <Heart className="h-7 w-7" />
                  </div>
                  <h2 className="mt-4 font-serif text-2xl font-semibold text-[#141416]">
                    Your Shortlist Is Currently Empty
                  </h2>
                  <p className="mx-auto mt-2 max-w-md text-sm text-[#665F56]">
                    Tap the heart icon on any residence, villa, or commercial asset to
                    curate your personal shortlist across sessions.
                  </p>
                  <Link
                    href="/properties"
                    className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0D0D0F] px-6 py-3 text-xs font-semibold text-[#E2CB98] transition hover:bg-[#232327]"
                  >
                    Explore Properties
                    <ArrowRight className="h-4 w-4 text-[#C5A059]" />
                  </Link>
                </div>
              ) : (
                <div className="grid gap-6 md:grid-cols-2">
                  {favouriteProperties.map((prop) => (
                    <PropertyCard key={prop.id} property={prop} />
                  ))}
                </div>
              )}
            </div>

            {/* Sidebar: Privacy-First Buyer Profile + Shortlist Enquiry */}
            <div className="space-y-6 lg:col-span-4">
              {/* Buyer Profile Association Card */}
              <div className="rounded-3xl border border-[#DFD5C5] bg-white p-6 shadow-md">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <UserCheck className="h-5 w-5 text-[#C5A059]" />
                    <h2 className="font-serif text-xl font-semibold text-[#141416]">
                      Buyer Profile &amp; Privacy
                    </h2>
                  </div>
                  {buyerProfile?.consentGiven && (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                      Linked
                    </span>
                  )}
                </div>

                <p className="mt-2 flex items-start gap-2 rounded-xl bg-[#FAF8F5] p-3 text-[11px] leading-relaxed text-[#665F56]">
                  <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C5A059]" />
                  <span>
                    We never share your personal contact information with our broker desk
                    unless you explicitly submit it below with your consent.
                  </span>
                </p>

                <form onSubmit={handleSaveProfile} className="mt-4 space-y-3">
                  {profileError && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-medium text-red-700">
                      {profileError}
                    </div>
                  )}
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#3D3934]">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setNameInput(e.target.value)}
                      placeholder="Your full name"
                      className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2 text-sm outline-none focus:border-[#C5A059] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#3D3934]">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={mobile}
                      onChange={(e) => setMobileInput(e.target.value)}
                      placeholder="+91 88889 92323"
                      className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2 text-sm outline-none focus:border-[#C5A059] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#3D3934]">
                      Email Address (Optional)
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="you@domain.com"
                      className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2 text-sm outline-none focus:border-[#C5A059] focus:bg-white"
                    />
                  </div>

                  <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-[#EBE3D5] bg-[#FAF8F5] p-3 text-[11px] leading-relaxed text-[#665F56]">
                    <input
                      type="checkbox"
                      checked={consentGiven}
                      onChange={(e) => setConsentInput(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-[#0D0D0F]"
                    />
                    <span>
                      I consent to associating my shortlisted properties with my buyer
                      profile and sharing my contact info with{" "}
                      {settings?.company_name || "Royal Tech Properties Pvt. Ltd."}.
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="w-full cursor-pointer rounded-xl border border-[#0D0D0F] bg-[#0D0D0F] px-4 py-2.5 text-xs font-semibold text-[#E2CB98] transition hover:bg-[#232327] disabled:opacity-60"
                  >
                    {savingProfile ? "Saving Profile..." : "Save Profile & Link Shortlist"}
                  </button>
                </form>
              </div>

              {/* Shortlist Enquiry Card */}
              {favouriteProperties.length > 0 && (
                <div className="rounded-3xl border border-[#DFD5C5] bg-[#0D0D0F] p-6 text-white shadow-xl">
                  <h3 className="font-serif text-xl font-semibold text-[#E2CB98]">
                    Enquire About Your Shortlist
                  </h3>
                  <p className="mt-1 text-xs text-white/70">
                    Request consolidated floor plans or private tours for your saved
                    properties.
                  </p>

                  {enquiryRef ? (
                    <div className="mt-4 rounded-2xl border border-[#C5A059]/30 bg-white/5 p-4 text-center">
                      <CheckCircle2 className="mx-auto h-7 w-7 text-[#C5A059]" />
                      <p className="mt-2 text-sm font-semibold">
                        Shortlist Enquiry Sent ({enquiryRef})
                      </p>
                      <button
                        type="button"
                        onClick={() => setEnquiryRef(null)}
                        className="mt-3 text-xs text-[#E2CB98] underline"
                      >
                        Send another request
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleShortlistEnquiry} className="mt-4 space-y-3">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-white/80">
                          Primary Property of Interest
                        </label>
                        <select
                          value={activeSelectedPropertyId}
                          onChange={(e) => setSelectedPropertyId(e.target.value)}
                          className="w-full rounded-xl border border-white/15 bg-[#18181B] px-3 py-2 text-xs text-white outline-none focus:border-[#C5A059]"
                        >
                          {favouriteProperties.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.property_code} — {p.title}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-white/80">
                          Notes / Preferred Tour Schedule
                        </label>
                        <textarea
                          rows={2}
                          value={enquiryNote}
                          onChange={(e) => setEnquiryNote(e.target.value)}
                          placeholder="e.g. Arrange weekend site visits for my shortlisted homes..."
                          className="w-full rounded-xl border border-white/15 bg-[#18181B] px-3 py-2 text-xs text-white placeholder:text-white/40 outline-none focus:border-[#C5A059]"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={sendingShortlistEnquiry}
                        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#C5A059] px-4 py-2.5 text-xs font-semibold text-[#0D0D0F] transition hover:bg-[#D6B87A]"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {sendingShortlistEnquiry
                          ? "Sending..."
                          : "Submit Shortlist Enquiry"}
                      </button>
                    </form>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      const target =
                        favouriteProperties.find((p) => p.id === activeSelectedPropertyId) ||
                        favouriteProperties[0];
                      triggerWhatsAppEnquiry({
                        property: target
                          ? {
                              id: target.id,
                              title: target.title,
                              property_code: target.property_code,
                              location: target.location,
                              price_display: target.price_display,
                            }
                          : null,
                      });
                    }}
                    className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-2.5 text-xs font-semibold text-[#0D0D0F] transition hover:brightness-105"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Enquire on WhatsApp
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </PageTransition>

      <Footer />
      <FloatingWhatsApp />
    </div>
  );
}
