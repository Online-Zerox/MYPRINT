import Link from "next/link";
import BrandLockup from "@/components/landing/BrandLockup";
import { BRAND_NAME } from "@/config/brand.config";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata(
  `Register your print shop | ${BRAND_NAME}`,
  `Join ${BRAND_NAME} to meet local customers and manage print orders online.`,
  "/shop-owner/register"
);

export default function ShopOwnerRegistrationPage() {
  return (
    <main className="min-h-screen bg-brand-ice px-4 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <header className="mb-10 flex items-center justify-between">
          <Link href="/" aria-label={`${BRAND_NAME} home`}><BrandLockup /></Link>
          <Link href="/" className="text-sm font-semibold text-brand-blue hover:underline">Back to home</Link>
        </header>
        <section className="rounded-[24px] border border-white bg-white p-6 shadow-soft sm:p-10">
          <p className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-brand-violet">For local print shops</p>
          <h1 className="m-0 font-display text-3xl font-bold tracking-[-.04em] text-brand-navy sm:text-4xl">
            Register your shop with {BRAND_NAME}
          </h1>
          <p className="mb-0 mt-4 text-sm leading-7 text-slate-600 sm:text-base">
            Meet more customers in your neighborhood and manage incoming print orders in one place.
          </p>
          <Link
            href="/?view=shop"
            className="mt-7 inline-flex min-h-12 items-center justify-center rounded-xl bg-brand-coral px-5 py-3 text-sm font-bold text-brand-navy transition hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
          >
            Continue to shop registration
          </Link>
        </section>
      </div>
    </main>
  );
}
