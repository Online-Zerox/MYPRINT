"use client";

import { Quote } from "lucide-react";
import Reveal from "@/components/landing/Reveal";
import SectionHeading from "@/components/landing/SectionHeading";
import { useLanguage } from "@/components/landing/LanguageContext";

export default function Testimonials() {
  const { language } = useLanguage();
  const tamil = language === "ta";

  return (
    <section className="bg-white px-4 py-16 sm:px-7 sm:py-20 lg:px-10">
      <div className="mx-auto max-w-[1000px]">
        <Reveal>
          <SectionHeading
            eyebrow={tamil ? "சமூகத்துடன் இணைந்து" : "Made for everyday print runs"}
            title={tamil ? "உங்கள் அனுபவம் அடுத்ததாக இருக்கலாம்" : "Your story could be next"}
            description={tamil ? "எங்கள் வாடிக்கையாளர் கதைகள் விரைவில்." : "We’re just getting started. Customer stories will appear here soon."}
          />
        </Reveal>
        <Reveal delay={0.1}>
          <div className="mx-auto max-w-2xl rounded-[24px] border border-[#e7eaf3] bg-brand-ice/75 p-7 text-center shadow-card sm:p-10">
            <span className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-white text-brand-violet shadow-sm"><Quote size={22} aria-hidden="true" /></span>
            <p className="m-0 font-display text-lg font-semibold leading-8 text-brand-navy sm:text-xl">
              {tamil ? "உங்கள் அடுத்த அச்சு அனுபவத்தை எங்களுடன் பகிருங்கள்." : "Skip the queue, collect with confidence, and help shape what we build next."}
            </p>
            <span className="mt-5 inline-block rounded-full bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#69708e]">
              {tamil ? "வாடிக்கையாளர் கதைகள் விரைவில்" : "Customer stories coming soon"}
            </span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
