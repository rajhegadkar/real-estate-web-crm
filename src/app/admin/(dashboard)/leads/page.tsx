"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Calendar, Heart, MessageCircle, StickyNote, X } from "lucide-react";
import { LEAD_STATUSES, type Buyer, type LeadStatus } from "@/types/database";
import { buildWhatsAppUrl, formatShortDate } from "@/lib/utils";

const STATUS_BADGE: Record<LeadStatus, string> = {
  "New Lead": "bg-amber-50 text-amber-800 border-amber-200",
  Contacted: "bg-sky-50 text-sky-800 border-sky-200",
  Interested: "bg-violet-50 text-violet-800 border-violet-200",
  "Site Visit Scheduled": "bg-indigo-50 text-indigo-800 border-indigo-200",
  Negotiation: "bg-orange-50 text-orange-800 border-orange-200",
  Converted: "bg-emerald-50 text-emerald-800 border-emerald-200",
  "Not Interested": "bg-stone-100 text-stone-600 border-stone-200",
};

export default function AdminLeadsPage() {
  const [buyers, setBuyers] = useState<Buyer[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeModalBuyer, setActiveModalBuyer] = useState<Buyer | null>(null);
  const [statusInput, setStatusInput] = useState<LeadStatus>("New Lead");
  const [followUpInput, setFollowUpInput] = useState("");
  const [notesInput, setNotesInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadLeads = useCallback(async () => {
    try {
      const res = await fetch("/api/buyers", { cache: "no-store" });
      const data = await res.json();
      setBuyers((data.buyers || []).filter((b: Buyer) => b.consent_given));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/buyers", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setBuyers((data.buyers || []).filter((b: Buyer) => b.consent_given));
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const quickUpdateStatus = async (buyerId: string, newStatus: LeadStatus) => {
    setErrorMsg(null);
    const res = await fetch(`/api/buyers/${buyerId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ leadStatus: newStatus }),
    });
    if (res.ok) {
      loadLeads();
    } else {
      const err = await res.json().catch(() => ({}));
      setErrorMsg(err.error || "Unable to update lead status.");
    }
  };

  const openEditor = (buyer: Buyer) => {
    setErrorMsg(null);
    setActiveModalBuyer(buyer);
    setStatusInput(buyer.lead_status);
    setFollowUpInput(buyer.follow_up_date || "");
    setNotesInput(buyer.broker_notes || "");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModalBuyer) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/buyers/${activeModalBuyer.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadStatus: statusInput,
          followUpDate: followUpInput || null,
          brokerNotes: notesInput,
        }),
      });
      if (res.ok) {
        setActiveModalBuyer(null);
        loadLeads();
      } else {
        const err = await res.json().catch(() => ({}));
        setErrorMsg(err.error || "Unable to save follow-up.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-[#141416]">
          CRM Lead Pipeline Management
        </h1>
        <p className="mt-1 text-sm text-[#665F56]">
          Manage buyer progression across all 7 CRM stages, schedule follow-ups, add
          broker notes, and launch instant WhatsApp follow-ups.
        </p>
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3 text-xs font-medium text-red-700">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="rounded-3xl border border-[#E8DFD1] bg-white p-12 text-center text-sm text-[#665F56]">
          Loading CRM pipeline...
        </div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {LEAD_STATUSES.map((stage) => {
            const stageBuyers = buyers.filter((b) => b.lead_status === stage);
            return (
              <div
                key={stage}
                className="w-76 shrink-0 rounded-2xl border border-[#DFD5C5] bg-white p-3.5 shadow-xs"
              >
                <div className="flex items-center justify-between border-b border-[#EBE3D5] pb-2.5">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[stage]}`}
                  >
                    {stage}
                  </span>
                  <span className="font-mono text-xs font-bold text-[#8A6D34]">
                    {stageBuyers.length}
                  </span>
                </div>

                <div className="mt-3 space-y-3">
                  {stageBuyers.length === 0 ? (
                    <p className="py-6 text-center text-[11px] text-[#665F56]">
                      No leads in stage
                    </p>
                  ) : (
                    stageBuyers.map((buyer) => (
                      <div
                        key={buyer.id}
                        className="rounded-xl border border-[#EBE3D5] bg-[#FAF8F5] p-3.5 transition hover:border-[#C5A059]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-[#141416]">
                              {buyer.name}
                            </p>
                            <p className="font-mono text-[11px] text-[#665F56]">
                              {buyer.mobile}
                            </p>
                          </div>
                          {buyer.follow_up_date && (
                            <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#8A6D34]">
                              {formatShortDate(buyer.follow_up_date)}
                            </span>
                          )}
                        </div>

                        {buyer.interested_properties &&
                          buyer.interested_properties.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1">
                              {buyer.interested_properties.slice(0, 2).map((ip) => (
                                <span
                                  key={ip.id}
                                  className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 text-[10px] font-medium text-[#3D3934]"
                                >
                                  <Heart className="h-2.5 w-2.5 fill-[#C5A059] text-[#C5A059]" />
                                  {ip.property_code}
                                </span>
                              ))}
                            </div>
                          )}

                        {buyer.broker_notes && (
                          <p className="mt-2 line-clamp-2 text-[11px] text-[#665F56]">
                            {buyer.broker_notes}
                          </p>
                        )}

                        <div className="mt-3 space-y-2 border-t border-[#E8DFD1] pt-2.5">
                          <select
                            value={buyer.lead_status}
                            onChange={(e) =>
                              quickUpdateStatus(
                                buyer.id,
                                e.target.value as LeadStatus
                              )
                            }
                            aria-label={`Change status for ${buyer.name}`}
                            className="w-full rounded-lg border border-[#DFD5C5] bg-white px-2 py-1 text-[11px] font-semibold outline-none"
                          >
                            {LEAD_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                Move to: {st}
                              </option>
                            ))}
                          </select>

                          <div className="flex items-center gap-2">
                            {buyer.mobile && (
                              <a
                                href={buildWhatsAppUrl(
                                  buyer.mobile,
                                  `Hello ${buyer.name}, following up from Royal Tech Properties Pvt. Ltd. regarding your property requirement.`
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#25D366] px-2.5 py-1.5 text-[11px] font-semibold text-[#0D0D0F] hover:brightness-105"
                              >
                                <MessageCircle className="h-3 w-3" /> WhatsApp
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => openEditor(buyer)}
                              className="cursor-pointer rounded-lg bg-[#0D0D0F] px-3 py-1.5 text-[11px] font-semibold text-[#E2CB98]"
                            >
                              Notes
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Notes & Follow-Up Editor Modal */}
      {activeModalBuyer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0D0F]/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-[#DFD5C5] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-2xl font-semibold text-[#141416]">
                {activeModalBuyer.name}
              </h3>
              <button
                type="button"
                onClick={() => setActiveModalBuyer(null)}
                className="rounded-lg p-1 hover:bg-[#F4EFE6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#3D3934]">
                  Lead Status
                </label>
                <select
                  value={statusInput}
                  onChange={(e) => setStatusInput(e.target.value as LeadStatus)}
                  className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3 py-2 text-xs font-semibold outline-none"
                >
                  {LEAD_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-[#3D3934]">
                  <Calendar className="h-3.5 w-3.5 text-[#C5A059]" /> Follow-up Date
                </label>
                <input
                  type="date"
                  value={followUpInput}
                  onChange={(e) => setFollowUpInput(e.target.value)}
                  className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3 py-2 text-xs outline-none"
                />
              </div>
              <div>
                <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-[#3D3934]">
                  <StickyNote className="h-3.5 w-3.5 text-[#C5A059]" /> Follow-up Notes
                </label>
                <textarea
                  rows={4}
                  value={notesInput}
                  onChange={(e) => setNotesInput(e.target.value)}
                  className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3 py-2 text-xs outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveModalBuyer(null)}
                  className="rounded-xl border border-[#DFD5C5] px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="cursor-pointer rounded-xl bg-[#0D0D0F] px-5 py-2 text-xs font-semibold text-[#E2CB98]"
                >
                  {saving ? "Saving..." : "Save Follow-up"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
