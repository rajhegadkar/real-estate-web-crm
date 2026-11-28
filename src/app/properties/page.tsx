import { Suspense } from "react";
import { CatalogueClient } from "@/components/property/CatalogueClient";
import { getPropertyFacets, listProperties } from "@/lib/repositories/propertiesRepo";

export const dynamic = "force-dynamic";

export default async function PropertiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const getParam = (key: string) => {
    const val = sp[key];
    return Array.isArray(val) ? val[0] : val;
  };

  const initial = listProperties({
    search: getParam("search"),
    category: getParam("category"),
    city: getParam("city"),
    listingType: getParam("listingType"),
    minPrice: getParam("minPrice") ? Number(getParam("minPrice")) : undefined,
    maxPrice: getParam("maxPrice") ? Number(getParam("maxPrice")) : undefined,
    bhk: getParam("bhk"),
    minArea: getParam("minArea") ? Number(getParam("minArea")) : undefined,
    maxArea: getParam("maxArea") ? Number(getParam("maxArea")) : undefined,
    constructionStatus: getParam("constructionStatus"),
    featuredOnly: getParam("featured") === "1",
    newestOnly: getParam("newest") === "1",
    publishedOnly: true,
    sortBy: (getParam("sortBy") as "newest" | "price_asc" | "price_desc" | "popular") || "newest",
  });

  const facets = getPropertyFacets();

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FAF8F5]" />}>
      <CatalogueClient
        initialItems={initial.items}
        initialTotal={initial.total}
        cities={facets.cities}
      />
    </Suspense>
  );
}
