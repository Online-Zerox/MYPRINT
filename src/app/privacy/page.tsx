import Link from "next/link";
import { BRAND_NAME } from "@/config/brand.config";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata(
  `Privacy policy | ${BRAND_NAME}`,
  `How ${BRAND_NAME} handles uploaded print files and location preferences.`,
  "/privacy"
);

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-brand-ice px-4 py-12 sm:px-7">
      <article className="mx-auto max-w-3xl rounded-[24px] border border-white bg-white p-6 shadow-soft sm:p-10">
        <Link href="/" className="text-sm font-bold text-brand-blue hover:underline">← Back to {BRAND_NAME}</Link>
        <p className="mb-2 mt-8 text-xs font-bold uppercase tracking-[.16em] text-brand-violet">{BRAND_NAME} · Privacy</p>
        <h1 className="m-0 font-display text-3xl font-bold tracking-tight text-brand-navy">Privacy policy</h1>
        <p className="mt-4 text-sm leading-7 text-slate-600">{BRAND_NAME} uses the information needed to prepare, pay for, and fulfil your print order.</p>
        <div className="mt-8 space-y-6 text-sm leading-7 text-slate-600">
          <section><h2 className="font-display text-lg font-semibold text-brand-navy">Your print files</h2><p>Uploaded files are held in private storage and are made available to the shop handling your order. Files are automatically removed after pickup or within seven days if the order is not collected.</p></section>
          <section><h2 className="font-display text-lg font-semibold text-brand-navy">Location</h2><p>Your chosen location is stored in this browser to show nearby shops. You can change or clear it from the location control. Location is not needed to upload or place an order.</p></section>
          <section><h2 className="font-display text-lg font-semibold text-brand-navy">Payments and support</h2><p>Online payment is processed through the payment provider shown at checkout. For questions about an order or your information, contact <a className="font-semibold text-brand-blue underline" href="mailto:jgraju27@gmail.com">{BRAND_NAME} support</a>.</p></section>
        </div>
        <p className="mb-0 mt-8 border-t border-[#eef0f8] pt-5 text-xs text-slate-500">Last updated: December 2, 2026</p>
      </article>
    </main>
  );
}
