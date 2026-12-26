"use client";

import { ArrowRight, Store } from "lucide-react";
import Reveal from "@/components/landing/Reveal";
import { useLanguage } from "@/components/landing/LanguageContext";
import { BRAND_NAME } from "@/config/brand.config";

export default function ShopOwnerCTA({ onRegister }) {
  const { language } = useLanguage();
  const tamil = language === "ta";

  return (
    <section className="bg-white px-4 py-16 sm:px-7 sm:py-20 lg:px-10">
      <Reveal className="mx-auto max-w-[1180px]">
        <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-brand-navy via-brand-blue to-brand-violet px-6 py-10 text-white shadow-[0_24px_70px_rgba(15,21,53,.22)] sm:px-10 sm:py-12 lg:px-14">
          <div aria-hidden="true" className="absolute -right-10 -top-32 h-72 w-72 rounded-full border border-white/15" />
          <div aria-hidden="true" className="absolute -right-2 -top-24 h-56 w-56 rounded-full border border-white/15" />
          <div className="relative flex flex-col items-start justify-between gap-7 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <span className="mb-4 inline-grid h-11 w-11 place-items-center rounded-2xl bg-white/15"><Store size={22} aria-hidden="true" /></span>
              <p className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-white/70">{tamil ? "உள்ளூர் அச்சகங்களுக்கு" : "For local print shops"}</p>
              <h2 className="m-0 font-display text-2xl font-bold tracking-[-.04em] sm:text-3xl">{tamil ? "உங்கள் அச்சகத்தை வளர்த்திடுங்கள்" : `Grow your print shop with ${BRAND_NAME}`}</h2>
              <p className="mb-0 mt-3 max-w-xl text-sm leading-7 text-white/80">
                {tamil ? "உங்கள் பகுதியில் உள்ள வாடிக்கையாளர்களைச் சந்தித்து, ஆர்டர்களை ஒரே இடத்தில் நிர்வகியுங்கள்." : "Meet more customers in your neighborhood and manage incoming print orders in one place."}
              </p>
            </div>
            <button type="button" onClick={onRegister} className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-brand-blue shadow-lg transition hover:-translate-y-0.5 hover:bg-brand-ice">
              {tamil ? "கடையைப் பதிவு செய்" : "Register your shop"} <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
