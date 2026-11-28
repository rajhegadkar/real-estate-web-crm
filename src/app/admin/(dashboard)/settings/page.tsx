"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, MessageCircle, Save, Upload } from "lucide-react";
import type { SiteSettings } from "@/types/database";
import { useStore } from "@/components/providers/StoreProvider";
import { normalizeWhatsAppDigits } from "@/lib/utils";

export default function AdminSettingsPage() {
  const { refreshSettings } = useStore();
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setSettings(d.settings))
      .finally(() => setLoading(false));
  }, []);

  const handleUploadImage = async (
    file: File,
    field: "logo_url" | "hero_image_url" | "broker_image_url"
  ) => {
    setError(null);
    const fd = new FormData();
    fd.append("folder", "branding");
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Image upload failed.");
      return;
    }
    if (data.url && settings) {
      setSettings({ ...settings, [field]: data.url });
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setError(null);
    setSavedBanner(false);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to save settings.");
        return;
      }
      setSettings(data.settings);
      await refreshSettings();
      setSavedBanner(true);
    } finally {
      setSaving(false);
    }
  };

  if (loading || !settings) {
    return (
      <div className="rounded-3xl border border-[#E8DFD1] bg-white p-12 text-center text-sm text-[#665F56]">
        Loading website configuration...
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#141416]">
            Website & WhatsApp Settings
          </h1>
          <p className="mt-1 text-sm text-[#665F56]">
            Update brokerage identity, WhatsApp Business routing number, homepage hero
            banner, categories, and SEO metadata.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#0D0D0F] px-6 py-2.5 text-xs font-semibold text-[#E2CB98] transition hover:bg-[#232327] disabled:opacity-60"
        >
          <Save className="h-4 w-4 text-[#C5A059]" />
          {saving ? "Saving..." : "Save Website Settings"}
        </button>
      </div>

      {savedBanner && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          Website settings saved and synced live across all public pages and WhatsApp links.
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3.5 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Company & WhatsApp Business */}
      <section className="rounded-3xl border border-[#E8DFD1] bg-white p-6 shadow-xs">
        <h2 className="font-serif text-xl font-semibold text-[#141416]">
          Brokerage Identity & WhatsApp Integration
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Broker / Company Name
            </label>
            <input
              type="text"
              value={settings.company_name}
              onChange={(e) =>
                setSettings({ ...settings, company_name: e.target.value })
              }
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2 text-sm outline-none focus:border-[#C5A059]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Tagline</label>
            <input
              type="text"
              value={settings.tagline}
              onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2 text-sm outline-none focus:border-[#C5A059]"
            />
          </div>
          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[#126B34]">
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp Business Number (with country code)
            </label>
            <input
              type="text"
              value={settings.whatsapp_number}
              onChange={(e) =>
                setSettings({ ...settings, whatsapp_number: e.target.value })
              }
              placeholder="919820012345"
              className="w-full rounded-xl border border-[#25D366]/50 bg-[#25D366]/5 px-3.5 py-2 font-mono text-sm outline-none focus:border-[#25D366]"
            />
            <p className="mt-1 text-[11px] text-[#665F56]">
              Live target: https://wa.me/{normalizeWhatsAppDigits(settings.whatsapp_number)}
            </p>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Phone Number</label>
            <input
              type="text"
              value={settings.phone_number}
              onChange={(e) =>
                setSettings({ ...settings, phone_number: e.target.value })
              }
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2 text-sm outline-none focus:border-[#C5A059]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Contact Email</label>
            <input
              type="email"
              value={settings.email}
              onChange={(e) => setSettings({ ...settings, email: e.target.value })}
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2 text-sm outline-none focus:border-[#C5A059]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Logo Image URL</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={settings.logo_url || ""}
                onChange={(e) =>
                  setSettings({ ...settings, logo_url: e.target.value || null })
                }
                placeholder="/uploads/branding/logo.png (optional)"
                className="flex-1 rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2 text-xs outline-none"
              />
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#DFD5C5] px-3 py-2 text-xs font-semibold">
                <Upload className="h-3.5 w-3.5" /> Upload
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadImage(f, "logo_url");
                  }}
                />
              </label>
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold">Business Address</label>
            <input
              type="text"
              value={settings.business_address}
              onChange={(e) =>
                setSettings({ ...settings, business_address: e.target.value })
              }
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2 text-sm outline-none focus:border-[#C5A059]"
            />
          </div>
        </div>
      </section>

      {/* Homepage Banner & Broker Details */}
      <section className="rounded-3xl border border-[#E8DFD1] bg-white p-6 shadow-xs">
        <h2 className="font-serif text-xl font-semibold text-[#141416]">
          Homepage Hero & Principal Broker Content
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold">Hero Headline</label>
            <input
              type="text"
              value={settings.hero_title}
              onChange={(e) =>
                setSettings({ ...settings, hero_title: e.target.value })
              }
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2 text-sm outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Hero Banner Image</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={settings.hero_image_url || ""}
                onChange={(e) =>
                  setSettings({ ...settings, hero_image_url: e.target.value })
                }
                className="flex-1 rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2 text-xs outline-none"
              />
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#DFD5C5] px-3 py-2 text-xs font-semibold">
                <Upload className="h-3.5 w-3.5" /> Upload
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadImage(f, "hero_image_url");
                  }}
                />
              </label>
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold">Hero Subtitle</label>
            <textarea
              rows={2}
              value={settings.hero_subtitle}
              onChange={(e) =>
                setSettings({ ...settings, hero_subtitle: e.target.value })
              }
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2 text-sm outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Broker Name</label>
            <input
              type="text"
              value={settings.broker_name}
              onChange={(e) =>
                setSettings({ ...settings, broker_name: e.target.value })
              }
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2 text-sm outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Broker Title / Role</label>
            <input
              type="text"
              value={settings.broker_title}
              onChange={(e) =>
                setSettings({ ...settings, broker_title: e.target.value })
              }
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2 text-sm outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Broker RERA / CIN ID</label>
            <input
              type="text"
              value={settings.broker_rera_id}
              onChange={(e) =>
                setSettings({ ...settings, broker_rera_id: e.target.value })
              }
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2 font-mono text-sm outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Broker / Office Photo</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={settings.broker_image_url || ""}
                onChange={(e) =>
                  setSettings({ ...settings, broker_image_url: e.target.value || null })
                }
                className="flex-1 rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2 text-xs outline-none"
              />
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#DFD5C5] px-3 py-2 text-xs font-semibold">
                <Upload className="h-3.5 w-3.5" /> Upload
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadImage(f, "broker_image_url");
                  }}
                />
              </label>
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold">Broker Biography</label>
            <textarea
              rows={3}
              value={settings.broker_bio}
              onChange={(e) =>
                setSettings({ ...settings, broker_bio: e.target.value })
              }
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2 text-sm outline-none"
            />
          </div>
        </div>
      </section>

      {/* Social Links & SEO & Categories */}
      <section className="rounded-3xl border border-[#E8DFD1] bg-white p-6 shadow-xs">
        <h2 className="font-serif text-xl font-semibold text-[#141416]">
          Social Media, Categories & SEO
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold">Instagram URL</label>
            <input
              type="text"
              value={settings.social_links.instagram || ""}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  social_links: { ...settings.social_links, instagram: e.target.value },
                })
              }
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Website / LinkedIn URL</label>
            <input
              type="text"
              value={settings.social_links.linkedin || ""}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  social_links: { ...settings.social_links, linkedin: e.target.value },
                })
              }
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Facebook URL</label>
            <input
              type="text"
              value={settings.social_links.facebook || ""}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  social_links: { ...settings.social_links, facebook: e.target.value },
                })
              }
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">YouTube / Google Maps URL</label>
            <input
              type="text"
              value={settings.social_links.youtube || ""}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  social_links: { ...settings.social_links, youtube: e.target.value },
                })
              }
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">SEO Page Title</label>
            <input
              type="text"
              value={settings.seo_title}
              onChange={(e) =>
                setSettings({ ...settings, seo_title: e.target.value })
              }
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              SEO Meta Description
            </label>
            <input
              type="text"
              value={settings.seo_description}
              onChange={(e) =>
                setSettings({ ...settings, seo_description: e.target.value })
              }
              className="w-full rounded-xl border border-[#DFD5C5] bg-[#FAF8F5] px-3.5 py-2 text-xs"
            />
          </div>
        </div>

        <div className="mt-6 border-t border-[#EBE3D5] pt-5">
          <h3 className="text-xs font-semibold tracking-wider text-[#8A6D34] uppercase">
            Homepage Property Categories
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {settings.categories_config.map((cat, idx) => (
              <div
                key={cat.name}
                className="rounded-2xl border border-[#EBE3D5] bg-[#FAF8F5] p-3.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#141416]">{cat.name}</span>
                  <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-medium">
                    <input
                      type="checkbox"
                      checked={cat.enabled}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          categories_config: settings.categories_config.map((c, i) =>
                            i === idx ? { ...c, enabled: e.target.checked } : c
                          ),
                        })
                      }
                      className="h-3.5 w-3.5 accent-[#0D0D0F]"
                    />
                    Visible
                  </label>
                </div>
                <input
                  type="text"
                  value={cat.description}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      categories_config: settings.categories_config.map((c, i) =>
                        i === idx ? { ...c, description: e.target.value } : c
                      ),
                    })
                  }
                  className="mt-2 w-full rounded-lg border border-[#DFD5C5] bg-white px-2.5 py-1.5 text-[11px] outline-none"
                />
              </div>
            ))}
          </div>
        </div>
        <div className="mt-6 border-t border-[#EBE3D5] pt-5">
          <h3 className="text-xs font-semibold tracking-wider text-[#8A6D34] uppercase">
            Why Choose Us Content Blocks
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {settings.why_choose_us.map((w, idx) => (
              <div
                key={idx}
                className="space-y-2 rounded-2xl border border-[#EBE3D5] bg-[#FAF8F5] p-3.5"
              >
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={w.title}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        why_choose_us: settings.why_choose_us.map((item, i) =>
                          i === idx ? { ...item, title: e.target.value } : item
                        ),
                      })
                    }
                    placeholder="Title"
                    className="flex-1 rounded-lg border border-[#DFD5C5] bg-white px-2.5 py-1.5 text-xs font-semibold outline-none"
                  />
                  <input
                    type="text"
                    value={w.metric}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        why_choose_us: settings.why_choose_us.map((item, i) =>
                          i === idx ? { ...item, metric: e.target.value } : item
                        ),
                      })
                    }
                    placeholder="Badge"
                    className="w-32 rounded-lg border border-[#DFD5C5] bg-white px-2.5 py-1.5 text-[11px] outline-none"
                  />
                </div>
                <textarea
                  rows={2}
                  value={w.description}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      why_choose_us: settings.why_choose_us.map((item, i) =>
                        i === idx ? { ...item, description: e.target.value } : item
                      ),
                    })
                  }
                  className="w-full rounded-lg border border-[#DFD5C5] bg-white px-2.5 py-1.5 text-[11px] outline-none"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 border-t border-[#EBE3D5] pt-5">
          <h3 className="text-xs font-semibold tracking-wider text-[#8A6D34] uppercase">
            Client Testimonials
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {settings.testimonials.map((t, idx) => (
              <div
                key={t.id}
                className="space-y-2 rounded-2xl border border-[#EBE3D5] bg-[#FAF8F5] p-3.5"
              >
                <input
                  type="text"
                  value={t.client_name}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      testimonials: settings.testimonials.map((item, i) =>
                        i === idx ? { ...item, client_name: e.target.value } : item
                      ),
                    })
                  }
                  placeholder="Client name"
                  className="w-full rounded-lg border border-[#DFD5C5] bg-white px-2.5 py-1.5 text-xs font-semibold outline-none"
                />
                <input
                  type="text"
                  value={t.property_bought}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      testimonials: settings.testimonials.map((item, i) =>
                        i === idx ? { ...item, property_bought: e.target.value } : item
                      ),
                    })
                  }
                  placeholder="Service / Property"
                  className="w-full rounded-lg border border-[#DFD5C5] bg-white px-2.5 py-1.5 text-[11px] outline-none"
                />
                <textarea
                  rows={2}
                  value={t.quote}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      testimonials: settings.testimonials.map((item, i) =>
                        i === idx ? { ...item, quote: e.target.value } : item
                      ),
                    })
                  }
                  className="w-full rounded-lg border border-[#DFD5C5] bg-white px-2.5 py-1.5 text-[11px] outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      </section>
    </form>
  );
}
