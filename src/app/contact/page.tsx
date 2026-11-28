"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { FloatingWhatsApp } from "@/components/common/FloatingWhatsApp";
import { PageTransition } from "@/components/common/MotionPrimitives";
import { useStore } from "@/components/providers/StoreProvider";

export default function ContactPage() {
  const { settings, triggerWhatsAppEnquiry, showToast } = useStore();
  const [form, setForm] = useState({
    buyerName: "",
    buyerMobile: "",
    buyerEmail: "",
    message: "",
    consentGiven: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [successCode, setSuccessCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!form.buyerName.trim() || !form.buyerMobile.trim()) {
      setError("Name and mobile number are required.");
      return;
    }
    if (form.buyerMobile.replace(/\D/g, "").length < 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (!form.consentGiven) {
      setError("Please check the consent box so our broker may contact you.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          enquirySource: "General Contact",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to submit contact request.");
        return;
      }
      setSuccessCode(data.enquiry?.enquiry_code || "SUBMITTED");
      setForm({
        buyerName: "",
        buyerMobile: "",
        buyerEmail: "",
        message: "",
        consentGiven: false,
      });
      showToast({
        type: "success",
        title: "Message Received",
        description: `Enquiry reference ${data.enquiry?.enquiry_code} has been assigned to a partner.`,
      });
    } catch {
      setError("Network error while submitting form.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <Navbar />

      <PageTransition className="pt-[65px] pb-20">
        <section className="border-b border-[#E8DFD1] bg-[#0D0D0F] py-14 text-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <span className="text-xs font-semibold tracking-[0.22em] text-[#C5A059] uppercase">
              Advisory Desk
            </span>
            <h1 className="mt-2 font-serif text-3xl font-semibold sm:text-5xl">
              Connect With {settings?.company_name || "Royal Tech Properties Pvt. Ltd."}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-white/70">
              Whether acquiring a flagship family residence, leasing corporate headquarters,
              or listing an exclusive mandate, our senior advisory team is at your service.
            </p>
          </div>
        </section>

        <div className="mx-auto mt-12 grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-3xl border border-[#E8DFD1] bg-white p-7 shadow-sm">
              <h2 className="font-serif text-2xl font-semibold text-[#141416]">
                Office & Direct Lines
              </h2>
              <div className="mt-6 space-y-5 text-sm">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0D0D0F] text-[#C5A059]">
                    <MapPin className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <p className="font-semibold text-[#141416]">Private Client Office</p>
                    <p className="mt-0.5 text-xs text-[#665F56]">
                      {settings?.business_address}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0D0D0F] text-[#C5A059]">
                    <Phone className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <p className="font-semibold text-[#141416]">Telephone</p>
                    <p className="mt-0.5 text-xs text-[#665F56]">{settings?.phone_number}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0D0D0F] text-[#C5A059]">
                    <Mail className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <p className="font-semibold text-[#141416]">Advisory Email</p>
                    <p className="mt-0.5 text-xs text-[#665F56]">{settings?.email}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0D0D0F] text-[#C5A059]">
                    <ShieldCheck className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <p className="font-semibold text-[#141416]">Corporate Registration &amp; Hours</p>
                    <p className="mt-0.5 font-mono text-xs text-[#665F56]">
                      {settings?.broker_rera_id} • Open daily until 8:30 PM
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => triggerWhatsAppEnquiry({ property: null })}
                className="mt-7 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 py-3.5 text-sm font-semibold text-[#0D0D0F] transition hover:brightness-105"
              >
                <MessageCircle className="h-4.5 w-4.5" />
                Enquire Directly on WhatsApp
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-3xl border border-[#DFD5C5] bg-white p-7 shadow-lg sm:p-9">
              {successCode ? (
                <div className="py-12 text-center">
                  <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-700" />
                  <h2 className="mt-4 font-serif text-3xl font-semibold text-[#141416]">
                    Thank You for Reaching Out
                  </h2>
                  <p className="mt-2 text-sm text-[#665F56]">
                    Your enquiry code is{" "}
                    <span className="font-mono font-bold text-[#0D0D0F]">
                      {successCode}
                    </span>
                    . Our managing advisor will contact you shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSuccessCode(null)}
                    className="mt-6 rounded-xl bg-[#0D0D0F] px-6 py-3 text-xs font-semibold text-[#E2CB98]"
                  >
                    Submit Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <h2 className="font-serif text-2xl font-semibold text-[#141416]">
                    Send a Direct Message
                  </h2>
                  {error && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                      {error}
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
                        value={form.buyerName}
                        onChange={(e) => setForm({ ...form, buyerName: e.target.value })}
                        placeholder="Your full name"
                        className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-4 py-2.5 text-sm outline-none focus:border-[#C5A059] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#3D3934]">
                        Mobile / WhatsApp Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={form.buyerMobile}
                        onChange={(e) =>
                          setForm({ ...form, buyerMobile: e.target.value })
                        }
                        placeholder="+91 98200 00000"
                        className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-4 py-2.5 text-sm outline-none focus:border-[#C5A059] focus:bg-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#3D3934]">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={form.buyerEmail}
                      onChange={(e) => setForm({ ...form, buyerEmail: e.target.value })}
                      placeholder="name@company.com"
                      className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-4 py-2.5 text-sm outline-none focus:border-[#C5A059] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#3D3934]">
                      How Can We Assist You?
                    </label>
                    <textarea
                      rows={4}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      placeholder="Share your budget, target micro-markets, or mandate details..."
                      className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-4 py-2.5 text-sm outline-none focus:border-[#C5A059] focus:bg-white"
                    />
                  </div>
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#EBE3D5] bg-[#FAF8F5] p-3.5 text-xs text-[#665F56]">
                    <input
                      type="checkbox"
                      checked={form.consentGiven}
                      onChange={(e) =>
                        setForm({ ...form, consentGiven: e.target.checked })
                      }
                      className="mt-0.5 h-4 w-4 accent-[#0D0D0F]"
                    />
                    <span>
                      I consent to sharing my contact details with{" "}
                      {settings?.company_name || "Royal Tech Properties Pvt. Ltd."} so a partner may
                      respond to my enquiry.
                    </span>
                  </label>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full cursor-pointer rounded-xl bg-[#0D0D0F] px-6 py-3.5 text-sm font-semibold text-[#E2CB98] transition hover:bg-[#232327] disabled:opacity-60"
                  >
                    {submitting ? "Sending..." : "Submit Contact Request"}
                  </button>
                </form>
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
