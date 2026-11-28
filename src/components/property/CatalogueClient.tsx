"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import type { Property } from "@/types/database";
import { CONSTRUCTION_STATUSES, PROPERTY_CATEGORIES } from "@/types/database";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { FloatingWhatsApp } from "@/components/common/FloatingWhatsApp";
import { PropertyCard } from "@/components/property/PropertyCard";
import { PropertyCardSkeleton } from "@/components/property/PropertyCardSkeleton";
import { PageTransition } from "@/components/common/MotionPrimitives";

interface CatalogueClientProps {
  initialItems: Property[];
  initialTotal: number;
  cities: string[];
}

const BUDGET_OPTIONS = [
  { label: "Any Budget", min: "", max: "", listingType: "" },
  { label: "Up to ₹75 L", min: "", max: "7500000", listingType: "Sale" },
  { label: "₹75 L – ₹1.5 Cr", min: "7500000", max: "15000000", listingType: "Sale" },
  { label: "₹1.5 Cr – ₹3 Cr", min: "15000000", max: "30000000", listingType: "Sale" },
  { label: "₹3 Cr+", min: "30000000", max: "", listingType: "Sale" },
  { label: "Under ₹50,000/mo (Rent)", min: "", max: "50000", listingType: "Rent" },
];

export function CatalogueClient({
  initialItems,
  initialTotal,
  cities,
}: CatalogueClientProps) {
  const router = useRouter();
  const sp = useSearchParams();
  const lastQsRef = useRef<string>(sp.toString());

  const [search, setSearch] = useState(sp.get("search") || "");
  const [category, setCategory] = useState(sp.get("category") || "All");
  const [city, setCity] = useState(sp.get("city") || "All");
  const [listingType, setListingType] = useState(sp.get("listingType") || "All");
  const [bhk, setBhk] = useState(sp.get("bhk") || "All");
  const [minPrice, setMinPrice] = useState(sp.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(sp.get("maxPrice") || "");
  const [minArea, setMinArea] = useState(sp.get("minArea") || "");
  const [maxArea, setMaxArea] = useState(sp.get("maxArea") || "");
  const [constructionStatus, setConstructionStatus] = useState(
    sp.get("constructionStatus") || "All"
  );
  const [featuredOnly, setFeaturedOnly] = useState(sp.get("featured") === "1");
  const [newestOnly, setNewestOnly] = useState(sp.get("newest") === "1");
  const [sortBy, setSortBy] = useState<string>(sp.get("sortBy") || "newest");
  const [page, setPage] = useState<number>(Number(sp.get("page") || "1") || 1);

  const [items, setItems] = useState<Property[]>(initialItems);
  const [total, setTotal] = useState(initialTotal);
  const [loading, setLoading] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(true);
  const limit = 24;

  const fetchProperties = useCallback(
    async (overrides?: Record<string, string | number | boolean>) => {
      setLoading(true);
      const state = {
        search,
        category,
        city,
        listingType,
        bhk,
        minPrice,
        maxPrice,
        minArea,
        maxArea,
        constructionStatus,
        featuredOnly,
        newestOnly,
        sortBy,
        page: 1,
        ...overrides,
      };

      const qs = new URLSearchParams();
      if (state.search) qs.set("search", String(state.search));
      if (state.category !== "All") qs.set("category", String(state.category));
      if (state.city !== "All") qs.set("city", String(state.city));
      if (state.listingType !== "All") qs.set("listingType", String(state.listingType));
      if (state.bhk !== "All") qs.set("bhk", String(state.bhk));
      if (state.minPrice) qs.set("minPrice", String(state.minPrice));
      if (state.maxPrice) qs.set("maxPrice", String(state.maxPrice));
      if (state.minArea) qs.set("minArea", String(state.minArea));
      if (state.maxArea) qs.set("maxArea", String(state.maxArea));
      if (state.constructionStatus !== "All")
        qs.set("constructionStatus", String(state.constructionStatus));
      if (state.featuredOnly) qs.set("featured", "1");
      if (state.newestOnly) qs.set("newest", "1");
      if (state.sortBy && state.sortBy !== "newest") qs.set("sortBy", String(state.sortBy));
      if (Number(state.page) > 1) qs.set("page", String(state.page));

      const queryString = qs.toString();
      lastQsRef.current = queryString;
      router.replace(`/properties${queryString ? `?${queryString}` : ""}`, {
        scroll: false,
      });

      try {
        const res = await fetch(`/api/properties?${queryString}`, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          setItems(data.items || []);
          setTotal(data.total || 0);
          setPage(Number(state.page) || 1);
        }
      } finally {
        setLoading(false);
      }
    },
    [
      search,
      category,
      city,
      listingType,
      bhk,
      minPrice,
      maxPrice,
      minArea,
      maxArea,
      constructionStatus,
      featuredOnly,
      newestOnly,
      sortBy,
      router,
    ]
  );

  // Sync automatically if external navigation changes searchParams (e.g., Navbar links)
  useEffect(() => {
    const qs = sp.toString();
    if (qs === lastQsRef.current) return;
    lastQsRef.current = qs;

    const controller = new AbortController();
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) setLoading(true);
        return fetch(`/api/properties?${qs}`, {
          cache: "no-store",
          signal: controller.signal,
        });
      })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        setSearch(sp.get("search") || "");
        setCategory(sp.get("category") || "All");
        setCity(sp.get("city") || "All");
        setListingType(sp.get("listingType") || "All");
        setBhk(sp.get("bhk") || "All");
        setMinPrice(sp.get("minPrice") || "");
        setMaxPrice(sp.get("maxPrice") || "");
        setMinArea(sp.get("minArea") || "");
        setMaxArea(sp.get("maxArea") || "");
        setConstructionStatus(sp.get("constructionStatus") || "All");
        setFeaturedOnly(sp.get("featured") === "1");
        setNewestOnly(sp.get("newest") === "1");
        setSortBy(sp.get("sortBy") || "newest");
        setPage(Number(sp.get("page") || "1") || 1);
        setItems(d.items || []);
        setTotal(d.total || 0);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [sp]);

  const handleReset = () => {
    setSearch("");
    setCategory("All");
    setCity("All");
    setListingType("All");
    setBhk("All");
    setMinPrice("");
    setMaxPrice("");
    setMinArea("");
    setMaxArea("");
    setConstructionStatus("All");
    setFeaturedOnly(false);
    setNewestOnly(false);
    setSortBy("newest");
    setPage(1);
    fetchProperties({
      search: "",
      category: "All",
      city: "All",
      listingType: "All",
      bhk: "All",
      minPrice: "",
      maxPrice: "",
      minArea: "",
      maxArea: "",
      constructionStatus: "All",
      featuredOnly: false,
      newestOnly: false,
      sortBy: "newest",
      page: 1,
    });
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const isRentalsView = listingType === "Rent" || category === "Rental Properties";
  const isFeaturedView = featuredOnly && !isRentalsView;

  const heroEyebrow = isRentalsView
    ? "Managed Leases & Rentals"
    : isFeaturedView
    ? "Featured Signature Mandates"
    : "Curated Portfolio Catalogue";

  const heroTitle = isRentalsView
    ? "Rental Properties & Commercial Leases"
    : isFeaturedView
    ? "Featured Luxury Residences & Mandates"
    : "Properties & Investment Mandates";

  const heroSubtitle = isRentalsView
    ? "Verified furnished flats, diplomatic homes, turnkey IT offices, and retail spaces — backed by online rent agreements and police verification."
    : isFeaturedView
    ? "Hand-selected flagship 2–4 BHK residences, corner row houses, villas, and prime commercial offices across Punawale, Wakad & Pune."
    : "Filter across 1–4 BHK apartments, row houses, private villas, Grade-A office suites, commercial shops, NA plots, and managed rentals.";

  const budgetPresetValue = (() => {
    const matchedIdx = BUDGET_OPTIONS.findIndex(
      (opt, idx) =>
        idx > 0 &&
        opt.min === minPrice &&
        opt.max === maxPrice &&
        (!opt.listingType || opt.listingType === listingType || listingType === "All")
    );
    if (matchedIdx > 0) return String(matchedIdx);
    if (!minPrice && !maxPrice) return "0";
    return "custom";
  })();

  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <Navbar />

      <PageTransition className="pt-[65px] pb-20">
        {/* Page Header */}
        <section className="border-b border-[#E8DFD1] bg-[#0D0D0F] py-14 text-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <span className="text-xs font-semibold tracking-[0.22em] text-[#C5A059] uppercase">
              {heroEyebrow}
            </span>
            <div className="mt-2 flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <h1 className="font-serif text-3xl font-semibold text-white sm:text-5xl">
                  {heroTitle}
                </h1>
                <p className="mt-2 max-w-2xl text-sm text-white/70">
                  {heroSubtitle}
                </p>
              </div>
              <div className="rounded-xl border border-[#C5A059]/30 bg-white/5 px-4 py-2.5 text-xs">
                Showing{" "}
                <span className="font-mono font-bold text-[#E2CB98]">{total}</span>{" "}
                verified properties
              </div>
            </div>

            {/* Category Quick Pills */}
            <div className="mt-8 flex flex-wrap gap-2">
              {["All", ...PROPERTY_CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    const nextListingType =
                      cat === "Rental Properties" && listingType === "Sale"
                        ? "All"
                        : listingType;
                    setCategory(cat);
                    if (nextListingType !== listingType) {
                      setListingType(nextListingType);
                    }
                    fetchProperties({
                      category: cat,
                      listingType: nextListingType,
                      page: 1,
                    });
                  }}
                  className={`cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold transition ${
                    category === cat
                      ? "border-[#C5A059] bg-[#C5A059] text-[#0D0D0F]"
                      : "border-white/15 bg-white/5 text-white/80 hover:border-[#C5A059]/50 hover:text-white"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Controls & Filters */}
        <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E8DFD1] bg-white p-4 shadow-sm">
            <div className="flex flex-1 items-center gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A6D34]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") fetchProperties({ page: 1 });
                  }}
                  placeholder="Search by title, area (Punawale, Wakad), or ID (RTP-101)..."
                  className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] py-2.5 pr-4 pl-10 text-sm outline-none focus:border-[#C5A059] focus:bg-white"
                />
              </div>
              <button
                type="button"
                onClick={() => fetchProperties({ page: 1 })}
                className="cursor-pointer rounded-xl bg-[#0D0D0F] px-5 py-2.5 text-xs font-semibold text-[#E2CB98] transition hover:bg-[#232327]"
              >
                Search
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setFiltersOpen(!filtersOpen)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-4 py-2.5 text-xs font-semibold text-[#141416] transition hover:border-[#C5A059]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#C5A059]" />
                {filtersOpen ? "Hide Filters" : "Show Filters"}
              </button>

              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  fetchProperties({ sortBy: e.target.value, page: 1 });
                }}
                aria-label="Sort properties"
                className="rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2.5 text-xs font-semibold text-[#141416] outline-none focus:border-[#C5A059]"
              >
                <option value="newest">Sort: Latest Listings</option>
                <option value="popular">Sort: Most Popular</option>
                <option value="price_asc">Sort: Price Low to High</option>
                <option value="price_desc">Sort: Price High to Low</option>
              </select>
            </div>
          </div>

          {/* Expandable Advanced Filter Panel */}
          <AnimatePresence initial={false}>
            {filtersOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.28 }}
                className="overflow-hidden"
              >
                <div className="mt-4 rounded-2xl border border-[#E8DFD1] bg-white p-5 shadow-sm">
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                    {/* Location / City */}
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold tracking-wider text-[#665F56] uppercase">
                        Location / City
                      </label>
                      <select
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3 py-2 text-xs font-medium outline-none focus:border-[#C5A059]"
                      >
                        <option value="All">All Locations</option>
                        {cities.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Listing Type */}
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold tracking-wider text-[#665F56] uppercase">
                        Transaction
                      </label>
                      <select
                        value={listingType}
                        onChange={(e) => setListingType(e.target.value)}
                        className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3 py-2 text-xs font-medium outline-none focus:border-[#C5A059]"
                      >
                        <option value="All">Sale &amp; Rent</option>
                        <option value="Sale">For Sale</option>
                        <option value="Rent">For Rent / Lease</option>
                      </select>
                    </div>

                    {/* BHK */}
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold tracking-wider text-[#665F56] uppercase">
                        BHK Configuration
                      </label>
                      <select
                        value={bhk}
                        onChange={(e) => setBhk(e.target.value)}
                        className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3 py-2 text-xs font-medium outline-none focus:border-[#C5A059]"
                      >
                        <option value="All">All Configurations</option>
                        <option value="1">1 BHK</option>
                        <option value="2">2 BHK</option>
                        <option value="3">3 BHK</option>
                        <option value="4">4 BHK</option>
                        <option value="5+">5+ BHK</option>
                        <option value="Commercial">Commercial / Plots</option>
                      </select>
                    </div>

                    {/* Possession / Construction Status */}
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold tracking-wider text-[#665F56] uppercase">
                        Possession Status
                      </label>
                      <select
                        value={constructionStatus}
                        onChange={(e) => setConstructionStatus(e.target.value)}
                        className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3 py-2 text-xs font-medium outline-none focus:border-[#C5A059]"
                      >
                        <option value="All">All Statuses</option>
                        {CONSTRUCTION_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Budget Preset */}
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold tracking-wider text-[#665F56] uppercase">
                        Budget Preset
                      </label>
                      <select
                        value={budgetPresetValue}
                        onChange={(e) => {
                          const opt = BUDGET_OPTIONS[Number(e.target.value)];
                          if (opt) {
                            setMinPrice(opt.min);
                            setMaxPrice(opt.max);
                            if (opt.listingType) {
                              setListingType(opt.listingType);
                            } else if (e.target.value === "0") {
                              setListingType("All");
                            }
                          }
                        }}
                        className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3 py-2 text-xs font-medium outline-none focus:border-[#C5A059]"
                      >
                        {budgetPresetValue === "custom" && (
                          <option value="custom" disabled>
                            Custom Price Range
                          </option>
                        )}
                        {BUDGET_OPTIONS.map((b, idx) => (
                          <option key={b.label} value={String(idx)}>
                            {b.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Min Price */}
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold tracking-wider text-[#665F56] uppercase">
                        Min Price (₹)
                      </label>
                      <input
                        type="number"
                        value={minPrice}
                        onChange={(e) => setMinPrice(e.target.value)}
                        placeholder="e.g. 4500000"
                        className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3 py-2 text-xs outline-none focus:border-[#C5A059]"
                      />
                    </div>

                    {/* Max Price */}
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold tracking-wider text-[#665F56] uppercase">
                        Max Price (₹)
                      </label>
                      <input
                        type="number"
                        value={maxPrice}
                        onChange={(e) => setMaxPrice(e.target.value)}
                        placeholder="e.g. 25000000"
                        className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3 py-2 text-xs outline-none focus:border-[#C5A059]"
                      />
                    </div>

                    {/* Min Carpet Area */}
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold tracking-wider text-[#665F56] uppercase">
                        Min Carpet Area (sq.ft.)
                      </label>
                      <input
                        type="number"
                        value={minArea}
                        onChange={(e) => setMinArea(e.target.value)}
                        placeholder="e.g. 500"
                        className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3 py-2 text-xs outline-none focus:border-[#C5A059]"
                      />
                    </div>

                    {/* Max Carpet Area */}
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold tracking-wider text-[#665F56] uppercase">
                        Max Carpet Area (sq.ft.)
                      </label>
                      <input
                        type="number"
                        value={maxArea}
                        onChange={(e) => setMaxArea(e.target.value)}
                        placeholder="e.g. 5000"
                        className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3 py-2 text-xs outline-none focus:border-[#C5A059]"
                      />
                    </div>

                    {/* Toggles */}
                    <div className="flex flex-col justify-end gap-2">
                      <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#3D3934]">
                        <input
                          type="checkbox"
                          checked={featuredOnly}
                          onChange={(e) => setFeaturedOnly(e.target.checked)}
                          className="h-4 w-4 accent-[#0D0D0F]"
                        />
                        <Sparkles className="h-3.5 w-3.5 text-[#C5A059]" />
                        Featured Mandates Only
                      </label>
                      <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#3D3934]">
                        <input
                          type="checkbox"
                          checked={newestOnly}
                          onChange={(e) => setNewestOnly(e.target.checked)}
                          className="h-4 w-4 accent-[#0D0D0F]"
                        />
                        Newest Listings (30 Days)
                      </label>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-end gap-3 border-t border-[#EBE3D5] pt-4">
                    <button
                      type="button"
                      onClick={handleReset}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#DFD5C5] px-4 py-2 text-xs font-semibold text-[#665F56] transition hover:text-[#141416]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset Filters
                    </button>
                    <button
                      type="button"
                      onClick={() => fetchProperties({ page: 1 })}
                      className="cursor-pointer rounded-xl bg-[#C5A059] px-6 py-2 text-xs font-semibold text-[#0D0D0F] transition hover:bg-[#D6B87A]"
                    >
                      Apply Filters
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Active Filters Chips */}
          {(category !== "All" ||
            city !== "All" ||
            listingType !== "All" ||
            bhk !== "All" ||
            constructionStatus !== "All" ||
            featuredOnly ||
            newestOnly ||
            minPrice ||
            maxPrice ||
            minArea ||
            maxArea) && (
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-[#665F56]">Active:</span>
              {category !== "All" && (
                <button
                  onClick={() => {
                    setCategory("All");
                    fetchProperties({ category: "All", page: 1 });
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#0D0D0F] px-3 py-1 text-white"
                >
                  {category} <X className="h-3 w-3" />
                </button>
              )}
              {city !== "All" && (
                <button
                  onClick={() => {
                    setCity("All");
                    fetchProperties({ city: "All", page: 1 });
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#0D0D0F] px-3 py-1 text-white"
                >
                  {city} <X className="h-3 w-3" />
                </button>
              )}
              {listingType !== "All" && (
                <button
                  onClick={() => {
                    setListingType("All");
                    fetchProperties({ listingType: "All", page: 1 });
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#0D0D0F] px-3 py-1 text-white"
                >
                  {listingType} <X className="h-3 w-3" />
                </button>
              )}
              {bhk !== "All" && (
                <button
                  onClick={() => {
                    setBhk("All");
                    fetchProperties({ bhk: "All", page: 1 });
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#0D0D0F] px-3 py-1 text-white"
                >
                  {bhk === "Commercial" ? "Commercial/Plot" : `${bhk} BHK`}{" "}
                  <X className="h-3 w-3" />
                </button>
              )}
              {constructionStatus !== "All" && (
                <button
                  onClick={() => {
                    setConstructionStatus("All");
                    fetchProperties({ constructionStatus: "All", page: 1 });
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#0D0D0F] px-3 py-1 text-white"
                >
                  {constructionStatus} <X className="h-3 w-3" />
                </button>
              )}
              {(minPrice || maxPrice) && (
                <button
                  onClick={() => {
                    setMinPrice("");
                    setMaxPrice("");
                    fetchProperties({ minPrice: "", maxPrice: "", page: 1 });
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#0D0D0F] px-3 py-1 text-white"
                >
                  Price Filter <X className="h-3 w-3" />
                </button>
              )}
              {(minArea || maxArea) && (
                <button
                  onClick={() => {
                    setMinArea("");
                    setMaxArea("");
                    fetchProperties({ minArea: "", maxArea: "", page: 1 });
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#0D0D0F] px-3 py-1 text-white"
                >
                  Area Filter <X className="h-3 w-3" />
                </button>
              )}
              {featuredOnly && (
                <button
                  onClick={() => {
                    setFeaturedOnly(false);
                    fetchProperties({ featuredOnly: false, page: 1 });
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#C5A059] px-3 py-1 font-semibold text-[#0D0D0F]"
                >
                  Featured <X className="h-3 w-3" />
                </button>
              )}
              {newestOnly && (
                <button
                  onClick={() => {
                    setNewestOnly(false);
                    fetchProperties({ newestOnly: false, page: 1 });
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#0D0D0F] px-3 py-1 text-white"
                >
                  Newest (30 Days) <X className="h-3 w-3" />
                </button>
              )}
            </div>
          )}

          {/* Results Grid */}
          <div className="mt-8">
            {loading ? (
              <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <PropertyCardSkeleton key={idx} />
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="rounded-3xl border border-[#E8DFD1] bg-white px-6 py-16 text-center">
                <p className="font-serif text-2xl font-semibold text-[#141416]">
                  No properties matched your exact criteria
                </p>
                <p className="mx-auto mt-2 max-w-md text-sm text-[#665F56]">
                  Try broadening your budget or location filter, or contact our private
                  advisory desk for off-market options.
                </p>
                <button
                  type="button"
                  onClick={handleReset}
                  className="mt-6 rounded-xl bg-[#0D0D0F] px-6 py-3 text-xs font-semibold text-[#E2CB98]"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">
                  {items.map((prop) => (
                    <PropertyCard key={prop.id} property={prop} />
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="mt-10 flex items-center justify-center gap-3">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => fetchProperties({ page: page - 1 })}
                      className="rounded-xl border border-[#DFD5C5] bg-white px-4 py-2 text-xs font-semibold disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <span className="font-mono text-xs text-[#665F56]">
                      Page {page} of {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => fetchProperties({ page: page + 1 })}
                      className="rounded-xl border border-[#DFD5C5] bg-white px-4 py-2 text-xs font-semibold disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </PageTransition>

      <Footer />
      <FloatingWhatsApp />
    </div>
  );
}
