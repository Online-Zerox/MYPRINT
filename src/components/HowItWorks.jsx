"use client";

import {
  FileText,
  FileType,
  MapPin,
  Palette,
  Printer,
  RotateCw,
  ShoppingCart,
  SlidersHorizontal,
  Upload
} from "lucide-react";
import Reveal from "@/components/landing/Reveal";
import SectionHeading from "@/components/landing/SectionHeading";
import { useLanguage } from "@/components/landing/LanguageContext";

const steps = [
  { icon: MapPin, title: "Find a shop", ta: "கடையைத் தேடு", description: "Search print shops by location or college", descriptionTa: "இடம் அல்லது கல்லூரி மூலம் அச்சகங்களைத் தேடுங்கள்" },
  { icon: Upload, title: "Upload files", ta: "கோப்புகளைப் பதிவேற்று", description: "Upload one or many files to print", descriptionTa: "ஒன்று அல்லது பல கோப்புகளைப் பதிவேற்றுங்கள்" },
  { icon: SlidersHorizontal, title: "Customise", ta: "விருப்பங்களைத் தேர்வு", description: "Choose print settings that suit you", descriptionTa: "உங்களுக்கு ஏற்ற அச்சு அமைப்புகளைத் தேர்ந்தெடுங்கள்" },
  { icon: ShoppingCart, title: "Pay & pick up", ta: "செலுத்திப் பெற்றுக்கொள்", description: "Pay online and collect with your pickup code", descriptionTa: "ஆன்லைனில் செலுத்தி குறியீட்டுடன் பெற்றுக்கொள்ளுங்கள்" }
];

const customisationOptions = [
  { icon: FileType, title: "Any file type", ta: "எந்தக் கோப்பு வகையும்", description: "PDF, DOCX, PPT, JPG and PNG", descriptionTa: "PDF, DOCX, PPT, JPG மற்றும் PNG" },
  { icon: Palette, title: "B&W or colour", ta: "கருப்பு வெள்ளை அல்லது வண்ணம்", description: "Choose the finish that works for you", descriptionTa: "உங்களுக்கு ஏற்ற அச்சு வகையைத் தேர்ந்தெடுங்கள்" },
  { icon: FileText, title: "Paper size", ta: "காகித அளவு", description: "Choose A4 or A3 where available", descriptionTa: "கிடைக்கும் இடங்களில் A4 அல்லது A3 தேர்வு" },
  { icon: RotateCw, title: "Sides & orientation", ta: "பக்கங்கள் & திசை", description: "Single or double-sided printing", descriptionTa: "ஒரு பக்கம் அல்லது இரு பக்க அச்சு" },
  { icon: Printer, title: "Binding & stapling", ta: "பைண்டிங் & ஸ்டேபிளிங்", description: "Finishing options vary by shop", descriptionTa: "முடிப்பு சேவைகள் கடைக்கு ஏற்ப மாறும்" },
  { icon: FileText, title: "Lamination", ta: "லாமினேஷன்", description: "Protect and finish your pages", descriptionTa: "பக்கங்களைப் பாதுகாத்து அழகுபடுத்துங்கள்" },
  { icon: ShoppingCart, title: "Number of copies", ta: "பிரதிகளின் எண்ணிக்கை", description: "Print just the copies you need", descriptionTa: "தேவையான பிரதிகளின் எண்ணிக்கையைத் தேர்ந்தெடுங்கள்" },
  { icon: SlidersHorizontal, title: "Page range", ta: "பக்க வரம்பு", description: "Select pages or print the full file", descriptionTa: "குறிப்பிட்ட பக்கங்கள் அல்லது முழுக் கோப்பை அச்சிடுங்கள்" }
];

function OptionCards({ items, tamil }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map(({ icon: Icon, title, ta, description, descriptionTa }, index) => (
        <Reveal key={title} delay={index * 0.045}>
          <article className="group h-full rounded-[24px] border border-white/80 bg-white/85 p-6 text-center shadow-card backdrop-blur transition duration-300 hover:-translate-y-1 hover:shadow-soft">
            <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-brand-ice text-brand-violet shadow-[0_8px_24px_rgba(15,21,53,.08)] transition group-hover:bg-brand-blue group-hover:text-white">
              <Icon size={25} strokeWidth={1.8} aria-hidden="true" />
            </div>
            <h3 className="mb-2 font-display text-base font-semibold tracking-[-0.02em] text-brand-navy">{tamil ? ta : title}</h3>
            <p className="m-0 text-sm leading-6 text-slate-500">{tamil ? descriptionTa : description}</p>
          </article>
        </Reveal>
      ))}
    </div>
  );
}

export default function HowItWorks() {
  const { language } = useLanguage();
  const tamil = language === "ta";

  return (
    <section id="how-it-works" className="bg-brand-ice px-4 py-16 sm:px-7 sm:py-20 lg:px-10 lg:py-24">
      <div className="mx-auto max-w-[1180px]">
        <Reveal>
          <SectionHeading
            eyebrow={tamil ? "எளிய அச்சு அனுபவம்" : "Simple, convenient printing"}
            title={tamil ? "அச்சிடுவது எப்படி?" : "How it works"}
            description={tamil ? "பதிவேற்றம் முதல் பெற்றுக்கொள்வது வரை, எளிமையாக." : "Four simple steps from finding a shop to picking up your prints."}
          />
        </Reveal>
        <div className="mb-14 sm:mb-16">
          <h3 className="mb-5 font-display text-lg font-semibold text-brand-navy sm:mb-6 sm:text-xl">{tamil ? "நான்கு எளிய படிகள்" : "Four easy steps"}</h3>
          <OptionCards items={steps} tamil={tamil} />
        </div>
        <div>
          <h3 className="mb-5 font-display text-lg font-semibold text-brand-navy sm:mb-6 sm:text-xl">{tamil ? "உங்கள் அச்சு விருப்பங்கள்" : "Customisation options"}</h3>
          <OptionCards items={customisationOptions} tamil={tamil} />
        </div>
        <div className="mt-10 text-center sm:mt-12">
          <a href="/#upload" className="button-gradient inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-brand-navy shadow-[0_8px_24px_rgba(255,122,89,.3)] transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue">
            {tamil ? "அச்சிடத் தொடங்கு" : "Start printing"} <Printer size={17} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
