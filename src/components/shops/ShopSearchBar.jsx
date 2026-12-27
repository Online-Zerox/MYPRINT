"use client";

import { Search, X } from "lucide-react";
import { useState } from "react";
import LocationChip from "@/components/shops/LocationChip";

const suggestions = [
  "xerox",
  "photocopy",
  "printout",
  "colour print",
  "binding",
  "lamination",
  "passport photo",
  "spiral binding"
];

export default function ShopSearchBar({ value, onChange, areaName, onLocationClick }) {
  const [focused, setFocused] = useState(false);
  const matches = suggestions.filter((item) => item.includes(value.trim().toLocaleLowerCase()));
  const visibleSuggestions = value.trim() ? matches : suggestions;

  return (
    <div className="relative">
      <form
        role="search"
        className="flex min-h-14 flex-wrap items-center gap-2 rounded-2xl border border-[#e4e6ed] bg-white p-2 shadow-[0_8px_24px_rgba(15,21,53,.08)] sm:flex-nowrap"
        onSubmit={(event) => {
          event.preventDefault();
          setFocused(false);
        }}
      >
        <Search size={19} className="ml-2 shrink-0 text-[#758198]" aria-hidden="true" />
        <input
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => window.setTimeout(() => setFocused(false), 120)}
          onKeyDown={(event) => { if (event.key === "Escape") setFocused(false); }}
          placeholder="Try: xerox shop near me within 1 km"
          aria-label="Search xerox and print shops"
          aria-autocomplete="list"
          className="min-w-[150px] flex-1 border-0 bg-transparent py-2 text-sm text-brand-navy outline-none placeholder:text-[#8a92a4] sm:text-base"
        />
        {value && (
          <button type="button" aria-label="Clear search" onClick={() => onChange("")} className="rounded-full p-2 text-[#7b8394] hover:bg-[#f1f2f6]">
            <X size={16} aria-hidden="true" />
          </button>
        )}
        <LocationChip areaName={areaName} onClick={onLocationClick} />
      </form>
      {focused && visibleSuggestions.length > 0 && (
        <div role="listbox" aria-label="Search suggestions" className="absolute left-0 right-0 top-[calc(100%+8px)] z-30 rounded-2xl border border-[#e6e8ef] bg-white p-2 shadow-xl">
          {visibleSuggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              role="option"
              aria-selected="false"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => { onChange(suggestion); setFocused(false); }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm capitalize text-brand-navy hover:bg-brand-ice"
            >
              <Search size={14} className="text-slate-400" aria-hidden="true" />
              {suggestion}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
