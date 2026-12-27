"use client";

import { MapPin } from "lucide-react";

export default function LocationChip({ areaName, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-h-10 max-w-full items-center gap-2 rounded-full border border-[#dce2f1] bg-white px-3 text-xs font-semibold text-[#34384d] shadow-sm hover:border-brand-violet"
      aria-label={`Change location${areaName ? `, currently ${areaName}` : ""}`}
    >
      <MapPin size={15} className="shrink-0 text-brand-violet" aria-hidden="true" />
      <span className="max-w-40 truncate">{areaName || "Choose location"}</span>
    </button>
  );
}
