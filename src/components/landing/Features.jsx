"use client";

import { CreditCard, ShieldCheck, TimerReset, WalletCards } from "lucide-react";
import Reveal from "@/components/landing/Reveal";
import SectionHeading from "@/components/landing/SectionHeading";
import { useLanguage } from "@/components/landing/LanguageContext";
import { BRAND_NAME } from "@/config/brand.config";

const features = [
  { icon: TimerReset, title: "No counter queues", body: "Send your files before you arrive and spend less time waiting.", tamilTitle: "வரிசை இல்லை", tamilBody: "நீங்கள் வருவதற்கு முன்பே கோப்புகளை அனுப்புங்கள்." },
  { icon: WalletCards, title: "Transparent pricing", body: "Review print options and the full price before you pay.", tamilTitle: "வெளிப்படையான விலை", tamilBody: "பணம் செலுத்தும் முன் முழு விலையையும் பாருங்கள்." },
  { icon: CreditCard, title: "Easy online payment", body: "Pay securely through supported UPI and online methods.", tamilTitle: "எளிய ஆன்லைன் கட்டணம்", tamilBody: "UPI மற்றும் பிற ஆதரிக்கப்படும் முறைகளில் பாதுகாப்பாகச் செலுத்துங்கள்." },
  { icon: ShieldCheck, title: "Private by design", body: "Your files stay private and are removed after pickup.", tamilTitle: "தனியுரிமைக்கு முன்னுரிமை", tamilBody: "உங்கள் கோப்புகள் தனிப்பட்டவை; பெற்ற பிறகு நீக்கப்படும்." }
];

export default function Features() {
  const { language } = useLanguage();
  const tamil = language === "ta";

  return (
    <section className="relative overflow-hidden bg-brand-ice px-4 py-16 sm:px-7 sm:py-20 lg:px-10 lg:py-24">
      <div aria-hidden="true" className="absolute -left-36 top-12 h-72 w-72 rounded-full bg-brand-violet/10 blur-3xl" />
      <div className="relative mx-auto max-w-[1180px]">
        <Reveal>
          <SectionHeading
            eyebrow={tamil ? "நிம்மதியான அச்சு" : `Why choose ${BRAND_NAME}`}
            title={tamil ? "நகல் எடுப்பது இப்போது எளிது" : "A better way to get things printed"}
            description={tamil ? "உங்கள் நேரத்தையும் கோப்புகளையும் மதிக்கும் அனுபவம்." : "A thoughtful print experience that respects your time and your files."}
          />
        </Reveal>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, body, tamilTitle, tamilBody }, index) => (
            <Reveal key={title} delay={index * 0.06}>
              <article className="group h-full rounded-[24px] border border-white/80 bg-white/85 p-6 shadow-card backdrop-blur transition duration-300 hover:-translate-y-1 hover:shadow-soft">
                <span className="mb-6 grid h-12 w-12 place-items-center rounded-2xl bg-[#eafaf1] text-[#15804a]">
                  <Icon size={22} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <h3 className="m-0 font-display text-base font-semibold text-brand-navy">{tamil ? tamilTitle : title}</h3>
                <p className="mb-0 mt-2 text-sm leading-6 text-slate-500">{tamil ? tamilBody : body}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
