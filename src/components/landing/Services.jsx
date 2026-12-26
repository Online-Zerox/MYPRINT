"use client";

import { FileText, Layers3, Palette, Printer, ScanLine, Sparkles } from "lucide-react";
import Reveal from "@/components/landing/Reveal";
import SectionHeading from "@/components/landing/SectionHeading";
import { useLanguage } from "@/components/landing/LanguageContext";

const services = [
  { icon: ScanLine, en: "Xerox & photocopy", ta: "ஜெராக்ஸ் & நகல்", detail: "Fast, crisp everyday copies", detailTa: "தினசரி தேவைக்கு தெளிவான நகல்கள்" },
  { icon: Printer, en: "Black & white", ta: "கருப்பு வெள்ளை", detail: "Clear prints at a great price", detailTa: "சிக்கனமான விலையில் தெளிவான அச்சு" },
  { icon: Palette, en: "Colour printing", ta: "வண்ண அச்சு", detail: "Reports, slides, and more", detailTa: "அறிக்கைகள், விளக்கக்காட்சிகள் மற்றும் பல" },
  { icon: Layers3, en: "Binding", ta: "பைண்டிங்", detail: "Spiral and document finishing", detailTa: "ஸ்பைரல் பைண்டிங் மற்றும் ஆவண முடிப்பு" },
  { icon: Sparkles, en: "Lamination", ta: "லாமினேஷன்", detail: "Protect the pages that matter", detailTa: "முக்கியமான பக்கங்களைப் பாதுகாக்கவும்" },
  { icon: FileText, en: "A3 & project prints", ta: "A3 & திட்ட அச்சுகள்", detail: "Larger formats when you need them", detailTa: "தேவைக்கேற்ப பெரிய அளவு அச்சுகள்" }
];

export default function Services() {
  const { language } = useLanguage();
  const tamil = language === "ta";

  return (
    <section id="services" className="bg-white px-4 py-16 sm:px-7 sm:py-20 lg:px-10 lg:py-24">
      <div className="mx-auto max-w-[1180px]">
        <Reveal>
          <SectionHeading
            eyebrow={tamil ? "எளிய அச்சு சேவைகள்" : "Print, your way"}
            title={tamil ? "உங்களுக்குத் தேவையான சேவை" : "Everything you need, in one place"}
            description={tamil ? "அன்றாட நகலிலிருந்து திட்ட அச்சு வரை." : "From a quick copy to a polished project, find the service nearby."}
          />
        </Reveal>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {services.map(({ icon: Icon, en, ta, detail, detailTa }, index) => (
            <Reveal key={en} delay={index * 0.045}>
              <article className="group relative flex min-h-[150px] items-center gap-4 overflow-hidden rounded-[24px] border border-[#e9ebf3] bg-white/80 p-5 transition duration-300 hover:-translate-y-1 hover:border-[#d9d4ff] hover:bg-white hover:shadow-soft sm:p-6">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#f0edff] text-brand-violet transition duration-300 group-hover:scale-105 group-hover:bg-brand-blue group-hover:text-white">
                  <Icon size={24} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <div>
                  <h3 className="m-0 font-display text-base font-semibold text-brand-navy">{tamil ? ta : en}</h3>
                  <p className="mb-0 mt-1.5 text-sm leading-6 text-slate-500">{tamil ? detailTa : detail}</p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
