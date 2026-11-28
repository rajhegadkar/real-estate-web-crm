"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  ExternalLink,
  Kanban,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Settings,
  Users,
  X,
} from "lucide-react";
import type { SessionPayload } from "@/lib/auth";
import { cn } from "@/lib/utils";

const ADMIN_NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/properties", label: "Properties", icon: Building2 },
  { href: "/admin/buyers", label: "Buyers & Shortlists", icon: Users },
  { href: "/admin/leads", label: "Lead Pipeline CRM", icon: Kanban },
  { href: "/admin/enquiries", label: "Enquiries & CSV", icon: MessageSquareText },
  { href: "/admin/settings", label: "Website Settings", icon: Settings },
];

export function AdminShell({
  admin,
  children,
}: {
  admin: SessionPayload;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const renderSidebarContent = (onSelect?: () => void) => (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between px-1 pb-2">
        <Link href="/admin" onClick={onSelect} className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#C5A059]/50 bg-[#18181B] text-[#C5A059]">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <span className="block font-serif text-lg font-semibold text-white">
              Royal Tech CRM
            </span>
            <span className="block text-[10px] tracking-[0.18em] text-[#C5A059] uppercase">
              Property &amp; Lead Desk
            </span>
          </div>
        </Link>
        {onSelect && (
          <button
            type="button"
            onClick={onSelect}
            aria-label="Close admin menu"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-white/80 hover:text-white md:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Stacked Navigation Menu */}
      <nav className="space-y-1">
        {ADMIN_NAV.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onSelect}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition",
                active
                  ? "bg-[#C5A059] text-[#0D0D0F] shadow-sm"
                  : "text-white/75 hover:bg-white/10 hover:text-white"
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Stacked Account & Sign Out Section on Left Side */}
      <div className="space-y-2.5 border-t border-white/10 pt-4">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-red-500/30 bg-red-950/35 px-3.5 py-2.5 text-sm font-medium text-red-200 transition hover:bg-red-950/65"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Sign Out</span>
        </button>
        <Link
          href="/"
          target="_blank"
          onClick={onSelect}
          className="flex items-center justify-between rounded-xl border border-white/15 px-3.5 py-2 text-xs font-medium text-white/80 transition hover:border-[#C5A059] hover:text-[#E2CB98]"
        >
          <span>View Live Website</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
        <div className="rounded-xl bg-white/5 px-3.5 py-2.5">
          <p className="text-xs font-semibold text-white">{admin.name}</p>
          <p className="truncate text-[11px] text-white/60">{admin.email}</p>
          <span className="mt-1.5 inline-block rounded-full bg-[#C5A059]/20 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-[#E2CB98] uppercase">
            {admin.role.replace("_", " ")}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F4EFE6]">
      {/* Persistent Left Sidebar (Tablet md+ and Desktop) */}
      <aside className="hidden w-60 shrink-0 overflow-y-auto border-r border-[#C5A059]/20 bg-[#0D0D0F] p-4 text-white md:sticky md:top-0 md:flex md:h-screen md:flex-col lg:w-68 lg:p-5">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Left-Side Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-[#0D0D0F]/65 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-68 flex-col overflow-y-auto border-r border-[#C5A059]/20 bg-[#0D0D0F] p-5 text-white shadow-2xl">
            {renderSidebarContent(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#DFD5C5] bg-white/95 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DFD5C5] md:hidden"
              aria-label="Open admin menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#8A6D34] uppercase">
                Broker Administration Console
              </p>
              <p className="text-sm font-semibold text-[#141416]">
                Welcome back, {admin.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/admin/properties/new"
              className="rounded-xl bg-[#0D0D0F] px-3.5 py-2 text-xs font-semibold text-[#E2CB98] transition hover:bg-[#232327]"
            >
              + Add Property
            </Link>
            <Link
              href="/"
              className="hidden rounded-xl border border-[#DFD5C5] px-3 py-2 text-xs font-medium text-[#3D3934] hover:border-[#C5A059] sm:inline-flex"
            >
              Public Site ↗
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
