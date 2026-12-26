"use client";

import { ArrowDown, Check, Clock3, FileText, MapPin, Printer, ShieldCheck, Sparkles, Upload } from "lucide-react";
import SearchBar from "@/components/shops/SearchBar";
import { useLanguage } from "@/components/landing/LanguageContext";
import { SECONDARY_TAGLINE, TAGLINE } from "@/config/brand.config";

export default function Hero({
  children,
  searchValue,
  onSearchChange,
  locationLabel,
  onOpenLocation,
  onUseCurrentLocation,
  locating,
  onSearch,
  estimatedPrice = 0,
  selectedShopName = "Nearby print shop"
}) {
  const { language } = useLanguage();
  const tamil = language === "ta";
  const hasLiveEstimate = Number.isFinite(estimatedPrice) && estimatedPrice > 0;
  const estimateText = hasLiveEstimate
    ? new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(estimatedPrice)
    : "₹48";

  return (
    <section className="relative isolate overflow-hidden bg-brand-ice">
      <div aria-hidden="true" className="hero-dot-grid pointer-events-none absolute inset-0 opacity-60" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-36 -top-32 h-[440px] w-[440px] rounded-full bg-brand-violet/15 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-40 bottom-[-200px] h-[380px] w-[380px] rounded-full bg-brand-blue/10 blur-3xl" />

      <div className="relative mx-auto grid grid-cols-1 max-w-[1320px] items-center gap-12 px-4 pb-14 pt-12 sm:px-7 sm:pb-16 sm:pt-16 lg:grid-cols-[.94fr_1.06fr] lg:gap-16 lg:px-10 lg:pb-20 lg:pt-20">
        <div className="hero-enter relative z-10 min-w-0">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#e4e6f4] bg-white/80 px-3.5 py-2 text-[11px] font-bold uppercase tracking-[.13em] text-brand-blue shadow-sm">
            <Sparkles size={14} aria-hidden="true" />
            {tamil ? "உள்ளூர் அச்சு, எளிதாக" : "Local printing, made simple"}
          </div>
          <h1 className="max-w-[660px] font-display text-[2.8rem] font-bold leading-[1.03] tracking-[-.065em] text-brand-navy sm:text-6xl lg:text-[4.5rem]">
            {tamil ? <>வரிசையின்றி<br /><span className="bg-gradient-to-r from-brand-blue to-brand-violet bg-clip-text text-transparent">அச்சிடுங்கள்.</span></> : SECONDARY_TAGLINE}
          </h1>
          <p className="mb-0 mt-6 text-lg font-bold tracking-tight text-brand-navy sm:text-xl">{TAGLINE}</p>
          <p className="mb-0 mt-2 max-w-xl text-sm leading-7 text-slate-600 sm:text-base">
            {tamil
              ? "அருகிலுள்ள நம்பகமான அச்சகத்தைத் தேர்வு செய்து, கோப்புகளை அனுப்பி, தயாரானதும் பெற்றுக்கொள்ளுங்கள்."
              : "Find a trusted print shop nearby, send your files ahead, and pick them up when they’re ready."}
          </p>

          <div className="mt-7 min-w-0 max-w-[650px]">
            <SearchBar
              variant="hero"
              value={searchValue}
              onChange={onSearchChange}
              locationLabel={locationLabel}
              onOpenLocation={onOpenLocation}
              onSubmitSearch={onSearch}
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button type="button" onClick={onUseCurrentLocation} disabled={locating} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#dfe3f0] bg-white/80 px-4 text-sm font-bold text-brand-navy transition hover:-translate-y-0.5 hover:border-brand-violet hover:shadow-md disabled:opacity-65">
              <MapPin size={16} aria-hidden="true" />
              {locating ? (tamil ? "இடத்தைத் தேடுகிறது…" : "Finding location…") : (tamil ? "தற்போதைய இடம்" : "Use my current location")}
            </button>
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <ShieldCheck size={14} className="text-[#208a50]" aria-hidden="true" />
              {tamil ? "உங்கள் இடம் அருகிலுள்ள கடைகளைக் காட்ட மட்டுமே" : "Location is only used to show nearby shops"}
            </span>
          </div>
          <a href="#how-it-works" className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-brand-blue hover:text-brand-violet">
            {tamil ? "மேலும் அறிக" : "See how it works"} <ArrowDown size={15} aria-hidden="true" />
          </a>
        </div>

        <div className="hero-card-enter relative mx-auto w-full min-w-0 max-w-[620px] lg:mx-0">
          <div aria-hidden="true" className="absolute -left-8 top-12 h-24 w-24 rounded-full bg-brand-coral/15 blur-xl" />
          <div aria-hidden="true" className="absolute -right-7 bottom-8 h-32 w-32 rounded-full bg-brand-violet/15 blur-2xl" />

          <div
            aria-hidden="true"
            className="hero-copy-sheet absolute inset-0 z-0 translate-x-3 translate-y-3 rotate-2 rounded-[30px] border border-white/70 bg-white/45 shadow-xl"
          />
          <div className="hero-float relative z-10 rounded-[30px] border border-white/80 bg-white/75 p-4 shadow-[0_35px_90px_rgba(15,21,53,.14)] backdrop-blur-xl sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="m-0 text-xs font-bold uppercase tracking-[.14em] text-slate-400">{tamil ? "மாதிரி ஆர்டர்" : "Sample order preview"}</p>
                <h2 className="mb-0 mt-1 font-display text-lg font-bold text-brand-navy sm:text-xl">{tamil ? "அச்சு ஆர்டர்" : "Print order"}</h2>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eafaf1] px-3 py-2 text-[10px] font-bold text-[#15804a] sm:text-xs">
                <span className="h-2 w-2 rounded-full bg-brand-success" />
                {tamil ? "பெறத் தயார்" : "Ready for pickup"}
              </span>
            </div>

            <div className="mt-5 rounded-[22px] border border-[#edf0f8] bg-gradient-to-br from-white to-brand-ice p-4 sm:p-5">
              <div className="flex items-center justify-between gap-4">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-blue text-white shadow-[0_10px_24px_rgba(61,90,254,.25)]">
                  <FileText size={23} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <span className="flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-[10px] font-bold text-slate-500 shadow-sm">
                  <Check size={13} className="text-[#159452]" aria-hidden="true" /> PDF checked
                </span>
              </div>
              <div className="mt-4 flex items-end justify-between gap-3">
                <div>
                  <p className="m-0 font-display text-sm font-bold text-brand-navy sm:text-base">Lecture-notes.pdf</p>
                  <p className="mb-0 mt-1 text-xs text-slate-500">A4 · B&amp;W · 42 pages</p>
                </div>
                <span className="rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-500 shadow-sm">2 copies</span>
              </div>
              <div className="mt-5 h-2 overflow-hidden rounded-full bg-[#e9ecf7]">
                <span className="hero-progress block h-full rounded-full bg-gradient-to-r from-brand-blue to-brand-violet" />
              </div>
              <div className="mt-2 flex justify-between text-[10px] font-medium text-slate-400">
                <span>{tamil ? "கோப்பு பதிவேற்றப்பட்டது" : "File uploaded"}</span>
                <span>{tamil ? "அச்சிடுகிறது" : "Printing"}</span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-4 rounded-2xl bg-brand-navy px-4 py-4 text-white sm:px-5">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10"><Printer size={19} aria-hidden="true" /></span>
                <div><p className="m-0 text-xs font-semibold text-white/65">{tamil ? "மதிப்பிடப்பட்ட தொகை" : hasLiveEstimate ? "Live estimate" : "Sample estimate"}</p><p className="mb-0 mt-0.5 text-xs text-white/85">{selectedShopName}</p></div>
              </div>
              <strong className="font-display text-xl">{estimateText}</strong>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="hero-float-icon hero-float-icon-left absolute -left-4 top-[27%] hidden h-14 w-14 place-items-center rounded-2xl border border-white/80 bg-white/85 text-brand-violet shadow-lg backdrop-blur sm:grid"
          >
            <Upload size={23} />
          </div>
          <div
            aria-hidden="true"
            className="hero-float-icon hero-float-icon-right absolute -right-4 bottom-[22%] hidden h-14 w-14 place-items-center rounded-2xl border border-white/80 bg-white/85 text-brand-coral shadow-lg backdrop-blur sm:grid"
          >
            <Clock3 size={23} />
          </div>
        </div>
      </div>

      {children && <div className="relative mx-auto max-w-[1320px] px-4 pb-16 sm:px-7 lg:px-10">{children}</div>}
    </section>
  );
}
