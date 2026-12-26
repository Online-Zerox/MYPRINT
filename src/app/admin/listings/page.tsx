import Link from "next/link";
import BrandLockup from "@/components/landing/BrandLockup";
import ImportedListingsAdmin from "@/components/admin/ImportedListingsAdmin";
import { BRAND_NAME } from "@/config/brand.config";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata(
  `Imported shop listings | ${BRAND_NAME}`,
  "Review imported shop listings, map pins, claims, and correction requests.",
  "/admin/listings"
);

export default function AdminListingsPage() {
  return (
    <main className="min-h-screen bg-[#f7f8fc] px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex items-center justify-between">
          <Link href="/" aria-label={`${BRAND_NAME} home`}><BrandLockup /></Link>
          <Link href="/" className="text-sm font-semibold text-brand-blue hover:underline">Back to home</Link>
        </header>
        <div className="mb-6">
          <p className="mb-1 text-xs font-bold uppercase tracking-[.16em] text-brand-violet">Platform admin</p>
          <h1 className="m-0 text-3xl font-extrabold tracking-[-.03em] text-brand-navy">Imported shop listings</h1>
          <p className="mb-0 mt-2 text-sm text-slate-600">Edit public details, place verified map pins, and review owner claims or listing requests.</p>
        </div>
        <ImportedListingsAdmin />
      </div>
    </main>
  );
}
