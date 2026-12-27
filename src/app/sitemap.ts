import type { MetadataRoute } from "next";
import { createAdminClient } from "@/lib/supabase/server";
import { demoShops } from "@/lib/shops";
import { getSiteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

const publicPaths = [
  "/",
  "/shops",
  "/xerox-shop-near-me",
  "/photocopy-shops/bengaluru",
  "/photocopy-shops/chennai",
  "/photocopy-shops/coimbatore",
  "/photocopy-shops/madurai",
  "/photocopy-shops/mumbai",
  "/photocopy-shops/delhi",
  "/faq",
  "/how-it-works",
  "/contact",
  "/privacy",
  "/terms",
  "/shop-owner/register"
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const generatedAt = new Date();
  let shopEntries: MetadataRoute.Sitemap = [];

  if (process.env.NEXT_PUBLIC_DEMO_MODE === "false") {
    const { data, error } = await createAdminClient()
      .from("shops")
      .select("id, updated_at, created_at")
      .eq("status", "approved");

    if (error) {
      throw new Error(`Could not load approved shops for sitemap: ${error.message}`);
    }

    shopEntries = (data ?? []).map((shop) => ({
      url: new URL(`/shops/${encodeURIComponent(shop.id)}`, siteUrl).toString(),
      lastModified: shop.updated_at
        ? new Date(shop.updated_at)
        : shop.created_at
          ? new Date(shop.created_at)
          : generatedAt,
      changeFrequency: "weekly",
      priority: 0.6
    }));
  } else {
    shopEntries = demoShops.map((shop) => ({
      url: new URL(`/shops/${encodeURIComponent(shop.id)}`, siteUrl).toString(),
      lastModified: generatedAt,
      changeFrequency: "weekly",
      priority: 0.6
    }));
  }

  const pageEntries: MetadataRoute.Sitemap = publicPaths.map((path) => ({
    url: new URL(path, siteUrl).toString(),
    lastModified: generatedAt,
    changeFrequency: "weekly",
    priority: path === "/" ? 1 : 0.6
  }));

  return [...pageEntries, ...shopEntries];
}
