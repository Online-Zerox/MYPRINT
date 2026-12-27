import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BrandLockup from "@/components/landing/BrandLockup";
import { BRAND_NAME } from "@/config/brand.config";
import { createPageMetadata } from "@/lib/metadata";
import { demoShops } from "@/lib/shops";
import { createAdminClient } from "@/lib/supabase/server";

type Props = { params: Promise<{ city: string }> };

function cityLabel(slug: string) {
  return slug.split("-").filter(Boolean).map((part) => part[0]?.toLocaleUpperCase() + part.slice(1)).join(" ");
}

async function getRegisteredCityShops(city: string) {
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "false") {
    if (city.toLocaleLowerCase() !== "bengaluru") return [];
    return demoShops.map((shop) => ({
      id: shop.id,
      name: shop.name,
      address: shop.area,
      city: "Bengaluru",
      latitude: shop.latitude,
      longitude: shop.longitude,
      phone: null,
      services: shop.services ?? [],
      bwPrice: shop.bw
    }));
  }

  const { data, error } = await createAdminClient()
    .from("shops")
    .select("id, name, address, city, latitude, longitude, phone, services, shop_prices(bw_per_page)")
    .eq("status", "approved")
    .ilike("city", city)
    .order("name")
    .limit(100);
  if (error) throw new Error(`Could not load approved shops for ${city}: ${error.message}`);
  return (data ?? []).map((shop) => {
    const prices = Array.isArray(shop.shop_prices) ? shop.shop_prices[0] : shop.shop_prices;
    return {
      id: shop.id,
      name: shop.name,
      address: shop.address,
      city: shop.city,
      latitude: shop.latitude === null ? null : Number(shop.latitude),
      longitude: shop.longitude === null ? null : Number(shop.longitude),
      phone: shop.phone,
      services: shop.services ?? [],
      bwPrice: Number(prices?.bw_per_page ?? 0)
    };
  });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city: citySlug } = await params;
  const city = cityLabel(decodeURIComponent(citySlug));
  return createPageMetadata(
    `Photocopy and Xerox shops in ${city} | ${BRAND_NAME}`,
    `Find approved ${BRAND_NAME} Xerox, photocopy, and print shops in ${city}. Compare services and order prints online.`,
    `/photocopy-shops/${encodeURIComponent(citySlug)}`
  );
}

export default async function PhotocopyCityPage({ params }: Props) {
  const { city: citySlug } = await params;
  const city = cityLabel(decodeURIComponent(citySlug));
  if (!city) notFound();
  const shops = await getRegisteredCityShops(city);
  const localBusinesses = shops.map((shop) => ({
    "@type": "LocalBusiness",
    name: shop.name,
    address: { "@type": "PostalAddress", streetAddress: shop.address, addressLocality: city, addressCountry: "IN" },
    ...(Number.isFinite(shop.latitude) && Number.isFinite(shop.longitude)
      ? { geo: { "@type": "GeoCoordinates", latitude: shop.latitude, longitude: shop.longitude } }
      : {}),
    ...(shop.phone ? { telephone: shop.phone } : {}),
    ...(shop.bwPrice ? { priceRange: `B&W printing from ₹${shop.bwPrice}/page` } : {}),
    makesOffer: shop.services.map((service: string) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: service } }))
  }));
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      ...localBusinesses,
      {
        "@type": "ItemList",
        name: `Zerox print shops in ${city}`,
        itemListElement: shops.map((shop, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: shop.name,
          url: `/shops/${encodeURIComponent(shop.id)}`
        }))
      }
    ]
  };

  return (
    <main className="min-h-screen bg-[#f7f8fc]">
      <header className="border-b border-[#e7eaf0] bg-white px-4 py-4 sm:px-6">
        <div className="shell flex items-center justify-between">
          <Link href="/" aria-label={`${BRAND_NAME} home`}><BrandLockup /></Link>
          <Link href="/shops" className="text-sm font-semibold text-brand-blue hover:underline">Find shops near me</Link>
        </div>
      </header>
      <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
        <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-brand-violet">Local Zerox shops</p>
        <h1 className="m-0 text-3xl font-extrabold text-brand-navy">Photocopy and Xerox shops in {city}</h1>
        <p className="mt-3 max-w-2xl text-slate-600">Browse approved Zerox print shops in {city}. Select a shop to start an order, or search for nearby print services.</p>
        {shops.length ? (
          <ul className="mt-7 space-y-3">
            {shops.map((shop) => (
              <li key={shop.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="m-0 text-lg font-bold text-brand-navy">{shop.name}</h2>
                <p className="mb-0 mt-1 text-sm text-slate-600">{shop.address}, {shop.city}</p>
                <p className="mb-0 mt-2 text-xs text-slate-500">{shop.services.join(" · ")}</p>
                {shop.bwPrice > 0 && <p className="mb-0 mt-2 text-sm text-slate-700">B&amp;W from ₹{shop.bwPrice}/page</p>}
                <Link href="/shops" className="mt-3 inline-block text-sm font-bold text-brand-blue hover:underline">See shop and order</Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-7 rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-slate-600">No approved Zerox shops are listed in {city} yet. Explore nearby shops or invite a local print shop.</p>
        )}
        <Link href="/shops" className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-brand-blue px-4 py-2 text-sm font-bold text-white">Search nearby shops</Link>
      </section>
    </main>
  );
}
