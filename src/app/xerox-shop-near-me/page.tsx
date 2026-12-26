import type { Metadata } from "next";
import Link from "next/link";
import BrandLockup from "@/components/landing/BrandLockup";
import LocalShopResults from "@/components/shops/LocalShopResults";
import { BRAND_NAME } from "@/config/brand.config";
import { createPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = createPageMetadata(
  `Xerox shop near me | ${BRAND_NAME}`,
  `Find nearby Xerox, photocopy, colour printing, binding, and lamination shops on ${BRAND_NAME}.`,
  "/xerox-shop-near-me"
);

export default function XeroxNearMePage() {
  return (
    <main className="min-h-screen bg-[#f7f8fc]">
      <header className="border-b border-[#e7eaf0] bg-white px-4 py-4 sm:px-6">
        <div className="shell flex items-center justify-between">
          <Link href="/" aria-label={`${BRAND_NAME} home`}><BrandLockup /></Link>
          <Link href="/shops" className="text-sm font-semibold text-brand-blue hover:underline">Nearby shops</Link>
        </div>
      </header>
      <LocalShopResults />
    </main>
  );
}
