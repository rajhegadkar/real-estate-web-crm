"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, ExternalLink, MessageCircle, X, AlertCircle } from "lucide-react";
import type { Property, SiteSettings } from "@/types/database";

interface BuyerProfile {
  name: string | null;
  mobile: string | null;
  email: string | null;
  consentGiven: boolean;
}

interface ToastItem {
  id: string;
  type: "success" | "info" | "error" | "whatsapp";
  title: string;
  description?: string;
  actionUrl?: string;
  actionLabel?: string;
}

interface StoreContextValue {
  settings: SiteSettings | null;
  refreshSettings: () => Promise<void>;
  favouriteIds: string[];
  favouriteProperties: Property[];
  buyerProfile: BuyerProfile | null;
  isFavourite: (propertyId: string) => boolean;
  toggleFavourite: (propertyId: string) => Promise<boolean>;
  saveBuyerProfile: (data: {
    name: string;
    mobile: string;
    email?: string;
    consentGiven: boolean;
  }) => Promise<boolean>;
  refreshFavourites: () => Promise<void>;
  triggerWhatsAppEnquiry: (opts: {
    property?: {
      id: string;
      title: string;
      property_code: string;
      location: string;
      price_display: string;
    } | null;
    buyerName?: string;
    buyerMobile?: string;
    consentGiven?: boolean;
    customMessage?: string;
  }) => Promise<void>;
  showToast: (toast: Omit<ToastItem, "id">) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({
  children,
  initialSettings,
}: {
  children: React.ReactNode;
  initialSettings: SiteSettings | null;
}) {
  const [settings, setSettings] = useState<SiteSettings | null>(initialSettings);
  const [favouriteIds, setFavouriteIds] = useState<string[]>([]);
  const [favouriteProperties, setFavouriteProperties] = useState<Property[]>([]);
  const [buyerProfile, setBuyerProfile] = useState<BuyerProfile | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (toast: Omit<ToastItem, "id">) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
      setTimeout(() => {
        dismissToast(id);
      }, toast.type === "whatsapp" ? 8000 : 4500);
    },
    [dismissToast]
  );

  const refreshSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/settings", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.settings) setSettings(data.settings);
      }
    } catch {
      // keep existing settings
    }
  }, []);

  const refreshFavourites = useCallback(async () => {
    try {
      const res = await fetch("/api/favourites", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setFavouriteIds(data.favouriteIds || []);
        setFavouriteProperties(data.properties || []);
        setBuyerProfile(data.profile || null);
      }
    } catch {
      // ignore network error on mount
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/favourites", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setFavouriteIds(data.favouriteIds || []);
        setFavouriteProperties(data.properties || []);
        setBuyerProfile(data.profile || null);
      })
      .catch(() => {});

    if (!initialSettings) {
      fetch("/api/settings", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (active && data?.settings) setSettings(data.settings);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [initialSettings]);

  const isFavourite = useCallback(
    (propertyId: string) => favouriteIds.includes(propertyId),
    [favouriteIds]
  );

  const toggleFavourite = useCallback(
    async (propertyId: string) => {
      const currentlyLiked = favouriteIds.includes(propertyId);
      setFavouriteIds((prev) =>
        currentlyLiked ? prev.filter((id) => id !== propertyId) : [...prev, propertyId]
      );

      try {
        const res = await fetch("/api/favourites", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ propertyId }),
        });
        if (!res.ok) throw new Error("Failed");
        const data = await res.json();
        setFavouriteIds(data.favouriteIds || []);
        await refreshFavourites();

        showToast({
          type: "success",
          title: data.liked ? "Saved to your Favourites" : "Removed from Favourites",
          description: data.liked
            ? "Your shortlist is preserved across visits."
            : "Property removed from your shortlist.",
        });
        return Boolean(data.liked);
      } catch {
        setFavouriteIds((prev) =>
          currentlyLiked ? [...prev, propertyId] : prev.filter((id) => id !== propertyId)
        );
        showToast({
          type: "error",
          title: "Could not update favourites",
          description: "Please try again.",
        });
        return currentlyLiked;
      }
    },
    [favouriteIds, refreshFavourites, showToast]
  );

  const saveBuyerProfile = useCallback(
    async (data: {
      name: string;
      mobile: string;
      email?: string;
      consentGiven: boolean;
    }) => {
      const res = await fetch("/api/favourites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_profile", ...data }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast({
          type: "error",
          title: "Profile not saved",
          description: json.error || "Please verify your details and consent checkbox.",
        });
        return false;
      }
      setBuyerProfile(json.profile);
      showToast({
        type: "success",
        title: "Buyer profile linked to your shortlist",
        description: "Our senior advisor will respect your contact preferences.",
      });
      return true;
    },
    [showToast]
  );

  const triggerWhatsAppEnquiry = useCallback(
    async (opts: {
      property?: {
        id: string;
        title: string;
        property_code: string;
        location: string;
        price_display: string;
      } | null;
      buyerName?: string;
      buyerMobile?: string;
      consentGiven?: boolean;
      customMessage?: string;
    }) => {
      // Pre-open tab synchronously during click event to avoid popup blocker
      const popup = typeof window !== "undefined" ? window.open("", "_blank") : null;
      try {
        const res = await fetch("/api/enquiries", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            propertyId: opts.property?.id || null,
            buyerName: opts.buyerName || buyerProfile?.name || null,
            buyerMobile: opts.buyerMobile || buyerProfile?.mobile || null,
            buyerEmail: buyerProfile?.email || null,
            consentGiven: Boolean(opts.consentGiven || buyerProfile?.consentGiven),
            message: opts.customMessage || null,
            enquirySource: "WhatsApp",
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.whatsappUrl) {
          if (popup && !popup.closed) popup.close();
          showToast({
            type: "error",
            title: "Unable to open WhatsApp",
            description: data.error || "Please try again.",
          });
          return;
        }

        if (popup && !popup.closed) {
          popup.location.href = data.whatsappUrl;
        }

        showToast({
          type: "whatsapp",
          title: `Enquiry ${data.enquiry?.enquiry_code || ""} Logged`,
          description:
            "WhatsApp has been opened with your pre-filled property enquiry. Click Send inside WhatsApp to deliver your message.",
          actionUrl: data.whatsappUrl,
          actionLabel: "Open WhatsApp Link",
        });
      } catch {
        if (popup && !popup.closed) popup.close();
        showToast({
          type: "error",
          title: "Connection issue",
          description: "Unable to record WhatsApp enquiry right now.",
        });
      }
    },
    [buyerProfile, showToast]
  );

  return (
    <StoreContext.Provider
      value={{
        settings,
        refreshSettings,
        favouriteIds,
        favouriteProperties,
        buyerProfile,
        isFavourite,
        toggleFavourite,
        saveBuyerProfile,
        refreshFavourites,
        triggerWhatsAppEnquiry,
        showToast,
      }}
    >
      {children}
      {/* Toast Notification Stack */}
      <div className="pointer-events-none fixed right-4 bottom-20 z-[90] flex w-full max-w-sm flex-col gap-2.5 sm:right-6 sm:bottom-20">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              className="pointer-events-auto rounded-2xl border border-[#C5A059]/35 bg-[#0D0D0F]/95 p-4 text-white shadow-2xl backdrop-blur-md"
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 shrink-0">
                  {toast.type === "error" ? (
                    <AlertCircle className="h-5 w-5 text-red-400" />
                  ) : toast.type === "whatsapp" ? (
                    <MessageCircle className="h-5 w-5 text-[#25D366]" />
                  ) : (
                    <CheckCircle2 className="h-5 w-5 text-[#C5A059]" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-white">{toast.title}</p>
                  {toast.description && (
                    <p className="mt-1 text-xs leading-relaxed text-white/75">
                      {toast.description}
                    </p>
                  )}
                  {toast.actionUrl && (
                    <a
                      href={toast.actionUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#25D366] px-3 py-1.5 text-xs font-semibold text-[#0D0D0F] transition hover:brightness-110"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      {toast.actionLabel || "Open WhatsApp"}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                <button
                  onClick={() => dismissToast(toast.id)}
                  className="rounded-md p-1 text-white/50 transition hover:bg-white/10 hover:text-white"
                  aria-label="Dismiss notification"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return ctx;
}
