import Link from "next/link";
import { BRAND_NAME } from "@/config/brand.config";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata(
  `Terms of service | ${BRAND_NAME}`,
  `The current basics for placing and collecting a print order with ${BRAND_NAME}.`,
  "/terms"
);

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-brand-ice px-4 py-12 sm:px-7">
      <article className="mx-auto max-w-3xl rounded-[24px] border border-white bg-white p-6 shadow-soft sm:p-10">
        <Link href="/" className="text-sm font-bold text-brand-blue hover:underline">← Back to {BRAND_NAME}</Link>
        <p className="mb-2 mt-8 text-xs font-bold uppercase tracking-[.16em] text-brand-violet">{BRAND_NAME} · Service</p>
        <h1 className="m-0 font-display text-3xl font-bold tracking-tight text-brand-navy">Terms of service</h1>
        <p className="mt-4 text-sm leading-7 text-slate-600">These plain-language terms describe the current print-order flow.</p>
        <div className="mt-8 space-y-6 text-sm leading-7 text-slate-600">
          <section><h2 className="font-display text-lg font-semibold text-brand-navy">Orders and pricing</h2><p>Check the selected shop, file details, print settings, and full price before paying. Shop availability, services, and ready times can vary. A ready time is an estimate from the shop.</p></section>
          <section><h2 className="font-display text-lg font-semibold text-brand-navy">Payment and pickup</h2><p>Orders are processed after payment confirmation. Show the pickup code to the shop to collect your print order. Keep the code private until collection.</p></section>
          <section><h2 className="font-display text-lg font-semibold text-brand-navy">Changes and support</h2><p>Self-service cancellation and changes are not currently available. If there is a problem with an order, contact <a className="font-semibold text-brand-blue underline" href="mailto:jgraju27@gmail.com">{BRAND_NAME} support</a> with your order details.</p></section>
        </div>
        <p className="mb-0 mt-8 border-t border-[#eef0f8] pt-5 text-xs text-slate-500">Last updated: December 2, 2026</p>
      </article>
    </main>
  );
}
