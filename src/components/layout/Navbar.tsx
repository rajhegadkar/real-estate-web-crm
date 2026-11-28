"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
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

type NavKey = "home" | "properties" | "featured" | "rentals" | "shortlist" | "contact";

const NAV_LINKS: { href: string; label: string; key: NavKey }[] = [
  { href: "/", label: "Home", key: "home" },
  { href: "/properties", label: "Properties", key: "properties" },
  { href: "/properties?featured=1", label: "Featured", key: "featured" },
  { href: "/properties?listingType=Rent", label: "Rentals", key: "rentals" },
  { href: "/favourites", label: "Shortlist", key: "shortlist" },
  { href: "/contact", label: "Contact", key: "contact" },
];

function getActiveNavKey(
  pathname: string,
  featuredParam: string | null,
  listingTypeParam: string | null,
  categoryParam: string | null
): NavKey | null {
  if (pathname === "/") return "home";
  if (pathname === "/properties") {
    if (listingTypeParam === "Rent" || categoryParam === "Rental Properties") {
      return "rentals";
    }
    if (featuredParam === "1") {
      return "featured";
    }
    return "properties";
  }
  if (pathname.startsWith("/properties")) return "properties";
  if (pathname.startsWith("/favourites")) return "shortlist";
  if (pathname.startsWith("/contact")) return "contact";
  return null;
}

function DesktopNavLinks({
  pathname,
  isTransparent,
}: {
  pathname: string;
  isTransparent: boolean;
}) {
  const searchParams = useSearchParams();
  const activeKey = getActiveNavKey(
    pathname,
    searchParams.get("featured"),
    searchParams.get("listingType"),
    searchParams.get("category")
  );

  return (
    <>
      {NAV_LINKS.map((item) => {
        const active = activeKey === item.key;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative whitespace-nowrap text-sm font-medium tracking-wide transition-colors lg:text-xs xl:text-sm",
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
    </>
  );
}

function DesktopNavLinksFallback({
  pathname,
  isTransparent,
}: {
  pathname: string;
  isTransparent: boolean;
}) {
  const activeKey = getActiveNavKey(pathname, null, null, null);
  return (
    <>
      {NAV_LINKS.map((item) => {
        const active = activeKey === item.key;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative whitespace-nowrap text-sm font-medium tracking-wide transition-colors lg:text-xs xl:text-sm",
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
          </Link>
        );
      })}
    </>
  );
}

function MobileNavLinks({
  pathname,
  onSelect,
}: {
  pathname: string;
  onSelect: () => void;
}) {
  const searchParams = useSearchParams();
  const activeKey = getActiveNavKey(
    pathname,
    searchParams.get("featured"),
    searchParams.get("listingType"),
    searchParams.get("category")
  );

  return (
    <>
      {NAV_LINKS.map((item) => {
        const active = activeKey === item.key;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onSelect}
            className={cn(
              "rounded-xl px-3 py-2.5 text-base font-medium transition",
              active
                ? "border-l-2 border-[#C5A059] bg-[#0D0D0F] text-[#E2CB98]"
                : "text-[#141416] hover:bg-[#F4EFE6]"
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </>
  );
}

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
  const isFavouritesPage = pathname.startsWith("/favourites");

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
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 xl:gap-4 lg:px-8">
          {/* Brand Logo */}
          <Link href="/" className="group flex shrink-0 items-center gap-2.5">
            {settings?.logo_url ? (
              <img
                src={settings.logo_url}
                alt={settings.company_name}
                className="h-9 w-9 shrink-0 rounded-xl object-cover ring-1 ring-[#C5A059]/40 xl:h-10 xl:w-10"
              />
            ) : (
              <div
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors xl:h-10 xl:w-10",
                  isTransparent
                    ? "border-[#C5A059]/60 bg-[#0D0D0F]/70 text-[#C5A059]"
                    : "border-[#C5A059]/40 bg-[#0D0D0F] text-[#C5A059]"
                )}
              >
                <Building2 className="h-4.5 w-4.5 xl:h-5 xl:w-5" />
              </div>
            )}
            <div className="max-w-[185px] leading-tight sm:max-w-[250px] lg:max-w-[185px] xl:max-w-[330px]">
              <span className="block truncate font-serif text-lg font-semibold tracking-wide lg:text-base xl:text-xl">
                {settings?.company_name || "Royal Tech Properties Pvt. Ltd."}
              </span>
              <span
                className={cn(
                  "block truncate text-[10px] font-medium tracking-[0.12em] uppercase lg:text-[9px] xl:text-[10px]",
                  isTransparent ? "text-[#E2CB98]" : "text-[#8A6D34]"
                )}
              >
                {settings?.tagline || "Property Management & Real Estate • Pune"}
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-3.5 lg:flex xl:gap-6">
            <Suspense
              fallback={
                <DesktopNavLinksFallback pathname={pathname} isTransparent={isTransparent} />
              }
            >
              <DesktopNavLinks pathname={pathname} isTransparent={isTransparent} />
            </Suspense>
          </nav>

          {/* Desktop Actions */}
          <div className="hidden shrink-0 items-center gap-2 lg:flex xl:gap-2.5">
            <Link
              href="/favourites"
              aria-label="Favourites"
              className={cn(
                "relative flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1.5 text-xs font-semibold transition xl:px-3 xl:py-2",
                isTransparent
                  ? isFavouritesPage
                    ? "border-[#C5A059] bg-[#0D0D0F]/80 text-[#E2CB98]"
                    : "border-white/25 bg-white/10 text-white hover:bg-white/20"
                  : isFavouritesPage
                  ? "border-[#C5A059] bg-[#F4EFE6] text-[#8A6D34]"
                  : "border-[#DFD5C5] bg-white text-[#141416] hover:border-[#C5A059]"
              )}
            >
              <Heart
                className={cn(
                  "h-4 w-4 transition-colors",
                  favouriteIds.length > 0 ? "fill-[#C5A059] text-[#C5A059]" : ""
                )}
              />
              <span className="hidden xl:inline">Favourites</span>
              {favouriteIds.length > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#C5A059] px-1.5 text-[11px] font-bold text-[#0D0D0F]">
                  {favouriteIds.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => triggerWhatsAppEnquiry({ property: null })}
              className="flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full bg-[#C5A059] px-3 py-1.5 text-xs font-semibold text-[#0D0D0F] shadow-sm transition hover:bg-[#D6B87A] xl:px-3.5 xl:py-2"
            >
              <MessageCircle className="h-4 w-4" />
              <span>WhatsApp</span>
            </button>

            <Link
              href="/admin"
              title="Broker CRM & Admin Portal"
              className={cn(
                "flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1.5 text-xs font-medium transition xl:px-3 xl:py-2",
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
                <Suspense fallback={null}>
                  <MobileNavLinks
                    pathname={pathname}
                    onSelect={() => setMobileOpen(false)}
                  />
                </Suspense>
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-base font-medium text-[#665F56] transition hover:bg-[#F4EFE6]"
                >
                  <ShieldCheck className="h-4 w-4 text-[#C5A059]" />
                  CRM Login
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
