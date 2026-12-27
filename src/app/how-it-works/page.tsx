import Link from "next/link";
import HowItWorks from "@/components/HowItWorks";
import BrandLockup from "@/components/landing/BrandLockup";
import { BRAND_NAME } from "@/config/brand.config";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata(
  `How it works | ${BRAND_NAME}`,
  `Learn how to find a print shop, upload files, customise your order, and pick it up with ${BRAND_NAME}.`,
  "/how-it-works"
);

export default function HowItWorksPage() {
  return (
    <main className="min-h-screen bg-brand-ice">
      <header className="border-b border-[#e7eaf0] bg-white px-4 py-4 sm:px-6">
        <div className="shell flex items-center justify-between">
          <Link href="/" aria-label={`${BRAND_NAME} home`}><BrandLockup /></Link>
          <Link href="/" className="text-sm font-semibold text-brand-blue hover:underline">Back to home</Link>
        </div>
      </header>
      <HowItWorks />
    </main>
  );
}
