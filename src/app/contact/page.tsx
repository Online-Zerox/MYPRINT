import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { BRAND_NAME } from "@/config/brand.config";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata(
  `Contact support | ${BRAND_NAME}`,
  `Get in touch with ${BRAND_NAME} support about your printing order.`,
  "/contact"
);

export default function ContactPage() {
  return (
    <main className="min-h-screen bg-[#f7f7fb] px-4 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-xl">
        <Link href="/" className="text-sm font-bold text-brand-blue hover:underline">
          ← Back to {BRAND_NAME}
        </Link>
        <section className="mt-6 rounded-2xl border border-[#e7e7ed] bg-white p-6 shadow-sm sm:p-9">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-brand-violet">
            We’re here to help
          </p>
          <h1 className="mb-3 text-3xl font-extrabold tracking-[-0.04em] text-[#22213b]">
            Contact support
          </h1>
          <p className="mb-7 text-sm leading-6 text-[#74738a]">
            Include your order details when contacting us about a print order.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <a
              href="mailto:jgraju27@gmail.com"
              aria-label="Email support at jgraju27@gmail.com"
              className="flex min-h-14 items-center gap-3 rounded-xl border border-[#e7e7ed] p-4 font-semibold text-[#302d4e] transition-colors hover:bg-[#f7f7fb]"
            >
              <Mail size={19} className="text-brand-violet" aria-hidden="true" />
              jgraju27@gmail.com
            </a>
            <a
              href="tel:+919786061844"
              className="flex min-h-14 items-center gap-3 rounded-xl border border-[#e7e7ed] p-4 font-semibold text-[#302d4e] transition-colors hover:bg-[#f7f7fb]"
            >
              <Phone size={19} className="text-brand-violet" aria-hidden="true" />
              9786061844
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}
