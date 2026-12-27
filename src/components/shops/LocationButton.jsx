"use client";

import { ChevronDown, MapPin } from "lucide-react";

export default function LocationButton({ areaName, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Change location${areaName ? `, currently ${areaName}` : ""}`}
      className="inline-flex min-h-10 max-w-[48%] shrink-0 items-center gap-1.5 rounded-xl border border-[#e7e9f1] bg-white/80 px-3 py-2 text-xs font-semibold text-brand-navy transition hover:border-brand-violet hover:bg-white sm:max-w-[260px] sm:text-sm"
    >
      <MapPin size={15} aria-hidden="true" />
      <span className="truncate">{areaName || "Set location"}</span>
      <ChevronDown size={14} className="shrink-0" aria-hidden="true" />
    </button>
  );
}
