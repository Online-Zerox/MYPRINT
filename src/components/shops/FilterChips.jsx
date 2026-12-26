"use client";

const chips = [
  ["openNow", "Open now"],
  ["rating", "Top rated (4+)"],
  ["colour", "Colour print"],
  ["a3", "A3"],
  ["binding", "Binding"],
  ["lamination", "Lamination"],
];

export default function FilterChips({ value, onChange, radius, onRadiusChange, sort, onSortChange }) {
  function toggle(key) {
    onChange({ ...value, [key]: !value[key] });
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {chips.map(([key, label]) => {
          const active = Boolean(value[key]);
          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              onClick={() => toggle(key)}
              className={`min-h-9 shrink-0 rounded-full border px-3 text-xs font-semibold transition ${active ? "border-brand-blue bg-brand-blue text-white" : "border-[#dfe3ed] bg-white text-[#4c5265] hover:border-brand-violet"}`}
            >
              {label}
            </button>
          );
        })}
        <div className="inline-flex shrink-0 rounded-full border border-[#dfe3ed] bg-white p-1" role="group" aria-label="Shop listing source">
          {[["zeroxOnly", "Xeroz shops only", true], ["zeroxOnly", "All shops", false]].map(([key, label, activeValue]) => {
            const active = Boolean(value[key]) === activeValue;
            return (
              <button
                key={label}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ ...value, [key]: activeValue })}
                className={`min-h-8 rounded-full px-3 text-xs font-semibold transition ${active ? "bg-brand-blue text-white" : "text-[#4c5265] hover:bg-[#f8f8fb]"}`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs font-medium text-[#626b7d]">
          Radius
          <select value={radius} onChange={(event) => onRadiusChange(Number(event.target.value))} aria-label="Search radius" className="rounded-lg border border-[#e3e5ec] bg-white px-2.5 py-2 font-semibold text-[#373b50]">
            {[
              [500, "500 m"], [1000, "1 km"], [2000, "2 km"],
              [3000, "3 km"], [5000, "5 km"], [10000, "10 km"], [25000, "25 km"]
            ].map(([metres, label]) => <option key={metres} value={metres}>{label}</option>)}
          </select>
        </label>
        <label className="ml-auto flex items-center gap-2 text-xs font-medium text-[#626b7d]">
          Sort
          <select value={sort} onChange={(event) => onSortChange(event.target.value)} aria-label="Sort shops" className="rounded-lg border border-[#e3e5ec] bg-white px-2.5 py-2 font-semibold text-[#373b50]">
            <option value="nearest">Nearest</option>
            <option value="top_rated">Top rated</option>
            <option value="cheapest">Cheapest</option>
          </select>
        </label>
      </div>
    </div>
  );
}
