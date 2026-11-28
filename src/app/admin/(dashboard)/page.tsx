import { DashboardOverviewClient } from "@/components/admin/DashboardOverviewClient";
import { getDashboardAnalytics } from "@/lib/repositories/analyticsRepo";

export const dynamic = "force-dynamic";

export default function AdminOverviewPage() {
  const analytics = getDashboardAnalytics();
  return <DashboardOverviewClient analytics={analytics} />;
}
