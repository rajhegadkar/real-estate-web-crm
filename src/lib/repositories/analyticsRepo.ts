import { getSqliteDb, toPlainRows } from "@/lib/db/sqlite";
import { LEAD_STATUSES, PROPERTY_CATEGORIES, type DashboardAnalytics, type LeadStatus } from "@/types/database";

export function getDashboardAnalytics(): DashboardAnalytics {
  const db = getSqliteDb();

  const propStats = db
    .prepare(`
      SELECT
        COUNT(*) as totalProperties,
        SUM(CASE WHEN is_published = 1 AND availability_status IN ('Available', 'Reserved') THEN 1 ELSE 0 END) as activeListings,
        SUM(CASE WHEN availability_status = 'Sold' THEN 1 ELSE 0 END) as soldProperties,
        SUM(CASE WHEN availability_status = 'Rented' THEN 1 ELSE 0 END) as rentedProperties,
        COALESCE(SUM(whatsapp_clicks_count), 0) as totalPropWhatsappClicks
      FROM properties
    `)
    .get() as Record<string, number>;

  const buyerStats = db
    .prepare(`
      SELECT
        COUNT(*) as totalBuyers,
        SUM(CASE WHEN consent_given = 1 THEN 1 ELSE 0 END) as consentedBuyers,
        SUM(CASE WHEN lead_status = 'New Lead' AND consent_given = 1 THEN 1 ELSE 0 END) as newLeadBuyers
      FROM buyers
    `)
    .get() as Record<string, number>;

  const enqStats = db
    .prepare(`
      SELECT
        COUNT(*) as totalEnquiries,
        SUM(CASE WHEN enquiry_source = 'WhatsApp' THEN 1 ELSE 0 END) as whatsappEnquiries,
        SUM(CASE WHEN lead_status = 'New Lead' THEN 1 ELSE 0 END) as newLeadEnquiries
      FROM enquiries
    `)
    .get() as Record<string, number>;

  const favStats = db
    .prepare("SELECT COUNT(*) as totalFavourites FROM favourites")
    .get() as { totalFavourites: number };

  // Build 10-day enquiry trend
  const rawEnqDates = toPlainRows<{
    created_at: string;
    enquiry_source: string;
  }>(db.prepare("SELECT created_at, enquiry_source FROM enquiries").all());

  const trendMap = new Map<string, { total: number; whatsapp: number; website: number }>();
  const now = new Date();
  for (let i = 9; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    trendMap.set(key, { total: 0, whatsapp: 0, website: 0 });
  }
  for (const row of rawEnqDates) {
    const dayKey = row.created_at.slice(0, 10);
    const bucket = trendMap.get(dayKey);
    if (bucket) {
      bucket.total += 1;
      if (row.enquiry_source === "WhatsApp") bucket.whatsapp += 1;
      else bucket.website += 1;
    }
  }
  const enquiriesTrend = Array.from(trendMap.entries()).map(([date, counts]) => ({
    date,
    label: new Date(date).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
    ...counts,
  }));

  // Lead pipeline funnel (from consented buyers + enquiries)
  const funnelCounts = new Map<LeadStatus, number>();
  for (const st of LEAD_STATUSES) funnelCounts.set(st, 0);

  const buyerFunnelRows = toPlainRows<{ lead_status: LeadStatus; count: number }>(
    db
      .prepare(
        "SELECT lead_status, COUNT(*) as count FROM buyers WHERE consent_given = 1 GROUP BY lead_status"
      )
      .all()
  );
  for (const row of buyerFunnelRows) {
    if (funnelCounts.has(row.lead_status)) {
      funnelCounts.set(row.lead_status, Number(row.count));
    }
  }
  const leadFunnel = LEAD_STATUSES.map((status) => ({
    status,
    count: funnelCounts.get(status) || 0,
  }));

  // Category distribution
  const catRows = toPlainRows<{ category: string; count: number; available: number }>(
    db
      .prepare(`
        SELECT category, COUNT(*) as count,
          SUM(CASE WHEN availability_status = 'Available' THEN 1 ELSE 0 END) as available
        FROM properties
        GROUP BY category
      `)
      .all()
  );
  const catMap = new Map(catRows.map((c) => [c.category, c]));
  const categoryDistribution = PROPERTY_CATEGORIES.map((category) => {
    const match = catMap.get(category);
    return {
      category,
      count: Number(match?.count || 0),
      available: Number(match?.available || 0),
    };
  });

  // Top liked / enquired properties
  const topProperties = toPlainRows<{
    id: string;
    property_code: string;
    title: string;
    location: string;
    price_display: string;
    likes_count: number;
    enquiries_count: number;
    whatsapp_clicks_count: number;
    primary_image: string | null;
  }>(
    db
      .prepare(`
        SELECT p.id, p.property_code, p.title, p.location, p.price_display,
               p.likes_count, p.enquiries_count, p.whatsapp_clicks_count,
               (SELECT pi.image_url FROM property_images pi WHERE pi.property_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) as primary_image
        FROM properties p
        ORDER BY (p.likes_count * 2 + p.enquiries_count * 4 + p.whatsapp_clicks_count * 3) DESC
        LIMIT 5
      `)
      .all()
  );

  // Upcoming follow-ups
  const upcomingFollowUps = toPlainRows<{
    buyer_id: string;
    name: string;
    mobile: string | null;
    lead_status: LeadStatus;
    follow_up_date: string;
    broker_notes: string | null;
  }>(
    db
      .prepare(`
        SELECT id as buyer_id, COALESCE(name, 'Buyer') as name, mobile, lead_status, follow_up_date, broker_notes
        FROM buyers
        WHERE consent_given = 1 AND follow_up_date IS NOT NULL AND lead_status NOT IN ('Converted', 'Not Interested')
        ORDER BY follow_up_date ASC
        LIMIT 6
      `)
      .all()
  );

  const whatsappClicks = Math.max(
    Number(propStats?.totalPropWhatsappClicks || 0),
    Number(enqStats?.whatsappEnquiries || 0)
  );

  return {
    kpis: {
      totalProperties: Number(propStats?.totalProperties || 0),
      activeListings: Number(propStats?.activeListings || 0),
      soldProperties: Number(propStats?.soldProperties || 0),
      rentedProperties: Number(propStats?.rentedProperties || 0),
      totalBuyers: Number(buyerStats?.totalBuyers || 0),
      consentedBuyers: Number(buyerStats?.consentedBuyers || 0),
      totalEnquiries: Number(enqStats?.totalEnquiries || 0),
      favouriteProperties: Number(favStats?.totalFavourites || 0),
      whatsappClicks,
      newLeads: Number(enqStats?.newLeadEnquiries || 0),
    },
    enquiriesTrend,
    leadFunnel,
    categoryDistribution,
    topProperties,
    upcomingFollowUps,
  };
}
