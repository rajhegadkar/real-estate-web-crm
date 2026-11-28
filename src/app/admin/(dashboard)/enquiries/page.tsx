"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Download,
  MessageCircle,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  ENQUIRY_SOURCES,
  LEAD_STATUSES,
  type Enquiry,
  type LeadStatus,
} from "@/types/database";
import { buildWhatsAppUrl, formatShortDate } from "@/lib/utils";

export default function AdminEnquiriesPage() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const limit = 10;
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [source, setSource] = useState("All");
  const [leadStatus, setLeadStatus] = useState("All");
  const [sortBy, setSortBy] = useState("newest");

  const [editing, setEditing] = useState<Enquiry | null>(null);
  const [editStatus, setEditStatus] = useState<LeadStatus>("New Lead");
  const [editFollowUp, setEditFollowUp] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadEnquiries = useCallback(async () => {
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        sortBy,
      });
      if (search.trim()) qs.set("search", search.trim());
      if (source !== "All") qs.set("source", source);
      if (leadStatus !== "All") qs.set("leadStatus", leadStatus);

      const res = await fetch(`/api/enquiries?${qs.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      setEnquiries(data.items || []);
      setTotal(data.total || 0);
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, source, leadStatus, sortBy]);

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      sortBy,
    });
    if (search.trim()) qs.set("search", search.trim());
    if (source !== "All") qs.set("source", source);
    if (leadStatus !== "All") qs.set("leadStatus", leadStatus);

    fetch(`/api/enquiries?${qs.toString()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setEnquiries(data.items || []);
        setTotal(data.total || 0);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, limit, search, source, leadStatus, sortBy]);

  const exportCsvUrl = () => {
    const qs = new URLSearchParams({ format: "csv", sortBy });
    if (search.trim()) qs.set("search", search.trim());
    if (source !== "All") qs.set("source", source);
    if (leadStatus !== "All") qs.set("leadStatus", leadStatus);
    return `/api/enquiries?${qs.toString()}`;
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setErrorMsg(null);
    const res = await fetch(`/api/enquiries/${editing.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        leadStatus: editStatus,
        followUpDate: editFollowUp || null,
        brokerNotes: editNotes,
      }),
    });
    if (res.ok) {
      setEditing(null);
      loadEnquiries();
    } else {
      const err = await res.json().catch(() => ({}));
      setErrorMsg(err.error || "Unable to update enquiry.");
    }
  };

  const handleDelete = async (id: string) => {
    setErrorMsg(null);
    const res = await fetch(`/api/enquiries/${id}`, { method: "DELETE" });
    if (res.ok) {
      loadEnquiries();
    } else {
      const err = await res.json().catch(() => ({}));
      setErrorMsg(err.error || "Unable to delete enquiry.");
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#141416]">
            Enquiry Management
          </h1>
          <p className="mt-1 text-sm text-[#665F56]">
            Every tracked website form, WhatsApp click-to-chat, and shortlist enquiry
            with CSV export.
          </p>
        </div>

        <a
          href={exportCsvUrl()}
          download
          className="inline-flex items-center gap-2 rounded-xl bg-[#0D0D0F] px-4 py-2.5 text-xs font-semibold text-[#E2CB98] transition hover:bg-[#232327]"
        >
          <Download className="h-4 w-4 text-[#C5A059]" />
          Export to CSV
        </a>
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3 text-xs font-medium text-red-700">
          {errorMsg}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3 rounded-2xl border border-[#E8DFD1] bg-white p-4 shadow-xs">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A6D34]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search Enquiry ID, Buyer Name, Mobile, or Property ID..."
            className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] py-2 pr-4 pl-10 text-xs outline-none focus:border-[#C5A059]"
          />
        </div>
        <select
          value={source}
          onChange={(e) => {
            setSource(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3 py-2 text-xs font-medium outline-none"
        >
          <option value="All">All Sources</option>
          {ENQUIRY_SOURCES.map((src) => (
            <option key={src} value={src}>
              {src}
            </option>
          ))}
        </select>
        <select
          value={leadStatus}
          onChange={(e) => {
            setLeadStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3 py-2 text-xs font-medium outline-none"
        >
          <option value="All">All Lead Statuses</option>
          {LEAD_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3 py-2 text-xs font-medium outline-none"
        >
          <option value="newest">Sort: Newest First</option>
          <option value="oldest">Sort: Oldest First</option>
          <option value="status">Sort: Lead Status</option>
        </select>
      </div>

      {/* Table with Exact Required Columns */}
      <div className="overflow-hidden rounded-3xl border border-[#E8DFD1] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#EBE3D5] bg-[#FAF8F5] text-[11px] font-semibold tracking-wider text-[#665F56] uppercase">
              <tr>
                <th className="px-4 py-3.5">Enquiry ID</th>
                <th className="px-4 py-3.5">Buyer Name</th>
                <th className="px-4 py-3.5">Mobile Number</th>
                <th className="px-4 py-3.5">Property Name</th>
                <th className="px-4 py-3.5">Property ID</th>
                <th className="px-4 py-3.5">Enquiry Source</th>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5">Lead Status</th>
                <th className="px-4 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EBE3D5]">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center text-[#665F56]">
                    Loading enquiries...
                  </td>
                </tr>
              ) : enquiries.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center text-[#665F56]">
                    No enquiries matched your filters.
                  </td>
                </tr>
              ) : (
                enquiries.map((e) => (
                  <tr key={e.id} className="transition hover:bg-[#FAF8F5]/70">
                    <td className="px-4 py-3.5 font-mono font-semibold text-[#8A6D34]">
                      {e.enquiry_code}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-[#141416]">
                      {e.buyer_name || "Anonymous"}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[#3D3934]">
                      {e.buyer_mobile || "Not Shared"}
                    </td>
                    <td className="max-w-[200px] truncate px-4 py-3.5 font-medium text-[#141416]">
                      {e.property_title || "General Advisory"}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[#665F56]">
                      {e.property_code || "GENERAL"}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          e.enquiry_source === "WhatsApp"
                            ? "bg-[#25D366]/15 text-[#126B34]"
                            : "bg-[#F4EFE6] text-[#8A6D34]"
                        }`}
                      >
                        {e.enquiry_source}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-[#665F56]">
                      {formatShortDate(e.created_at)}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-block rounded-full bg-[#0D0D0F] px-2.5 py-0.5 text-[11px] font-semibold text-[#E2CB98]">
                        {e.lead_status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {e.consent_given && e.buyer_mobile && (
                          <a
                            href={buildWhatsAppUrl(
                              e.buyer_mobile,
                              `Hello ${e.buyer_name || ""}, following up on enquiry ${e.enquiry_code}${e.property_title ? ` for ${e.property_title}` : ""}.`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Message buyer on WhatsApp"
                            className="rounded-lg bg-[#25D366] p-1.5 text-[#0D0D0F] hover:brightness-105"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(e);
                            setEditStatus(e.lead_status);
                            setEditFollowUp(e.follow_up_date || "");
                            setEditNotes(e.broker_notes || "");
                          }}
                          className="cursor-pointer rounded-lg border border-[#DFD5C5] px-2.5 py-1 text-[11px] font-semibold hover:border-[#C5A059]"
                        >
                          Update
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(e.id)}
                          aria-label={`Delete enquiry ${e.enquiry_code}`}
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

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-[#EBE3D5] px-5 py-3 text-xs text-[#665F56]">
          <span>
            Showing {enquiries.length} of {total} enquiries
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-[#DFD5C5] px-3 py-1 font-semibold disabled:opacity-40"
            >
              Prev
            </button>
            <span className="font-mono">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-[#DFD5C5] px-3 py-1 font-semibold disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Edit Enquiry Status Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0D0F]/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-[#DFD5C5] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-mono text-xs font-semibold text-[#8A6D34]">
                  {editing.enquiry_code}
                </span>
                <h3 className="font-serif text-2xl font-semibold text-[#141416]">
                  {editing.buyer_name || "Anonymous Enquiry"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg p-1 hover:bg-[#F4EFE6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {editing.message && (
              <p className="mt-3 rounded-xl bg-[#FAF8F5] p-3 text-xs text-[#3D3934]">
                {editing.message}
              </p>
            )}
            <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold">Lead Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as LeadStatus)}
                  className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3 py-2 text-xs font-semibold"
                >
                  {LEAD_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Follow-up Date
                </label>
                <input
                  type="date"
                  value={editFollowUp}
                  onChange={(e) => setEditFollowUp(e.target.value)}
                  className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Broker Notes
                </label>
                <textarea
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3 py-2 text-xs"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-xl border border-[#DFD5C5] px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="cursor-pointer rounded-xl bg-[#0D0D0F] px-5 py-2 text-xs font-semibold text-[#E2CB98]"
                >
                  Save Status
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
