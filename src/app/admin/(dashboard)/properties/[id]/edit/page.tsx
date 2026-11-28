import { notFound } from "next/navigation";
import { PropertyForm } from "@/components/admin/PropertyForm";
import { getPropertyBySlugOrId } from "@/lib/repositories/propertiesRepo";

export const dynamic = "force-dynamic";

export default async function EditPropertyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const property = getPropertyBySlugOrId(id, { includeUnpublished: true });
  if (!property) {
    notFound();
  }
  return <PropertyForm mode="edit" initialProperty={property} />;
}
