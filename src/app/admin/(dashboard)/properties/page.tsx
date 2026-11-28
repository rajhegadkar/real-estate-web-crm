"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  AVAILABILITY_STATUSES,
  PROPERTY_CATEGORIES,
  type AvailabilityStatus,
  type Property,
} from "@/types/database";

export default function AdminPropertiesPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [availability, setAvailability] = useState("All");
  const [deleteTarget, setDeleteTarget] = useState<Property | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadProperties = useCallback(async () => {
    try {
      const qs = new URLSearchParams({ includeUnpublished: "1", limit: "100" });
      if (search.trim()) qs.set("search", search.trim());
      if (category !== "All") qs.set("category", category);
      if (availability !== "All") qs.set("availabilityStatus", availability);
      const res = await fetch(`/api/properties?${qs.toString()}`, { cache: "no-store" });
      const data = await res.json();
      setProperties(data.items || []);
    } finally {
      setLoading(false);
    }
  }, [search, category, availability]);

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams({ includeUnpublished: "1", limit: "100" });
    if (search.trim()) qs.set("search", search.trim());
    if (category !== "All") qs.set("category", category);
    if (availability !== "All") qs.set("availabilityStatus", availability);
    fetch(`/api/properties?${qs.toString()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setProperties(data.items || []);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, category, availability]);

  const patchProperty = async (id: string, body: Record<string, unknown>) => {
    setActionError(null);
    const res = await fetch(`/api/properties/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      loadProperties();
    } else {
      const err = await res.json().catch(() => ({}));
      setActionError(err.error || "Unable to update property.");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setActionError(null);
    const res = await fetch(`/api/properties/${deleteTarget.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setDeleteTarget(null);
      loadProperties();
    } else {
      const err = await res.json().catch(() => ({}));
      setDeleteTarget(null);
      setActionError(err.error || "Unable to delete property.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#141416]">
            Property Inventory Management
          </h1>
          <p className="mt-1 text-sm text-[#665F56]">
            Add listings, upload photography, update availability (Sold / Rented), and
            curate featured mandates.
          </p>
        </div>
        <Link
          href="/admin/properties/new"
          className="inline-flex items-center gap-2 rounded-xl bg-[#0D0D0F] px-5 py-2.5 text-xs font-semibold text-[#E2CB98] transition hover:bg-[#232327]"
        >
          <Plus className="h-4 w-4 text-[#C5A059]" />
          Add New Property
        </Link>
      </div>

      {actionError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3 text-xs font-medium text-red-700">
          {actionError}
        </div>
      )}

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#E8DFD1] bg-white p-4 shadow-xs">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A6D34]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, area, or ID (RTP-101)..."
            className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] py-2 pr-4 pl-10 text-xs outline-none focus:border-[#C5A059]"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3 py-2 text-xs font-medium outline-none"
        >
          <option value="All">All Categories</option>
          {PROPERTY_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={availability}
          onChange={(e) => setAvailability(e.target.value)}
          className="rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3 py-2 text-xs font-medium outline-none"
        >
          <option value="All">All Statuses</option>
          {AVAILABILITY_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {/* Properties Table */}
      <div className="overflow-hidden rounded-3xl border border-[#E8DFD1] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#EBE3D5] bg-[#FAF8F5] text-[11px] font-semibold tracking-wider text-[#665F56] uppercase">
              <tr>
                <th className="px-5 py-3.5">Property</th>
                <th className="px-4 py-3.5">Category & Config</th>
                <th className="px-4 py-3.5">Price & Area</th>
                <th className="px-4 py-3.5">Availability</th>
                <th className="px-4 py-3.5">Visibility</th>
                <th className="px-4 py-3.5">Metrics</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EBE3D5]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-[#665F56]">
                    Loading property inventory...
                  </td>
                </tr>
              ) : properties.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-[#665F56]">
                    No properties matched your search.
                  </td>
                </tr>
              ) : (
                properties.map((p) => {
                  const thumb =
                    p.images?.find((i) => i.is_primary)?.image_url ||
                    p.images?.[0]?.image_url ||
                    "/images/properties/apartment-interior.jpg";
                  return (
                    <tr key={p.id} className="transition hover:bg-[#FAF8F5]/70">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={thumb}
                            alt={p.title}
                            className="h-12 w-16 shrink-0 rounded-xl object-cover"
                          />
                          <div>
                            <span className="font-mono text-[11px] font-semibold text-[#8A6D34]">
                              {p.property_code}
                            </span>
                            <p className="font-semibold text-[#141416]">{p.title}</p>
                            <p className="text-[11px] text-[#665F56]">{p.location}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-[#141416]">{p.category}</p>
                        <p className="text-[11px] text-[#665F56]">
                          {p.bhk_label} • {p.construction_status}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-serif text-base font-bold text-[#141416]">
                          {p.price_display}
                        </p>
                        <p className="text-[11px] text-[#665F56]">
                          {p.carpet_area.toLocaleString("en-IN")} sq.ft.
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          value={p.availability_status}
                          onChange={(e) =>
                            patchProperty(p.id, {
                              availability_status: e.target.value as AvailabilityStatus,
                            })
                          }
                          className="rounded-lg border border-[#DFD5C5] bg-white px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-[#C5A059]"
                        >
                          {AVAILABILITY_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-col gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              patchProperty(p.id, { is_published: !p.is_published })
                            }
                            className={`inline-flex w-fit cursor-pointer items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              p.is_published
                                ? "bg-emerald-50 text-emerald-800"
                                : "bg-stone-100 text-stone-600"
                            }`}
                          >
                            {p.is_published ? (
                              <>
                                <Eye className="h-3 w-3" /> Published
                              </>
                            ) : (
                              <>
                                <EyeOff className="h-3 w-3" /> Draft
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              patchProperty(p.id, { is_featured: !p.is_featured })
                            }
                            className={`inline-flex w-fit cursor-pointer items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              p.is_featured
                                ? "bg-[#C5A059]/25 text-[#8A6D34]"
                                : "bg-stone-100 text-stone-500"
                            }`}
                          >
                            <Sparkles className="h-3 w-3" />
                            {p.is_featured ? "Featured" : "Standard"}
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-[11px] text-[#665F56]">
                        <div>♥ {p.likes_count} Likes</div>
                        <div>✉ {p.enquiries_count} Enquiries</div>
                        <div>WA {p.whatsapp_clicks_count} Clicks</div>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/properties/${p.slug}`}
                            target="_blank"
                            className="rounded-lg border border-[#DFD5C5] px-2.5 py-1.5 text-[11px] font-medium hover:border-[#C5A059]"
                          >
                            View
                          </Link>
                          <Link
                            href={`/admin/properties/${p.id}/edit`}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#0D0D0F] px-2.5 py-1.5 text-[11px] font-semibold text-[#E2CB98]"
                          >
                            <Edit3 className="h-3 w-3" /> Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(p)}
                            aria-label={`Delete ${p.title}`}
                            className="cursor-pointer rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0D0F]/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-[#DFD5C5] bg-white p-6 shadow-2xl">
            <h3 className="font-serif text-2xl font-semibold text-[#141416]">
              Delete Property?
            </h3>
            <p className="mt-2 text-sm text-[#665F56]">
              Are you sure you want to permanently remove{" "}
              <strong className="text-[#141416]">{deleteTarget.title}</strong> (
              {deleteTarget.property_code})?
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
                onClick={handleDelete}
                className="cursor-pointer rounded-xl bg-red-600 px-5 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
