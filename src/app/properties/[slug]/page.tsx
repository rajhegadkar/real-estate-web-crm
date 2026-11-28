import { notFound } from "next/navigation";
import { PropertyDetailsClient } from "@/components/property/PropertyDetailsClient";
import {
  getPropertyBySlugOrId,
  getSimilarProperties,
} from "@/lib/repositories/propertiesRepo";
import { getSiteSettings } from "@/lib/repositories/settingsRepo";

export const dynamic = "force-dynamic";

export default async function PropertyDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const property = getPropertyBySlugOrId(slug, {
    includeUnpublished: false,
    incrementView: true,
  });

  if (!property) {
    notFound();
  }

  const similar = getSimilarProperties(property, 3);
  const settings = getSiteSettings();

  return (
    <PropertyDetailsClient
      property={property}
      similarProperties={similar}
      initialSettings={settings}
    />
  );
}
