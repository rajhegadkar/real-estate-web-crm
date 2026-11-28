"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Building2,
  CalendarClock,
  CheckCircle2,
  Heart,
  Home,
  KeyRound,
  MessageCircle,
  MessageSquare,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import type { DashboardAnalytics } from "@/types/database";
import { AnimatedCounter } from "@/components/common/MotionPrimitives";
import { buildWhatsAppUrl, formatShortDate } from "@/lib/utils";

export function DashboardOverviewClient({
  analytics,
}: {
  analytics: DashboardAnalytics;
}) {
  const { kpis, enquiriesTrend, leadFunnel, categoryDistribution, topProperties, upcomingFollowUps } =
    analytics;

  const kpiCards = [
    {
      label: "Total Properties",
      value: kpis.totalProperties,
      icon: Building2,
      accent: "bg-[#0D0D0F] text-[#C5A059]",
    },
    {
      label: "Active Listings",
      value: kpis.activeListings,
      icon: Home,
      accent: "bg-emerald-950 text-emerald-300",
    },
    {
      label: "Sold Properties",
      value: kpis.soldProperties,
      icon: CheckCircle2,
      accent: "bg-rose-950 text-rose-300",
    },
    {
      label: "Rented Properties",
      value: kpis.rentedProperties,
      icon: KeyRound,
      accent: "bg-indigo-950 text-indigo-300",
    },
    {
      label: "Total Buyers",
      value: kpis.totalBuyers,
      sub: `${kpis.consentedBuyers} consented profiles`,
      icon: Users,
      accent: "bg-[#0D0D0F] text-[#E2CB98]",
    },
    {
      label: "Total Enquiries",
      value: kpis.totalEnquiries,
      icon: MessageSquare,
      accent: "bg-[#0D0D0F] text-[#C5A059]",
    },
    {
      label: "Favourite Saves",
      value: kpis.favouriteProperties,
      icon: Heart,
      accent: "bg-[#0D0D0F] text-[#C5A059]",
    },
    {
      label: "WhatsApp Clicks",
      value: kpis.whatsappClicks,
      icon: MessageCircle,
      accent: "bg-[#126B34] text-white",
    },
    {
      label: "New Leads",
      value: kpis.newLeads,
      icon: Sparkles,
      accent: "bg-[#C5A059] text-[#0D0D0F]",
    },
  ];

  const maxTrendTotal = Math.max(1, ...enquiriesTrend.map((d) => d.total));
  const maxFunnelCount = Math.max(1, ...leadFunnel.map((f) => f.count));
  const maxCatCount = Math.max(1, ...categoryDistribution.map((c) => c.count));

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#141416]">
            Executive Portfolio & CRM Overview
          </h1>
          <p className="mt-1 text-sm text-[#665F56]">
            Real-time inventory velocity, buyer shortlist interest, WhatsApp conversions,
            and active CRM pipeline.
          </p>
        </div>
        <div className="flex gap-2.5">
          <Link
            href="/admin/enquiries"
            className="rounded-xl border border-[#DFD5C5] bg-white px-4 py-2 text-xs font-semibold text-[#141416] transition hover:border-[#C5A059]"
          >
            View Enquiries Table
          </Link>
          <Link
            href="/admin/leads"
            className="rounded-xl bg-[#0D0D0F] px-4 py-2 text-xs font-semibold text-[#E2CB98] transition hover:bg-[#232327]"
          >
            Open Lead Pipeline
          </Link>
        </div>
      </div>

      {/* KPI Grid (9 cards) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {kpiCards.map((card, idx) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.04, duration: 0.4 }}
            className="rounded-2xl border border-[#E8DFD1] bg-white p-5 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#665F56]">{card.label}</span>
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.accent}`}
              >
                <card.icon className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 font-serif text-3xl font-bold text-[#141416]">
              <AnimatedCounter value={card.value} durationMs={700} immediate />
            </p>
            {card.sub && (
              <p className="mt-1 text-[11px] font-medium text-[#8A6D34]">{card.sub}</p>
            )}
          </motion.div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* 10-Day Enquiries & WhatsApp Activity Chart */}
        <div className="rounded-3xl border border-[#E8DFD1] bg-white p-6 shadow-xs lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#141416]">
                10-Day Enquiry & WhatsApp Velocity
              </h2>
              <p className="text-xs text-[#665F56]">
                Stacked comparison of Website Forms vs WhatsApp Click-to-Chat leads
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-medium">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#0D0D0F]" />
                Website / Shortlist
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#25D366]" />
                WhatsApp
              </span>
            </div>
          </div>

          <div className="mt-8 flex h-56 items-end justify-between gap-2 border-b border-[#EBE3D5] pb-3">
            {enquiriesTrend.map((day, idx) => {
              const webH = Math.round((day.website / maxTrendTotal) * 165);
              const waH = Math.round((day.whatsapp / maxTrendTotal) * 165);
              return (
                <div
                  key={day.date}
                  className="group flex flex-1 flex-col items-center justify-end gap-1.5"
                >
                  <span className="text-[11px] font-semibold text-[#8A6D34] opacity-0 transition group-hover:opacity-100">
                    {day.total}
                  </span>
                  <div className="flex w-full max-w-[34px] flex-col-reverse overflow-hidden rounded-t-lg bg-[#FAF8F5]">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: Math.max(webH, day.website > 0 ? 12 : 0) }}
                      transition={{ duration: 0.6, delay: idx * 0.04 }}
                      className="w-full bg-[#0D0D0F]"
                    />
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: Math.max(waH, day.whatsapp > 0 ? 12 : 0) }}
                      transition={{ duration: 0.6, delay: idx * 0.04 + 0.1 }}
                      className="w-full bg-[#25D366]"
                    />
                    {day.total === 0 && (
                      <div className="h-1.5 w-full rounded-t bg-[#E8DFD1]" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex justify-between gap-2 text-center text-[10px] font-medium text-[#665F56]">
            {enquiriesTrend.map((day) => (
              <span key={day.date} className="flex-1 truncate">
                {day.label}
              </span>
            ))}
          </div>
        </div>

        {/* 7-Stage Lead Pipeline Funnel */}
        <div className="rounded-3xl border border-[#E8DFD1] bg-white p-6 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#141416]">
                CRM Lead Funnel
              </h2>
              <p className="text-xs text-[#665F56]">Active buyers across 7 CRM stages</p>
            </div>
            <TrendingUp className="h-5 w-5 text-[#C5A059]" />
          </div>

          <div className="mt-6 space-y-3.5">
            {leadFunnel.map((stage, idx) => {
              const pct = Math.round((stage.count / maxFunnelCount) * 100);
              return (
                <div key={stage.status}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#141416]">{stage.status}</span>
                    <span className="font-mono font-semibold text-[#8A6D34]">
                      {stage.count}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#F4EFE6]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(pct, stage.count > 0 ? 12 : 0)}%` }}
                      transition={{ duration: 0.65, delay: idx * 0.05 }}
                      className={`h-full rounded-full ${
                        stage.status === "Converted"
                          ? "bg-emerald-600"
                          : stage.status === "Not Interested"
                          ? "bg-stone-400"
                          : "bg-gradient-to-r from-[#0D0D0F] to-[#C5A059]"
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Row: Category Inventory + Top Liked Properties + Follow-Ups */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Category Distribution */}
        <div className="rounded-3xl border border-[#E8DFD1] bg-white p-6 shadow-xs lg:col-span-4">
          <h2 className="font-serif text-xl font-semibold text-[#141416]">
            Portfolio by Category
          </h2>
          <p className="text-xs text-[#665F56]">Total vs Available inventory split</p>
          <div className="mt-5 space-y-3.5">
            {categoryDistribution.map((cat, idx) => {
              const pct = Math.round((cat.count / maxCatCount) * 100);
              return (
                <div key={cat.category}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#3D3934]">{cat.category}</span>
                    <span className="font-mono text-[11px] text-[#8A6D34]">
                      {cat.available}/{cat.count} avail.
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#F4EFE6]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(pct, cat.count > 0 ? 14 : 0)}%` }}
                      transition={{ duration: 0.55, delay: idx * 0.05 }}
                      className="h-full rounded-full bg-[#C5A059]"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Performing / Liked Properties */}
        <div className="rounded-3xl border border-[#E8DFD1] bg-white p-6 shadow-xs lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold text-[#141416]">
              Most Shortlisted & Enquired
            </h2>
            <Heart className="h-4.5 w-4.5 text-[#C5A059]" />
          </div>
          <div className="mt-5 space-y-3">
            {topProperties.map((prop) => (
              <Link
                key={prop.id}
                href={`/admin/properties/${prop.id}/edit`}
                className="flex items-center gap-3 rounded-2xl border border-[#EBE3D5] bg-[#FAF8F5] p-2.5 transition hover:border-[#C5A059]"
              >
                <img
                  src={prop.primary_image || "/images/properties/apartment-interior.jpg"}
                  alt={prop.title}
                  className="h-12 w-14 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[#141416]">
                    {prop.title}
                  </p>
                  <p className="text-[11px] text-[#665F56]">
                    {prop.property_code} • {prop.price_display}
                  </p>
                  <div className="mt-1 flex gap-3 text-[10px] font-semibold text-[#8A6D34]">
                    <span>♥ {prop.likes_count}</span>
                    <span>✉ {prop.enquiries_count}</span>
                    <span>WA {prop.whatsapp_clicks_count}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Upcoming Follow-Ups */}
        <div className="rounded-3xl border border-[#E8DFD1] bg-white p-6 shadow-xs lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold text-[#141416]">
              Scheduled Follow-Ups
            </h2>
            <CalendarClock className="h-4.5 w-4.5 text-[#C5A059]" />
          </div>
          <div className="mt-5 space-y-3">
            {upcomingFollowUps.length === 0 ? (
              <p className="text-xs text-[#665F56]">No upcoming follow-ups scheduled.</p>
            ) : (
              upcomingFollowUps.map((item) => (
                <div
                  key={item.buyer_id}
                  className="rounded-2xl border border-[#EBE3D5] bg-[#FAF8F5] p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-[#141416]">{item.name}</p>
                      <span className="mt-0.5 inline-block rounded-full bg-[#0D0D0F] px-2 py-0.5 text-[10px] font-medium text-[#E2CB98]">
                        {item.lead_status}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-[#8A6D34]">
                      {formatShortDate(item.follow_up_date)}
                    </span>
                  </div>
                  {item.broker_notes && (
                    <p className="mt-2 line-clamp-2 text-[11px] text-[#665F56]">
                      {item.broker_notes}
                    </p>
                  )}
                  {item.mobile && (
                    <a
                      href={buildWhatsAppUrl(
                        item.mobile,
                        `Hello ${item.name}, following up from Royal Tech Properties Pvt. Ltd. regarding your property shortlist.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#25D366]/15 px-2.5 py-1 text-[11px] font-semibold text-[#126B34] hover:bg-[#25D366] hover:text-[#0D0D0F]"
                    >
                      <MessageCircle className="h-3 w-3" />
                      WhatsApp Buyer
                    </a>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
