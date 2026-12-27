"use client";

import LocationButton from "@/components/shops/LocationButton";
import { useLanguage } from "@/components/landing/LanguageContext";
import { useLocation } from "@/components/shops/LocationContext";
import BrandLockup from "@/components/landing/BrandLockup";
import { BRAND_NAME } from "@/config/brand.config";
import { LogIn } from "lucide-react";

export default function Header({ view, setView, signedIn, onLogin, onPrintNow, onOpenLocation }) {
  const { language, setLanguage } = useLanguage();
  const { areaName } = useLocation();
  const tamil = language === "ta";

  return (
    <header className="sticky top-0 z-40 border-b border-white/75 bg-white/80 shadow-[0_6px_30px_rgba(15,21,53,.05)] backdrop-blur-2xl">
      <div className="mx-auto flex h-[68px] max-w-[1320px] items-center justify-between gap-3 px-4 sm:px-7 lg:h-[76px] lg:px-10">
        <button type="button" onClick={() => setView("customer")} aria-label={`${BRAND_NAME} home`} className="shrink-0 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-blue">
          <BrandLockup />
        </button>

        <nav aria-label="Main navigation" className="hidden items-center gap-6 text-sm font-semibold text-slate-600 lg:flex">
          <a href="#how-it-works" className="transition-colors hover:text-brand-blue">{tamil ? "எப்படி செயல்படுகிறது" : "How it works"}</a>
          <a href="#services" className="transition-colors hover:text-brand-blue">{tamil ? "சேவைகள்" : "Services"}</a>
          <a href="#shops" className="transition-colors hover:text-brand-blue">{tamil ? "கடைகள்" : "Nearby shops"}</a>
          <button type="button" onClick={() => setView("shop")} className={`transition-colors hover:text-brand-blue ${view === "shop" ? "text-brand-blue" : ""}`}>
            {tamil ? "கடை உரிமையாளர்" : "For shop owners"}
          </button>
          <button type="button" onClick={() => setView("admin")} className={`transition-colors hover:text-brand-blue ${view === "admin" ? "text-brand-blue" : ""}`}>
            {tamil ? "நிர்வாகம்" : "Admin"}
          </button>
        </nav>

        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <LocationButton areaName={areaName || (tamil ? "இடத்தைத் தேர்வு" : "Set location")} onClick={onOpenLocation} />
          <div className="hidden items-center rounded-full border border-[#e5e8f4] bg-white p-1 sm:flex" role="group" aria-label="Choose language">
            <button type="button" aria-pressed={language === "en"} onClick={() => setLanguage("en")} className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${language === "en" ? "bg-brand-navy text-white" : "text-slate-500 hover:text-brand-blue"}`}>EN</button>
            <button type="button" aria-pressed={language === "ta"} onClick={() => setLanguage("ta")} className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${language === "ta" ? "bg-brand-navy text-white" : "text-slate-500 hover:text-brand-blue"}`}>தமிழ்</button>
          </div>
          <button type="button" onClick={() => setLanguage(tamil ? "en" : "ta")} className="rounded-lg px-1.5 py-2 text-[11px] font-bold text-brand-blue sm:hidden" aria-label={tamil ? "Switch to English" : "தமிழுக்கு மாற்று"}>
            {tamil ? "EN" : "தமிழ்"}
          </button>
          <button type="button" onClick={onLogin} className="hidden rounded-xl px-2 py-2 text-sm font-semibold text-brand-navy hover:bg-brand-ice sm:inline-flex">
            {signedIn ? (tamil ? "என் கணக்கு" : "My account") : (tamil ? "உள்நுழை" : "Login")}
          </button>
          <button type="button" onClick={onLogin} aria-label={signedIn ? "My account" : "Login"} className="grid h-9 w-8 place-items-center rounded-lg text-brand-navy hover:bg-brand-ice sm:hidden">
            <LogIn size={17} aria-hidden="true" />
          </button>
          <button type="button" onClick={onPrintNow} className="button-gradient inline-flex min-h-10 items-center justify-center rounded-xl px-3 text-xs font-bold text-brand-navy shadow-[0_8px_24px_rgba(255,122,89,.3)] transition hover:-translate-y-0.5 sm:px-4 sm:text-sm">
            {tamil ? "அச்சிடு" : "Print now"}
          </button>
        </div>
      </div>
    </header>
  );
}
