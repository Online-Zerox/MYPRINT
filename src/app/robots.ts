import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  const isProduction = process.env.VERCEL_ENV
    ? process.env.VERCEL_ENV === "production"
    : process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_DEMO_MODE === "false";

  if (!isProduction) {
    return {
      rules: { userAgent: "*", disallow: "/" },
      sitemap: new URL("/sitemap.xml", siteUrl).toString()
    };
  }

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/login",
        "/dashboard",
        "/checkout",
        "/orders/",
        "/admin",
        "/shop-owner/dashboard"
      ]
    },
    sitemap: new URL("/sitemap.xml", siteUrl).toString()
  };
}
