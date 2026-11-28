import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(amount: number, listingType: "Sale" | "Rent" = "Sale"): string {
  if (!Number.isFinite(amount) || amount <= 0) return "Price on Request";
  if (listingType === "Rent") {
    if (amount >= 100000) {
      return `₹${(amount / 100000).toFixed(2).replace(/\.00$/, "")} L/mo`;
    }
    return `₹${amount.toLocaleString("en-IN")}/mo`;
  }
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2).replace(/\.00$/, "")} Cr`;
  }
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2).replace(/\.00$/, "")} L`;
  }
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function normalizeWhatsAppDigits(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) {
    return `91${digits}`;
  }
  return digits;
}

export function buildPropertyWhatsAppMessage(params: {
  propertyName: string;
  propertyId: string;
  location: string;
  price: string;
  buyerName?: string | null;
}): string {
  const lines = [
    "Hello, I am interested in this property.",
    "",
    `Property Name: ${params.propertyName}`,
    `Property ID: ${params.propertyId}`,
    `Location: ${params.location}`,
    `Price: ${params.price}`,
    "",
    "Please share more details and arrange a site visit.",
  ];
  if (params.buyerName) {
    lines.push("", `Name: ${params.buyerName}`);
  }
  return lines.join("\n");
}

export function buildGeneralWhatsAppMessage(companyName: string, buyerName?: string | null): string {
  const lines = [
    `Hello ${companyName},`,
    "",
    "I would like to speak with an advisor regarding luxury properties and upcoming viewings.",
  ];
  if (buyerName) {
    lines.push("", `Name: ${buyerName}`);
  }
  return lines.join("\n");
}

export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  const digits = normalizeWhatsAppDigits(phoneNumber);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function parseJsonSafe<T>(value: unknown, fallback: T): T {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "object") return value as T;
  if (typeof value !== "string") return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function sanitizeCsvCell(val: unknown): string {
  const str = String(val ?? "");
  const escaped = str.replace(/"/g, '""');
  if (/^[=+\-@\t\r]/.test(escaped)) {
    return `"'${escaped}"`;
  }
  return `"${escaped}"`;
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
