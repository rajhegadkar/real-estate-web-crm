import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/components/providers/StoreProvider";
import { getSiteSettings } from "@/lib/repositories/settingsRepo";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains-mono",
});

export async function generateMetadata(): Promise<Metadata> {
  try {
    const settings = getSiteSettings();
    return {
      title: settings.seo_title,
      description: settings.seo_description,
    };
  } catch {
    return {
      title: "Royal Tech Properties Pvt. Ltd. | Punawale, Wakad & Pune Real Estate",
      description:
        "1, 2, 3 & 4 BHK flats, row houses, commercial office spaces, online rent agreements & property management in Punawale, Thergaon, Wakad & Pune.",
    };
  }
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let initialSettings = null;
  try {
    initialSettings = getSiteSettings();
  } catch {
    initialSettings = null;
  }

  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#FAF8F5] text-[#141416] antialiased">
        <StoreProvider initialSettings={initialSettings}>{children}</StoreProvider>
      </body>
    </html>
  );
}
