import Link from "next/link";
import LocalShopResults from "@/components/shops/LocalShopResults";
import BrandLockup from "@/components/landing/BrandLockup";
import { BRAND_NAME } from "@/config/brand.config";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata(
  `Find nearby print shops | ${BRAND_NAME}`,
  `Search and compare nearby photocopy and print shops on ${BRAND_NAME}.`,
  "/shops"
);

export default function ShopsPage() {
  return (
    <main className="min-h-screen bg-[#f7f8fc]">
      <header className="border-b border-[#e7eaf0] bg-white px-4 py-4 sm:px-6">
        <div className="shell flex items-center justify-between">
          <Link href="/" aria-label={`${BRAND_NAME} home`}><BrandLockup /></Link>
          <Link href="/" className="text-sm font-semibold text-brand-blue hover:underline">Back to home</Link>
        </div>
      </header>
      <LocalShopResults />
    </main>
  );
}
