"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Calendar,
  Heart,
  Lock,
  MessageCircle,
  Search,
  StickyNote,
  Trash2,
  X,
} from "lucide-react";
import {
  LEAD_STATUSES,
  type Buyer,
  type LeadActivity,
  type LeadStatus,
} from "@/types/database";
import { buildWhatsAppUrl, formatShortDate } from "@/lib/utils";

export default function AdminBuyersPage() {
  const [buyers, setBuyers] = useState<Buyer[]>([]);
  const [anonCount, setAnonCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [selectedBuyer, setSelectedBuyer] = useState<Buyer | null>(null);
  const [activities, setActivities] = useState<LeadActivity[]>([]);
  const [editStatus, setEditStatus] = useState<LeadStatus>("New Lead");
  const [editFollowUp, setEditFollowUp] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Buyer | null>(null);

  const loadBuyers = useCallback(async () => {
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set("search", search.trim());
      if (statusFilter !== "All") qs.set("leadStatus", statusFilter);
      const res = await fetch(`/api/buyers?${qs.toString()}`, { cache: "no-store" });
      const data = await res.json();
      setBuyers(data.buyers || []);
      setAnonCount(data.anonymousShortlistCount || 0);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams();
    if (search.trim()) qs.set("search", search.trim());
    if (statusFilter !== "All") qs.set("leadStatus", statusFilter);
    fetch(`/api/buyers?${qs.toString()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setBuyers(data.buyers || []);
        setAnonCount(data.anonymousShortlistCount || 0);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, statusFilter]);

  const openBuyerModal = async (buyer: Buyer) => {
    setErrorMsg(null);
    setSelectedBuyer(buyer);
    setEditStatus(buyer.lead_status);
    setEditFollowUp(buyer.follow_up_date || "");
    setEditNotes(buyer.broker_notes || "");
    const res = await fetch(`/api/buyers/${buyer.id}`);
    if (res.ok) {
      const data = await res.json();
      setActivities(data.activities || []);
    }
  };

  const handleSaveLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBuyer) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/buyers/${selectedBuyer.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadStatus: editStatus,
          followUpDate: editFollowUp || null,
          brokerNotes: editNotes,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setActivities(data.activities || []);
        setSelectedBuyer(null);
        loadBuyers();
      } else {
        const err = await res.json().catch(() => ({}));
        setErrorMsg(err.error || "Unable to update lead.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBuyer = async () => {
    if (!deleteTarget) return;
    setErrorMsg(null);
    const res = await fetch(`/api/buyers/${deleteTarget.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setDeleteTarget(null);
      loadBuyers();
    } else {
      const err = await res.json().catch(() => ({}));
      setDeleteTarget(null);
      setErrorMsg(err.error || "Unable to delete buyer.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#141416]">
            Buyer Profiles & Shortlist CRM
          </h1>
          <p className="mt-1 text-sm text-[#665F56]">
            Track interested buyers, liked property shortlists, follow-up dates, and
            contact consented leads directly via WhatsApp.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-[#DFD5C5] bg-white px-4 py-2 text-xs text-[#665F56]">
          <Lock className="h-3.5 w-3.5 text-[#C5A059]" />
          <span>
            Anonymous Shortlist Sessions (Consent Protected):{" "}
            <strong className="text-[#141416]">{anonCount}</strong>
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 rounded-2xl border border-[#E8DFD1] bg-white p-4 shadow-xs">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A6D34]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search consented buyers by name, mobile, email, or notes..."
            className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] py-2 pr-4 pl-10 text-xs outline-none focus:border-[#C5A059]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2 text-xs font-medium outline-none"
        >
          <option value="All">All Lead Statuses</option>
          {LEAD_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {/* Buyers Table */}
      <div className="overflow-hidden rounded-3xl border border-[#E8DFD1] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#EBE3D5] bg-[#FAF8F5] text-[11px] font-semibold tracking-wider text-[#665F56] uppercase">
              <tr>
                <th className="px-5 py-3.5">Buyer & Contact</th>
                <th className="px-4 py-3.5">Interested & Liked Properties</th>
                <th className="px-4 py-3.5">Lead Status</th>
                <th className="px-4 py-3.5">Follow-Up & Date</th>
                <th className="px-4 py-3.5">Broker Notes</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EBE3D5]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-[#665F56]">
                    Loading buyer profiles...
                  </td>
                </tr>
              ) : buyers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-[#665F56]">
                    No buyer records found.
                  </td>
                </tr>
              ) : (
                buyers.map((b) => (
                  <tr key={b.id} className="align-top transition hover:bg-[#FAF8F5]/70">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#141416]">
                        {b.name || "Private Visitor"}
                      </p>
                      {b.consent_given ? (
                        <div className="mt-1 space-y-0.5 text-[11px] text-[#665F56]">
                          <p className="font-mono text-[#141416]">{b.mobile}</p>
                          {b.email && <p>{b.email}</p>}
                        </div>
                      ) : (
                        <span className="mt-1 inline-flex items-center gap-1 rounded bg-stone-100 px-2 py-0.5 text-[10px] text-stone-600">
                          <Lock className="h-2.5 w-2.5" /> No Contact Consent Shared
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <div className="space-y-1.5">
                        {(b.favourites || []).map((fav) => (
                          <div
                            key={fav.id}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8DFD1] bg-[#FAF8F5] px-2.5 py-1 text-[11px] mr-1.5"
                          >
                            <Heart className="h-3 w-3 fill-[#C5A059] text-[#C5A059]" />
                            <span className="font-mono font-semibold text-[#8A6D34]">
                              {fav.property_code}
                            </span>
                            <span className="max-w-[140px] truncate text-[#141416]">
                              {fav.title}
                            </span>
                          </div>
                        ))}
                        {(!b.favourites || b.favourites.length === 0) &&
                          (b.interested_properties || []).map((ip) => (
                            <span
                              key={ip.id}
                              className="inline-block rounded-lg border border-[#E8DFD1] bg-[#FAF8F5] px-2.5 py-1 text-[11px] mr-1.5"
                            >
                              {ip.property_code} — {ip.title}
                            </span>
                          ))}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className="inline-block rounded-full bg-[#0D0D0F] px-3 py-1 text-[11px] font-semibold text-[#E2CB98]">
                        {b.lead_status}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-[11px]">
                      <p className="font-semibold text-[#141416]">
                        Follow-up: {formatShortDate(b.follow_up_date)}
                      </p>
                      <p className="mt-0.5 text-[#665F56]">
                        Added: {formatShortDate(b.created_at)}
                      </p>
                    </td>
                    <td className="max-w-xs px-4 py-4 text-[11px] text-[#665F56]">
                      <p className="line-clamp-3">{b.broker_notes || "—"}</p>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        {b.consent_given && b.mobile && (
                          <a
                            href={buildWhatsAppUrl(
                              b.mobile,
                              `Hello ${b.name || ""}, reaching out from Royal Tech Properties Pvt. Ltd. regarding your shortlisted properties.`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-[#25D366] px-2.5 py-1.5 text-[11px] font-semibold text-[#0D0D0F] hover:brightness-105"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            WhatsApp
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => openBuyerModal(b)}
                          className="cursor-pointer rounded-lg border border-[#DFD5C5] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#141416] hover:border-[#C5A059]"
                        >
                          Manage Lead
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(b)}
                          aria-label={`Delete buyer ${b.name || b.id}`}
                          className="cursor-pointer rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manage Buyer Lead Modal */}
      {selectedBuyer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0D0F]/70 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#DFD5C5] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#141416]">
                  {selectedBuyer.name}
                </h2>
                <p className="text-xs text-[#665F56]">
                  {selectedBuyer.consent_given && selectedBuyer.mobile
                    ? `${selectedBuyer.mobile} • ${selectedBuyer.email || "No email"}`
                    : "Anonymous Session (No personal contact details shared)"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBuyer(null)}
                className="rounded-lg p-1.5 text-[#665F56] hover:bg-[#F4EFE6]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLead} className="mt-5 space-y-4">
              {errorMsg && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {errorMsg}
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#3D3934]">
                    Lead Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as LeadStatus)}
                    className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3 py-2 text-xs font-semibold outline-none focus:border-[#C5A059]"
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
                    value={editFollowUp}
                    onChange={(e) => setEditFollowUp(e.target.value)}
                    className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3 py-2 text-xs outline-none focus:border-[#C5A059]"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-[#3D3934]">
                  <StickyNote className="h-3.5 w-3.5 text-[#C5A059]" /> Broker Notes
                </label>
                <textarea
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Record negotiation context, visit feedback, or preferences..."
                  className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3 py-2 text-xs outline-none focus:border-[#C5A059]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedBuyer(null)}
                  className="rounded-xl border border-[#DFD5C5] px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="cursor-pointer rounded-xl bg-[#0D0D0F] px-5 py-2 text-xs font-semibold text-[#E2CB98]"
                >
                  {saving ? "Saving..." : "Update CRM Record"}
                </button>
              </div>
            </form>

            {activities.length > 0 && (
              <div className="mt-6 border-t border-[#EBE3D5] pt-4">
                <h3 className="text-xs font-semibold tracking-wider text-[#8A6D34] uppercase">
                  Activity Log
                </h3>
                <div className="mt-3 space-y-2.5">
                  {activities.map((act) => (
                    <div
                      key={act.id}
                      className="rounded-xl border border-[#EBE3D5] bg-[#FAF8F5] p-3 text-xs"
                    >
                      <div className="flex justify-between font-semibold">
                        <span>
                          {act.previous_status} → {act.new_status}
                        </span>
                        <span className="font-mono text-[11px] text-[#665F56]">
                          {formatShortDate(act.created_at)}
                        </span>
                      </div>
                      {act.note && (
                        <p className="mt-1 text-[11px] text-[#665F56]">{act.note}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {/* Delete Buyer Confirmation */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0D0F]/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-[#DFD5C5] bg-white p-6 shadow-2xl">
            <h3 className="font-serif text-2xl font-semibold text-[#141416]">
              Remove Buyer Profile?
            </h3>
            <p className="mt-2 text-sm text-[#665F56]">
              Remove <strong className="text-[#141416]">{deleteTarget.name}</strong> and
              their shortlist records from the CRM?
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-[#DFD5C5] px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteBuyer}
                className="cursor-pointer rounded-xl bg-red-600 px-5 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                Confirm Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
