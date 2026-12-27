"use client";

import { CheckCircle2, Clock3, ShieldCheck, WalletCards } from "lucide-react";
import Reveal from "@/components/landing/Reveal";
import { useLanguage } from "@/components/landing/LanguageContext";

const trustPoints = [
  { icon: Clock3, en: "No queues", ta: "வரிசை இல்லை" },
  { icon: WalletCards, en: "Pay by UPI", ta: "UPI மூலம் செலுத்துங்கள்" },
  { icon: ShieldCheck, en: "Files auto-deleted", ta: "கோப்புகள் தானாக நீக்கப்படும்" },
  { icon: CheckCircle2, en: "Verified local shops", ta: "சரிபார்க்கப்பட்ட உள்ளூர் கடைகள்" }
];

export default function TrustStrip() {
  const { language } = useLanguage();
  const tamil = language === "ta";

  return (
    <section aria-label={tamil ? "சேவை அம்சங்கள்" : "Service benefits"} className="border-y border-[#e9ecf7] bg-white px-4 py-5 sm:px-7 lg:px-10">
      <Reveal className="mx-auto grid max-w-[1180px] grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6">
        {trustPoints.map(({ icon: Icon, en, ta }) => (
          <div key={en} className="flex items-center justify-center gap-2.5 text-center text-xs font-semibold text-brand-navy sm:text-sm">
            <Icon className="shrink-0 text-brand-violet" size={17} aria-hidden="true" />
            <span>{tamil ? ta : en}</span>
          </div>
        ))}
      </Reveal>
    </section>
  );
}
