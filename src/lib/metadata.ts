import type { Metadata } from "next";
import { BRAND_NAME } from "@/config/brand.config";
import { getSiteUrl } from "@/lib/site-url";

export function createPageMetadata(
  title: string,
  description: string,
  path: string
): Metadata {
  const siteUrl = getSiteUrl();
  const absoluteUrl = new URL(path, siteUrl).toString();

  return {
    metadataBase: siteUrl,
    title,
    description,
    alternates: { canonical: absoluteUrl },
    openGraph: {
      title,
      description,
      siteName: BRAND_NAME,
      type: "website",
      locale: "en_US",
      url: absoluteUrl
    },
    twitter: {
      card: "summary",
      title,
      description
    },
    other: {
      "twitter:url": absoluteUrl
    }
  };
}
