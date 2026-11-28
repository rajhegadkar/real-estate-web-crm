"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  ImagePlus,
  Plus,
  Sparkles,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import {
  AVAILABILITY_STATUSES,
  CONSTRUCTION_STATUSES,
  LISTING_TYPES,
  PROPERTY_CATEGORIES,
  type FloorPlanRoom,
  type Property,
  type PropertyLandmark,
} from "@/types/database";
import { formatINR } from "@/lib/utils";

const COMMON_AMENITIES = [
  "Private Elevator Lobby",
  "Infinity Edge Pool",
  "Concierge & Valet",
  "24/7 Biometric Security",
  "EV Fast Charging",
  "Landscaped Terrace",
  "Clubhouse & Spa",
  "100% Power Backup",
  "Miele Designer Kitchen",
  "Vastu Compliant",
  "LEED Platinum Certified",
  "Home Theatre Lounge",
];

interface FormImageItem {
  url: string;
  caption: string;
  is_primary: boolean;
}

export function PropertyForm({
  mode,
  initialProperty,
}: {
  mode: "create" | "edit";
  initialProperty?: Property;
}) {
  const router = useRouter();

  const [title, setTitle] = useState(initialProperty?.title || "");
  const [propertyCode, setPropertyCode] = useState(initialProperty?.property_code || "");
  const [category, setCategory] = useState(
    initialProperty?.category || PROPERTY_CATEGORIES[0]
  );
  const [listingType, setListingType] = useState(
    initialProperty?.listing_type || LISTING_TYPES[0]
  );
  const [price, setPrice] = useState(
    initialProperty?.price ? String(initialProperty.price) : ""
  );
  const [priceDisplay, setPriceDisplay] = useState(
    initialProperty?.price_display || ""
  );
  const [city, setCity] = useState(initialProperty?.city || "");
  const [location, setLocation] = useState(initialProperty?.location || "");
  const [address, setAddress] = useState(initialProperty?.address || "");
  const [bhk, setBhk] = useState(
    initialProperty?.bhk !== null && initialProperty?.bhk !== undefined
      ? String(initialProperty.bhk)
      : ""
  );
  const [bhkLabel, setBhkLabel] = useState(initialProperty?.bhk_label || "");
  const [carpetArea, setCarpetArea] = useState(
    initialProperty?.carpet_area ? String(initialProperty.carpet_area) : ""
  );
  const [builtupArea, setBuiltupArea] = useState(
    initialProperty?.builtup_area ? String(initialProperty.builtup_area) : ""
  );
  const [floorInfo, setFloorInfo] = useState(initialProperty?.floor_info || "");
  const [facing, setFacing] = useState(initialProperty?.facing || "");
  const [parking, setParking] = useState(initialProperty?.parking || "");
  const [constructionStatus, setConstructionStatus] = useState(
    initialProperty?.construction_status || CONSTRUCTION_STATUSES[0]
  );
  const [availabilityStatus, setAvailabilityStatus] = useState(
    initialProperty?.availability_status || AVAILABILITY_STATUSES[0]
  );
  const [description, setDescription] = useState(initialProperty?.description || "");
  const [amenities, setAmenities] = useState<string[]>(initialProperty?.amenities || []);
  const [customAmenity, setCustomAmenity] = useState("");
  const [landmarks, setLandmarks] = useState<PropertyLandmark[]>(
    initialProperty?.landmarks || [
      { name: "", category: "Transit", distance: "" },
    ]
  );
  const [floorPlanUrl, setFloorPlanUrl] = useState(
    initialProperty?.floor_plan_url || ""
  );
  const [floorPlanDetails, setFloorPlanDetails] = useState<FloorPlanRoom[]>(
    initialProperty?.floor_plan_details || []
  );
  const [isFeatured, setIsFeatured] = useState(
    Boolean(initialProperty?.is_featured)
  );
  const [isPublished, setIsPublished] = useState(
    initialProperty ? Boolean(initialProperty.is_published) : true
  );
  const [images, setImages] = useState<FormImageItem[]>(
    initialProperty?.images?.map((i) => ({
      url: i.image_url,
      caption: i.caption || "",
      is_primary: i.is_primary,
    })) || []
  );

  const [newImageUrl, setNewImageUrl] = useState("");
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadingFloorPlan, setUploadingFloorPlan] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingImages(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("folder", "properties");
      Array.from(files).forEach((f) => fd.append("files", f));
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Image upload failed.");
        return;
      }
      const added: FormImageItem[] = (data.files || []).map(
        (f: { url: string; name: string }, idx: number) => ({
          url: f.url,
          caption: f.name.replace(/\.[^.]+$/, ""),
          is_primary: images.length === 0 && idx === 0,
        })
      );
      setImages((prev) => [...prev, ...added]);
    } catch {
      setError("Failed to upload image files.");
    } finally {
      setUploadingImages(false);
      e.target.value = "";
    }
  };

  const handleUploadFloorPlan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFloorPlan(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("folder", "floorplans");
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Floor plan upload failed.");
        return;
      }
      if (data.url) setFloorPlanUrl(data.url);
    } finally {
      setUploadingFloorPlan(false);
      e.target.value = "";
    }
  };

  const addImageByUrl = () => {
    if (!newImageUrl.trim()) return;
    setImages((prev) => [
      ...prev,
      {
        url: newImageUrl.trim(),
        caption: title || "Property view",
        is_primary: prev.length === 0,
      },
    ]);
    setNewImageUrl("");
  };

  const toggleAmenity = (item: string) => {
    setAmenities((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim() || !city.trim() || !location.trim() || !address.trim()) {
      setError("Please fill Title, City, Neighborhood Location, and Address.");
      return;
    }
    if (!price || Number(price) <= 0) {
      setError("Please provide a valid numeric price.");
      return;
    }
    if (!carpetArea || !builtupArea) {
      setError("Carpet area and built-up area are required.");
      return;
    }

    setSaving(true);
    try {
      const cleanLandmarks = landmarks.filter((l) => l.name.trim() && l.distance.trim());
      const cleanFloorRooms = floorPlanDetails.filter(
        (r) => r.room.trim() && r.dimensions.trim()
      );
      const payload = {
        property_code: propertyCode.trim() || undefined,
        title: title.trim(),
        category,
        listing_type: listingType,
        price: Number(price),
        price_display:
          priceDisplay.trim() || formatINR(Number(price), listingType),
        city: city.trim(),
        location: location.trim(),
        address: address.trim(),
        bhk: bhk ? Number(bhk) : null,
        bhk_label: bhkLabel.trim() || (bhk ? `${bhk} BHK` : category),
        carpet_area: Number(carpetArea),
        builtup_area: Number(builtupArea),
        floor_info: floorInfo.trim() || null,
        facing: facing.trim() || null,
        parking: parking.trim() || null,
        construction_status: constructionStatus,
        availability_status: availabilityStatus,
        description: description.trim(),
        amenities,
        landmarks: cleanLandmarks,
        floor_plan_url: floorPlanUrl.trim() || null,
        floor_plan_details: cleanFloorRooms,
        is_featured: isFeatured,
        is_published: isPublished,
        images,
      };

      const url =
        mode === "create"
          ? "/api/properties"
          : `/api/properties/${initialProperty!.id}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save property.");
        return;
      }

      router.push("/admin/properties");
      router.refresh();
    } catch {
      setError("Network error while saving property.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/properties"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#665F56] hover:text-[#141416]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Properties
          </Link>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-[#141416]">
            {mode === "create" ? "Add New Property Mandate" : `Edit ${initialProperty?.property_code}`}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#DFD5C5] bg-white px-3.5 py-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="h-4 w-4 accent-[#C5A059]"
            />
            <Sparkles className="h-3.5 w-3.5 text-[#C5A059]" />
            Featured
          </label>
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#DFD5C5] bg-white px-3.5 py-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="h-4 w-4 accent-emerald-700"
            />
            Published Live
          </label>
          <button
            type="submit"
            disabled={saving}
            className="cursor-pointer rounded-xl bg-[#0D0D0F] px-6 py-2.5 text-xs font-semibold text-[#E2CB98] transition hover:bg-[#232327] disabled:opacity-60"
          >
            {saving
              ? "Saving..."
              : mode === "create"
              ? "Create Property"
              : "Save Changes"}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3.5 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Core Information */}
      <section className="rounded-3xl border border-[#E8DFD1] bg-white p-6 shadow-xs">
        <h2 className="font-serif text-xl font-semibold text-[#141416]">
          Core Property Details
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-[#3D3934]">
              Property Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Theia Horizon 3 BHK Corner Sky Residence"
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#C5A059] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#3D3934]">
              Property ID (Optional auto-gen)
            </label>
            <input
              type="text"
              value={propertyCode}
              onChange={(e) => setPropertyCode(e.target.value)}
              placeholder="e.g. RTP-116"
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2.5 font-mono text-sm outline-none focus:border-[#C5A059] focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#3D3934]">
              Category *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as typeof category)}
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#C5A059]"
            >
              {PROPERTY_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#3D3934]">
              Listing Type *
            </label>
            <select
              value={listingType}
              onChange={(e) => setListingType(e.target.value as typeof listingType)}
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#C5A059]"
            >
              {LISTING_TYPES.map((lt) => (
                <option key={lt} value={lt}>
                  {lt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#3D3934]">
              Numeric Price (INR) *
            </label>
            <input
              type="number"
              required
              value={price}
              onChange={(e) => {
                setPrice(e.target.value);
                if (e.target.value) {
                  setPriceDisplay(formatINR(Number(e.target.value), listingType));
                }
              }}
              placeholder="e.g. 11800000"
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#C5A059] focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#3D3934]">
              Formatted Price Label
            </label>
            <input
              type="text"
              value={priceDisplay}
              onChange={(e) => setPriceDisplay(e.target.value)}
              placeholder="e.g. ₹1.18 Cr or ₹34,000/mo"
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#C5A059] focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#3D3934]">
              City *
            </label>
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Pune"
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#C5A059] focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#3D3934]">
              Neighborhood / Location *
            </label>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Kate Wasti Rd, Punawale, Pune"
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#C5A059] focus:bg-white"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className="mb-1 block text-xs font-semibold text-[#3D3934]">
              Complete Street Address *
            </label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Full building, road, pin code..."
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#C5A059] focus:bg-white"
            />
          </div>
        </div>
      </section>

      {/* Dimensions & Availability */}
      <section className="rounded-3xl border border-[#E8DFD1] bg-white p-6 shadow-xs">
        <h2 className="font-serif text-xl font-semibold text-[#141416]">
          Configuration, Area & Status
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#3D3934]">
              BHK Number (Optional for Commercial)
            </label>
            <input
              type="number"
              value={bhk}
              onChange={(e) => setBhk(e.target.value)}
              placeholder="e.g. 4"
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#C5A059]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#3D3934]">
              Configuration Label
            </label>
            <input
              type="text"
              value={bhkLabel}
              onChange={(e) => setBhkLabel(e.target.value)}
              placeholder="e.g. 4 BHK Sky Residence"
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#C5A059]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#3D3934]">
              Carpet Area (sq.ft.) *
            </label>
            <input
              type="number"
              required
              value={carpetArea}
              onChange={(e) => setCarpetArea(e.target.value)}
              placeholder="3420"
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#C5A059]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#3D3934]">
              Built-up Area (sq.ft.) *
            </label>
            <input
              type="number"
              required
              value={builtupArea}
              onChange={(e) => setBuiltupArea(e.target.value)}
              placeholder="4280"
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#C5A059]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#3D3934]">
              Floor Info
            </label>
            <input
              type="text"
              value={floorInfo}
              onChange={(e) => setFloorInfo(e.target.value)}
              placeholder="e.g. 34th of 52 Floors"
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#C5A059]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#3D3934]">
              Facing / Aspect
            </label>
            <input
              type="text"
              value={facing}
              onChange={(e) => setFacing(e.target.value)}
              placeholder="e.g. West Sea Facing"
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#C5A059]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#3D3934]">
              Parking Bays
            </label>
            <input
              type="text"
              value={parking}
              onChange={(e) => setParking(e.target.value)}
              placeholder="e.g. 3 Covered EV Bays"
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#C5A059]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#3D3934]">
              Construction Status
            </label>
            <select
              value={constructionStatus}
              onChange={(e) =>
                setConstructionStatus(e.target.value as typeof constructionStatus)
              }
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#C5A059]"
            >
              {CONSTRUCTION_STATUSES.map((cs) => (
                <option key={cs} value={cs}>
                  {cs}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#3D3934]">
              Availability Status
            </label>
            <select
              value={availabilityStatus}
              onChange={(e) =>
                setAvailabilityStatus(e.target.value as typeof availabilityStatus)
              }
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#C5A059]"
            >
              {AVAILABILITY_STATUSES.map((av) => (
                <option key={av} value={av}>
                  {av}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4">
          <label className="mb-1 block text-xs font-semibold text-[#3D3934]">
            Architectural Description *
          </label>
          <textarea
            rows={4}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe architectural pedigree, materials, views, and neighborhood exclusivity..."
            className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-4 py-3 text-sm outline-none focus:border-[#C5A059] focus:bg-white"
          />
        </div>
      </section>

      {/* Multi-Image Upload & Gallery */}
      <section className="rounded-3xl border border-[#E8DFD1] bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#141416]">
              Property Gallery Photographs
            </h2>
            <p className="text-xs text-[#665F56]">
              Upload multiple high-resolution images or add image URLs. Mark one as
              Primary cover.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#0D0D0F] px-4 py-2.5 text-xs font-semibold text-[#E2CB98] transition hover:bg-[#232327]">
            <Upload className="h-3.5 w-3.5 text-[#C5A059]" />
            {uploadingImages ? "Uploading..." : "Upload Images"}
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={handleUploadFiles}
              className="hidden"
            />
          </label>
        </div>

        <div className="mt-4 flex gap-2">
          <input
            type="text"
            value={newImageUrl}
            onChange={(e) => setNewImageUrl(e.target.value)}
            placeholder="Or paste an image URL (/images/properties/villa-exterior.jpg or https://...)"
            className="flex-1 rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2 text-xs outline-none focus:border-[#C5A059]"
          />
          <button
            type="button"
            onClick={addImageByUrl}
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#DFD5C5] px-4 py-2 text-xs font-semibold hover:border-[#C5A059]"
          >
            <ImagePlus className="h-3.5 w-3.5" /> Add URL
          </button>
        </div>

        {images.length > 0 && (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {images.map((img, idx) => (
              <div
                key={`${img.url}-${idx}`}
                className="overflow-hidden rounded-2xl border border-[#E8DFD1] bg-[#FAF8F5]"
              >
                <div className="relative aspect-[16/10] bg-[#EBE3D5]">
                  <img
                    src={img.url}
                    alt={img.caption || `Photo ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  {img.is_primary && (
                    <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-[#C5A059] px-2.5 py-0.5 text-[10px] font-bold text-[#0D0D0F]">
                      <Star className="h-3 w-3 fill-[#0D0D0F]" /> Primary
                    </span>
                  )}
                </div>
                <div className="space-y-2 p-3">
                  <input
                    type="text"
                    value={img.caption}
                    onChange={(e) =>
                      setImages((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, caption: e.target.value } : item
                        )
                      )
                    }
                    placeholder="Photo caption..."
                    className="w-full rounded-lg border border-[#DFD5C5] bg-white px-2.5 py-1.5 text-xs outline-none"
                  />
                  <div className="flex items-center justify-between text-[11px]">
                    <button
                      type="button"
                      onClick={() =>
                        setImages((prev) =>
                          prev.map((item, i) => ({
                            ...item,
                            is_primary: i === idx,
                          }))
                        )
                      }
                      className="cursor-pointer font-semibold text-[#8A6D34] hover:underline"
                    >
                      {img.is_primary ? "Primary Cover" : "Set as Primary"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setImages((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="inline-flex cursor-pointer items-center gap-1 text-red-600 hover:underline"
                    >
                      <Trash2 className="h-3 w-3" /> Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Amenities & Landmarks & Floor Plan */}
      <section className="rounded-3xl border border-[#E8DFD1] bg-white p-6 shadow-xs">
        <h2 className="font-serif text-xl font-semibold text-[#141416]">
          Amenities, Landmarks & Floor Plan
        </h2>

        {/* Amenities */}
        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold text-[#3D3934]">
            Select Amenities
          </p>
          <div className="flex flex-wrap gap-2">
            {COMMON_AMENITIES.map((am) => {
              const selected = amenities.includes(am);
              return (
                <button
                  key={am}
                  type="button"
                  onClick={() => toggleAmenity(am)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                    selected
                      ? "border-[#0D0D0F] bg-[#0D0D0F] text-[#E2CB98]"
                      : "border-[#DFD5C5] bg-[#FAF8F5] text-[#3D3934] hover:border-[#C5A059]"
                  }`}
                >
                  {selected && <Check className="h-3 w-3 text-[#C5A059]" />}
                  {am}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex gap-2">
            <input
              type="text"
              value={customAmenity}
              onChange={(e) => setCustomAmenity(e.target.value)}
              placeholder="Add custom amenity..."
              className="max-w-xs rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3 py-2 text-xs outline-none"
            />
            <button
              type="button"
              onClick={() => {
                if (customAmenity.trim() && !amenities.includes(customAmenity.trim())) {
                  setAmenities((prev) => [...prev, customAmenity.trim()]);
                  setCustomAmenity("");
                }
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#DFD5C5] px-3 py-2 text-xs font-semibold"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>
        </div>

        {/* Floor Plan */}
        <div className="mt-6 border-t border-[#EBE3D5] pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold text-[#3D3934]">
              Floor Plan Image URL (Optional)
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#8A6D34] hover:underline">
              <Upload className="h-3.5 w-3.5" />
              {uploadingFloorPlan ? "Uploading..." : "Upload Floor Plan"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={handleUploadFloorPlan}
                className="hidden"
              />
            </label>
          </div>
          <input
            type="text"
            value={floorPlanUrl}
            onChange={(e) => setFloorPlanUrl(e.target.value)}
            placeholder="/images/properties/floor-plan.svg"
            className="mt-1.5 w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2 text-xs outline-none"
          />

          <div className="mt-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#3D3934]">
                Floor Plan Room Dimensions
              </span>
              <button
                type="button"
                onClick={() =>
                  setFloorPlanDetails((prev) => [...prev, { room: "", dimensions: "" }])
                }
                className="text-xs font-semibold text-[#8A6D34] hover:underline"
              >
                + Add Room
              </button>
            </div>
            <div className="mt-2 space-y-2">
              {floorPlanDetails.map((rm, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    value={rm.room}
                    onChange={(e) =>
                      setFloorPlanDetails((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, room: e.target.value } : r))
                      )
                    }
                    placeholder="Room name (e.g. Master Suite)"
                    className="flex-1 rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={rm.dimensions}
                    onChange={(e) =>
                      setFloorPlanDetails((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, dimensions: e.target.value } : r
                        )
                      )
                    }
                    placeholder={`e.g. 22'0" x 17'4"`}
                    className="w-44 rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setFloorPlanDetails((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="rounded-xl px-2 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Landmarks */}
        <div className="mt-6 border-t border-[#EBE3D5] pt-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#3D3934]">
              Nearby Landmarks
            </span>
            <button
              type="button"
              onClick={() =>
                setLandmarks((prev) => [
                  ...prev,
                  { name: "", category: "Transit", distance: "" },
                ])
              }
              className="text-xs font-semibold text-[#8A6D34] hover:underline"
            >
              + Add Landmark
            </button>
          </div>
          <div className="mt-2 space-y-2">
            {landmarks.map((lm, idx) => (
              <div key={idx} className="grid gap-2 sm:grid-cols-12">
                <input
                  type="text"
                  value={lm.name}
                  onChange={(e) =>
                    setLandmarks((prev) =>
                      prev.map((l, i) => (i === idx ? { ...l, name: e.target.value } : l))
                    )
                  }
                  placeholder="Landmark name"
                  className="rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3 py-2 text-xs sm:col-span-5"
                />
                <input
                  type="text"
                  value={lm.category}
                  onChange={(e) =>
                    setLandmarks((prev) =>
                      prev.map((l, i) =>
                        i === idx ? { ...l, category: e.target.value } : l
                      )
                    )
                  }
                  placeholder="Category (Airport, School)"
                  className="rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3 py-2 text-xs sm:col-span-4"
                />
                <div className="flex gap-2 sm:col-span-3">
                  <input
                    type="text"
                    value={lm.distance}
                    onChange={(e) =>
                      setLandmarks((prev) =>
                        prev.map((l, i) =>
                          i === idx ? { ...l, distance: e.target.value } : l
                        )
                      )
                    }
                    placeholder="5 mins"
                    className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setLandmarks((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="rounded-xl px-2 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </form>
  );
}
