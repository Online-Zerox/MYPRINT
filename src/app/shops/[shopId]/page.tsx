import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BrandLockup from "@/components/landing/BrandLockup";
import { BRAND_NAME } from "@/config/brand.config";
import { getApprovedShop } from "@/lib/public-shop";
import { createPageMetadata } from "@/lib/metadata";

type ShopPageProps = {
  params: Promise<{ shopId: string }>;
};

export async function generateMetadata({ params }: ShopPageProps): Promise<Metadata> {
  const { shopId } = await params;
  const shop = await getApprovedShop(shopId);

  if (!shop) {
    return createPageMetadata(
      `Print shop not found | ${BRAND_NAME}`,
      `This print shop is not currently available on ${BRAND_NAME}.`,
      `/shops/${encodeURIComponent(shopId)}`
    );
  }

  return createPageMetadata(
    `${shop.name} | ${BRAND_NAME}`,
    `View services and pickup information for ${shop.name} in ${shop.city}.`,
    `/shops/${encodeURIComponent(shop.id)}`
  );
}

export default async function ShopProfilePage({ params }: ShopPageProps) {
  const { shopId } = await params;
  const shop = await getApprovedShop(shopId);
  if (!shop) notFound();

  return (
    <main className="min-h-screen bg-brand-ice px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <header className="mb-8 flex items-center justify-between">
          <Link href="/" aria-label={`${BRAND_NAME} home`}><BrandLockup /></Link>
          <Link href="/shops" className="text-sm font-semibold text-brand-blue hover:underline">All nearby shops</Link>
        </header>
        <article className="rounded-[24px] border border-white bg-white p-6 shadow-soft sm:p-10">
          <p className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-brand-violet">Verified local print shop</p>
          <h1 className="m-0 font-display text-3xl font-bold tracking-[-.04em] text-brand-navy sm:text-4xl">{shop.name}</h1>
          <p className="mb-0 mt-3 text-sm leading-7 text-slate-600 sm:text-base">
            {[shop.college_name, shop.address, shop.city].filter(Boolean).join(" · ")}
          </p>
          <p className="mb-0 mt-5 text-sm font-semibold text-brand-navy">
            {shop.is_open ? "Currently accepting nearby print enquiries" : "Check availability with the shop"}
          </p>
          <p className="mb-0 mt-2 text-sm text-slate-600">Typical preparation time: about {shop.ready_in_minutes} minutes.</p>
          {shop.services?.length ? (
            <div className="mt-6 flex flex-wrap gap-2">
              {shop.services.map((service) => (
                <span key={service} className="rounded-full bg-brand-ice px-3 py-1.5 text-xs font-medium text-slate-600">{service}</span>
              ))}
            </div>
          ) : null}
          <Link
            href="/shops"
            className="mt-8 inline-flex min-h-12 items-center justify-center rounded-xl bg-brand-coral px-5 py-3 text-sm font-bold text-brand-navy transition hover:brightness-95"
          >
            Find nearby shops
          </Link>
        </article>
      </div>
    </main>
  );
}
