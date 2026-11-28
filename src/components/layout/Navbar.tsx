"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Building2,
  Heart,
  Menu,
  MessageCircle,
  ShieldCheck,
  X,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/properties", label: "Properties" },
  { href: "/properties?featured=1", label: "Featured" },
  { href: "/properties?listingType=Rent", label: "Rentals" },
  { href: "/favourites", label: "Shortlist" },
  { href: "/contact", label: "Contact" },
];

export function Navbar({ transparentOnTop = false }: { transparentOnTop?: boolean }) {
  const pathname = usePathname();
  const { settings, favouriteIds, triggerWhatsAppEnquiry } = useStore();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isTransparent = transparentOnTop && !scrolled && !mobileOpen;

  return (
    <>
      <header
        className={cn(
          "fixed top-0 right-0 left-0 z-50 transition-all duration-300",
          isTransparent
            ? "border-b border-white/15 bg-gradient-to-b from-[#0D0D0F]/75 to-transparent py-4 text-white"
            : "border-b border-[#E8DFD1] bg-[#FAF8F5]/95 py-3 text-[#141416] shadow-sm backdrop-blur-md"
        )}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Brand Logo */}
          <Link href="/" className="group flex shrink-0 items-center gap-2.5">
            {settings?.logo_url ? (
              <img
                src={settings.logo_url}
                alt={settings.company_name}
                className="h-10 w-10 shrink-0 rounded-xl object-cover ring-1 ring-[#C5A059]/40"
              />
            ) : (
              <div
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors",
                  isTransparent
                    ? "border-[#C5A059]/60 bg-[#0D0D0F]/70 text-[#C5A059]"
                    : "border-[#C5A059]/40 bg-[#0D0D0F] text-[#C5A059]"
                )}
              >
                <Building2 className="h-5 w-5" />
              </div>
            )}
            <div className="max-w-[185px] leading-tight sm:max-w-[230px] xl:max-w-[260px]">
              <span className="block truncate font-serif text-lg font-semibold tracking-wide sm:text-xl">
                {settings?.company_name || "Royal Tech Properties Pvt. Ltd."}
              </span>
              <span
                className={cn(
                  "block truncate text-[10px] font-medium tracking-[0.16em] uppercase",
                  isTransparent ? "text-[#E2CB98]" : "text-[#8A6D34]"
                )}
              >
                {settings?.tagline || "Property Management & Real Estate • Pune"}
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-5 xl:gap-6 lg:flex">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href.split("?")[0]) && item.href !== "/properties?featured=1" && item.href !== "/properties?listingType=Rent";
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative whitespace-nowrap text-sm font-medium tracking-wide transition-colors",
                    isTransparent
                      ? active
                        ? "text-[#E2CB98]"
                        : "text-white/85 hover:text-white"
                      : active
                      ? "text-[#A6823B]"
                      : "text-[#3D3934] hover:text-[#0D0D0F]"
                  )}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="nav-underline"
                      className="absolute right-0 -bottom-1.5 left-0 h-[1.5px] bg-[#C5A059]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
            <Link
              href="/favourites"
              className={cn(
                "relative flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-2 text-xs font-semibold transition",
                isTransparent
                  ? "border-white/25 bg-white/10 text-white hover:bg-white/20"
                  : "border-[#DFD5C5] bg-white text-[#141416] hover:border-[#C5A059]"
              )}
            >
              <Heart
                className={cn(
                  "h-4 w-4 transition-colors",
                  favouriteIds.length > 0 ? "fill-[#C5A059] text-[#C5A059]" : ""
                )}
              />
              <span>Favourites</span>
              {favouriteIds.length > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#C5A059] px-1.5 text-[11px] font-bold text-[#0D0D0F]">
                  {favouriteIds.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => triggerWhatsAppEnquiry({ property: null })}
              className="flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full bg-[#C5A059] px-3.5 py-2 text-xs font-semibold text-[#0D0D0F] shadow-sm transition hover:bg-[#D6B87A]"
            >
              <MessageCircle className="h-4 w-4" />
              <span>WhatsApp</span>
            </button>

            <Link
              href="/admin"
              title="Broker CRM & Admin Portal"
              className={cn(
                "flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-2 text-xs font-medium transition",
                isTransparent
                  ? "border-white/20 text-white/80 hover:border-[#C5A059] hover:text-white"
                  : "border-[#DFD5C5] text-[#665F56] hover:border-[#0D0D0F] hover:text-[#0D0D0F]"
              )}
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#C5A059]" />
              <span>Admin</span>
            </Link>
          </div>

          {/* Mobile Controls */}
          <div className="flex items-center gap-2 lg:hidden">
            <Link
              href="/favourites"
              aria-label="Saved favourites"
              className={cn(
                "relative flex h-10 w-10 items-center justify-center rounded-full border",
                isTransparent
                  ? "border-white/25 bg-white/10 text-white"
                  : "border-[#DFD5C5] bg-white text-[#141416]"
              )}
            >
              <Heart
                className={cn(
                  "h-4 w-4",
                  favouriteIds.length > 0 ? "fill-[#C5A059] text-[#C5A059]" : ""
                )}
              />
              {favouriteIds.length > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C5A059] px-1 text-[10px] font-bold text-[#0D0D0F]">
                  {favouriteIds.length}
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle Menu"
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-full border",
                isTransparent
                  ? "border-white/25 bg-white/10 text-white"
                  : "border-[#DFD5C5] bg-white text-[#141416]"
              )}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Slide-Down Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.22 }}
              className="absolute inset-x-0 top-full z-40 border-b border-[#E8DFD1] bg-[#FAF8F5] px-5 py-6 text-[#141416] shadow-xl lg:hidden"
            >
              <nav className="flex flex-col gap-3">
                {NAV_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl px-3 py-2.5 text-base font-medium text-[#141416] transition hover:bg-[#F4EFE6]"
                  >
                    {item.label}
                  </Link>
                ))}
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-base font-medium text-[#665F56] transition hover:bg-[#F4EFE6]"
                >
                  <ShieldCheck className="h-4 w-4 text-[#C5A059]" />
                  Broker Admin CRM
                </Link>
              </nav>
              <div className="mt-4 border-t border-[#E8DFD1] pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    triggerWhatsAppEnquiry({ property: null });
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D0D0F] px-4 py-3 text-sm font-semibold text-[#C5A059]"
                >
                  <MessageCircle className="h-4 w-4" />
                  Enquire on WhatsApp
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}
