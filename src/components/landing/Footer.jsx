"use client";

import Link from "next/link";
import { Instagram, Mail, MessageCircle } from "lucide-react";
import { useLanguage } from "@/components/landing/LanguageContext";
import BrandLockup from "@/components/landing/BrandLockup";
import { BRAND_NAME, SECONDARY_TAGLINE, TAGLINE } from "@/config/brand.config";

export default function Footer() {
  const { language, setLanguage } = useLanguage();
  const tamil = language === "ta";

  return (
    <footer className="bg-brand-navy px-4 pb-24 pt-12 text-white sm:px-7 sm:pb-12 lg:px-10">
      <div className="mx-auto max-w-[1180px]">
        <div className="grid gap-10 border-b border-white/10 pb-9 md:grid-cols-[1.4fr_.8fr_.8fr]">
          <div>
            <Link href="/" aria-label={`${BRAND_NAME} home`} className="inline-block rounded-xl">
              <BrandLockup dark />
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-6 text-white/65">{tamil ? "அருகிலுள்ள அச்சகங்களில் எளிதாக அச்சிட்டு பெற்றுக்கொள்ளுங்கள்." : `${TAGLINE} ${SECONDARY_TAGLINE}`}</p>
            <div className="mt-5 flex gap-2">
              <a href="mailto:jgraju27@gmail.com" aria-label={`Email ${BRAND_NAME} support`} className="grid h-10 w-10 place-items-center rounded-xl border border-white/15 text-white/75 transition hover:bg-white/10 hover:text-white"><Mail size={17} /></a>
              <a href="https://wa.me/919786061844" aria-label={`Message ${BRAND_NAME} support on WhatsApp`} className="grid h-10 w-10 place-items-center rounded-xl border border-white/15 text-white/75 transition hover:bg-white/10 hover:text-white"><MessageCircle size={17} /></a>
              <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 text-white/35"><Instagram size={17} /></span>
            </div>
          </div>
          <div>
            <h2 className="m-0 text-xs font-bold uppercase tracking-[.16em] text-white/50">{tamil ? "வழிசெலுத்தல்" : "Explore"}</h2>
            <ul className="mt-4 space-y-3 p-0 text-sm text-white/75">
              <li><a href="#how-it-works" className="hover:text-white">{tamil ? "எப்படி செயல்படுகிறது" : "How it works"}</a></li>
              <li><a href="#services" className="hover:text-white">{tamil ? "சேவைகள்" : "Services"}</a></li>
              <li><a href="#shops" className="hover:text-white">{tamil ? "அருகிலுள்ள கடைகள்" : "Nearby shops"}</a></li>
              <li><Link href="/faq" className="hover:text-white">FAQs</Link></li>
              <li><Link href="/contact" className="hover:text-white">{tamil ? "தொடர்பு" : "Contact"}</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="m-0 text-xs font-bold uppercase tracking-[.16em] text-white/50">{tamil ? "கொள்கைகள்" : "Policies"}</h2>
            <ul className="mt-4 space-y-3 p-0 text-sm text-white/75">
              <li><Link href="/privacy" className="hover:text-white">{tamil ? "தனியுரிமைக் கொள்கை" : "Privacy policy"}</Link></li>
              <li><Link href="/terms" className="hover:text-white">{tamil ? "சேவை விதிமுறைகள்" : "Terms of service"}</Link></li>
            </ul>
            <div className="mt-5 inline-flex items-center gap-1 rounded-full border border-white/15 p-1" role="group" aria-label="Choose language">
              <button type="button" aria-pressed={language === "en"} onClick={() => setLanguage("en")} className={`rounded-full px-3 py-1 text-xs font-bold ${language === "en" ? "bg-white text-brand-navy" : "text-white/70"}`}>EN</button>
              <button type="button" aria-pressed={language === "ta"} onClick={() => setLanguage("ta")} className={`rounded-full px-3 py-1 text-xs font-bold ${language === "ta" ? "bg-white text-brand-navy" : "text-white/70"}`}>தமிழ்</button>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-2 pt-5 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p className="m-0">© 2026 {BRAND_NAME}. {tamil ? "அனைத்து உரிமைகளும் பாதுகாக்கப்பட்டவை." : "All rights reserved."}</p>
          <p className="m-0">{tamil ? "உங்கள் அச்சு. உங்கள் நேரம்." : "Your print. Your time."}</p>
        </div>
      </div>
    </footer>
  );
}
