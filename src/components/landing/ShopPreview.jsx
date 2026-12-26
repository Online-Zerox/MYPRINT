"use client";

import { ArrowRight } from "lucide-react";
import ShopCard from "@/components/shops/ShopCard";
import Reveal from "@/components/landing/Reveal";
import SectionHeading from "@/components/landing/SectionHeading";
import { useLanguage } from "@/components/landing/LanguageContext";
import { demoShops } from "@/lib/shops";

export default function ShopPreview({ onSelectShop, interactive = true }) {
  const { language } = useLanguage();
  const tamil = language === "ta";

  return (
    <section className="bg-white px-4 py-16 sm:px-7 sm:py-20 lg:px-10 lg:py-24">
      <div className="mx-auto max-w-[1180px]">
        <Reveal>
          <SectionHeading
            eyebrow={tamil ? "அருகிலுள்ள நம்பகமான கடைகள்" : "Print local, pick up easy"}
            title={tamil ? "உள்ளூர் அச்சகங்களைச் சந்தியுங்கள்" : "A few local print partners"}
            description={tamil ? "இவை பெங்களூரு கொரமங்கலா பகுதியில் உள்ள மாதிரி கடைகள்." : "Sample shops around Koramangala, Bengaluru. Set your location to see shops near you."}
          />
        </Reveal>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {demoShops.slice(0, 3).map((shop, index) => (
            <Reveal key={shop.id} delay={index * 0.07}>
              <ShopCard shop={shop} onSelect={interactive ? onSelectShop : undefined} />
            </Reveal>
          ))}
        </div>
        <div className="mt-8 text-center">
          <a href="#shops" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#dfe3f0] bg-white px-5 py-3 text-sm font-bold text-brand-navy transition hover:-translate-y-0.5 hover:border-brand-violet hover:shadow-md">
            {tamil ? "எல்லா கடைகளையும் காண்க" : "Find shops near you"} <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
