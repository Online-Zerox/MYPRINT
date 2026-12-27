import type { Metadata } from "next";
import { Inter, Noto_Sans_Tamil, Outfit } from "next/font/google";
import "./globals.css";
import { LocationProvider } from "@/components/shops/LocationContext";
import { LanguageProvider } from "@/components/landing/LanguageContext";
import RevealObserver from "@/components/landing/RevealObserver";
import { BRAND_COLORS, BRAND_NAME } from "@/config/brand.config";
import { createPageMetadata } from "@/lib/metadata";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit", display: "swap" });
const tamil = Noto_Sans_Tamil({ subsets: ["tamil"], variable: "--font-tamil", display: "swap", preload: false });

const pageTitle = `${BRAND_NAME} | Online Xerox and Printing Near You`;
const pageDescription = `${BRAND_NAME} connects you with nearby print shops. Upload documents, choose print options, pay, and pick them up when ready.`;

export const metadata: Metadata = createPageMetadata(pageTitle, pageDescription, "/");

const brandStyle: React.CSSProperties & Record<`--brand-${keyof typeof BRAND_COLORS}`, string> = {
  "--brand-navy": BRAND_COLORS.navy,
  "--brand-blue": BRAND_COLORS.blue,
  "--brand-violet": BRAND_COLORS.violet,
  "--brand-ice": BRAND_COLORS.ice,
  "--brand-coral": BRAND_COLORS.coral,
  "--brand-success": BRAND_COLORS.success
};

export default function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" style={brandStyle}>
      <body className={`${inter.variable} ${outfit.variable} ${tamil.variable}`}>
        <LanguageProvider>
          <LocationProvider>
            {children}
            <RevealObserver />
          </LocationProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
