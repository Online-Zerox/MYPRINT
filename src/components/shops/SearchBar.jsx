"use client";

import { Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import LocationButton from "@/components/shops/LocationButton";
import { useLanguage } from "@/components/landing/LanguageContext";

const searchSuggestions = [
  "Xerox",
  "Photocopy",
  "Black & White Print",
  "Colour Print",
  "Spiral Binding",
  "Lamination",
  "Passport Photo",
  "Project Printing",
  "A3 Print",
  "நகல்",
  "ஜெராக்ஸ்",
  "பிரிண்ட்"
];
const popularSearches = ["Xerox", "Colour Print", "Spiral Binding", "A3 Print"];

export default function SearchBar({ value, onChange, locationLabel, onOpenLocation, variant = "standard", onSubmitSearch }) {
  const { language } = useLanguage();
  const tamil = language === "ta";
  const hero = variant === "hero";
  const [focused, setFocused] = useState(false);
  const [recentSearches, setRecentSearches] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const blurTimer = useRef(null);

  useEffect(() => {
    try {
      const recent = JSON.parse(localStorage.getItem("marketplace-recent-searches") ?? "[]");
      if (Array.isArray(recent)) setRecentSearches(recent.filter((item) => typeof item === "string").slice(0, 5));
    } catch (error) {
      console.warn("Recent searches could not be restored:", error);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const query = value.trim().toLocaleLowerCase();
      setSuggestions(query
        ? searchSuggestions.filter((item) => item.toLocaleLowerCase().includes(query)).slice(0, 6)
        : []);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [value]);

  function rememberSearch(search) {
    const normalized = search.trim();
    if (!normalized) return;
    const next = [normalized, ...recentSearches.filter((item) => item.toLocaleLowerCase() !== normalized.toLocaleLowerCase())].slice(0, 5);
    setRecentSearches(next);
    try {
      localStorage.setItem("marketplace-recent-searches", JSON.stringify(next));
    } catch (error) {
      console.warn("Recent search could not be saved:", error);
    }
  }

  function chooseSearch(search) {
    onChange(search);
    rememberSearch(search);
    setFocused(false);
  }

  const suggestionsToShow = value.trim() ? suggestions : recentSearches;
  const listItems = suggestionsToShow.length ? suggestionsToShow : (!value.trim() ? popularSearches : []);

  return (
    <div className="relative min-w-0">
      <form
        className={`flex min-h-14 w-full min-w-0 items-center gap-2 border bg-white p-2 ${hero ? "min-h-[62px] rounded-2xl border-[#e1e4f0] shadow-[0_12px_36px_rgba(15,21,53,.10)]" : "rounded-2xl border-[#e4e6ed] shadow-[0_8px_24px_rgba(15,21,53,.08)]"}`}
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          rememberSearch(value);
          setFocused(false);
          onSubmitSearch?.();
        }}
      >
        <Search size={19} className="ml-2 shrink-0 text-[#758198]" aria-hidden="true" />
        <input
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            blurTimer.current = window.setTimeout(() => setFocused(false), 120);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") setFocused(false);
          }}
          placeholder={tamil ? "ஜெராக்ஸ், நகல், பைண்டிங் தேடுங்கள்..." : "Search xerox, photocopy, printout, binding..."}
          aria-label={tamil ? "அச்சகங்கள், சேவைகள் அல்லது பகுதிகளைத் தேடுங்கள்" : "Search print shops, services, areas, or colleges"}
          aria-autocomplete="list"
          aria-controls={focused && listItems.length > 0 ? "shop-search-suggestions" : undefined}
          className="min-w-0 flex-1 border-0 bg-transparent py-2 text-sm text-brand-navy outline-none placeholder:text-[#8a92a4] sm:text-base"
        />
        {value && (
          <button type="button" aria-label="Clear search" onClick={() => onChange("")} className="rounded-full p-2 text-[#7b8394] hover:bg-[#f1f2f6]">
            <X size={16} />
          </button>
        )}
        <LocationButton areaName={locationLabel} onClick={onOpenLocation} />
        <button type="submit" className={`${hero ? "inline-flex rounded-xl bg-brand-coral px-3 py-2.5 text-xs sm:px-4 sm:text-sm" : "hidden rounded-xl bg-brand-coral px-4 py-2.5 text-sm sm:inline-flex"} items-center font-bold text-brand-navy transition hover:brightness-95`}>
          {tamil ? "தேடு" : "Search"}
        </button>
      </form>

      {focused && listItems.length > 0 && (
        <div id="shop-search-suggestions" role="listbox" className="absolute left-0 right-0 top-[calc(100%+8px)] z-20 rounded-2xl border border-[#e6e8ef] bg-white p-3 shadow-xl">
          <p className="mb-2 px-2 text-[11px] font-bold uppercase tracking-wider text-[#8991a2]">
            {value.trim() ? (tamil ? "பரிந்துரைகள்" : "Suggestions") : recentSearches.length ? (tamil ? "சமீபத்திய தேடல்கள்" : "Recent searches") : (tamil ? "பிரபலமான தேடல்கள்" : "Popular searches")}
          </p>
          <div className="grid gap-1 sm:grid-cols-2">
            {listItems.map((item) => (
              <button
                key={item}
                type="button"
                role="option"
                aria-selected="false"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => chooseSearch(item)}
                className="rounded-lg px-3 py-2 text-left text-sm text-brand-navy hover:bg-brand-ice focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-violet"
              >
                <Search size={13} className="mr-2 inline text-[#8b90a0]" aria-hidden="true" />
                {item}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
