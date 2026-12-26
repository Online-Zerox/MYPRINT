import Link from "next/link";
import FAQ from "@/components/FAQ";
import { BRAND_NAME } from "@/config/brand.config";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata(
  `FAQs | ${BRAND_NAME}`,
  `Find answers about uploading, printing, payment, pickup, and document privacy on ${BRAND_NAME}.`,
  "/faq"
);

export default function FAQPage() {
  return (
    <main className="min-h-screen bg-white">
      <header className="border-b border-[#e7e7ed] px-4 py-4 sm:px-6">
        <div className="mx-auto max-w-[900px]">
          <Link href="/" className="text-sm font-bold text-brand-blue hover:underline">
            ← Back to {BRAND_NAME}
          </Link>
        </div>
      </header>
      <FAQ />
    </main>
  );
}
