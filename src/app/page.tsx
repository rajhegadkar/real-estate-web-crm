import { HomeClient } from "@/components/home/HomeClient";
import { getPropertyFacets, listProperties } from "@/lib/repositories/propertiesRepo";
import { getSiteSettings } from "@/lib/repositories/settingsRepo";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const settings = getSiteSettings();
  const featured = listProperties({
    featuredOnly: true,
    publishedOnly: true,
    limit: 6,
    sortBy: "popular",
  }).items;
  const newest = listProperties({
    publishedOnly: true,
    limit: 6,
    sortBy: "newest",
  }).items;
  const facets = getPropertyFacets();

  return (
    <HomeClient
      initialSettings={settings}
      featuredProperties={featured}
      newestProperties={newest}
      cities={facets.cities}
      categoryCounts={facets.categoryCounts}
    />
  );
}
