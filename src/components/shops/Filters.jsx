"use client";

const serviceFilters = [
  ["openNow", "Open now"],
  ["colour", "Colour printing"],
  ["a3", "A3 available"],
  ["binding", "Binding"],
  ["lamination", "Lamination"]
];

export default function Filters({ value, onChange, sort, onSortChange, radius, onRadiusChange }) {
  function setFilter(key, nextValue) {
    onChange({ ...value, [key]: nextValue });
  }

  return (
    <div className="space-y-3 rounded-2xl border border-[#e6e8ef] bg-white p-4">
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex min-h-10 items-center gap-2 rounded-xl bg-[#f7f7fa] px-3 text-xs font-semibold text-[#41465a]">
          Distance
          <select value={radius} onChange={(event) => onRadiusChange(Number(event.target.value))} aria-label="Search radius" className="bg-transparent font-bold text-brand-blue outline-none">
            {[3, 5, 10, 25].map((km) => <option key={km} value={km}>{km} km</option>)}
          </select>
        </label>
        {serviceFilters.map(([key, label]) => (
          <label key={key} className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-[#e5e6ed] px-3 text-xs font-medium text-[#555b6d] hover:bg-[#f8f8fb]">
            <input type="checkbox" checked={Boolean(value[key])} onChange={(event) => setFilter(key, event.target.checked)} className="accent-brand-blue" />
            {label}
          </label>
        ))}
        <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-[#e5e6ed] px-3 text-xs font-medium text-[#555b6d] hover:bg-[#f8f8fb]">
          <input type="checkbox" checked={Boolean(value.includeClosed)} onChange={(event) => setFilter("includeClosed", event.target.checked)} className="accent-brand-blue" />
          Include closed
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs font-medium text-[#626b7d]">
          Rating
          <select value={value.rating} onChange={(event) => setFilter("rating", Number(event.target.value))} aria-label="Minimum rating" className="rounded-lg border border-[#e3e5ec] bg-white px-2.5 py-2 text-xs font-semibold text-[#373b50]">
            <option value={0}>Any</option><option value={4}>4+ stars</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-xs font-medium text-[#626b7d]">
          B&amp;W price
          <select value={value.maxPrice ?? ""} onChange={(event) => setFilter("maxPrice", event.target.value ? Number(event.target.value) : null)} aria-label="Maximum black and white price per page" className="rounded-lg border border-[#e3e5ec] bg-white px-2.5 py-2 text-xs font-semibold text-[#373b50]">
            <option value="">Any price</option><option value={1}>Up to ₹1/page</option><option value={2}>Up to ₹2/page</option><option value={5}>Up to ₹5/page</option><option value={10}>Up to ₹10/page</option>
          </select>
        </label>
        <label className="ml-auto flex items-center gap-2 text-xs font-medium text-[#626b7d]">
          Sort by
          <select value={sort} onChange={(event) => onSortChange(event.target.value)} aria-label="Sort shops" className="rounded-lg border border-[#e3e5ec] bg-white px-2.5 py-2 text-xs font-bold text-[#373b50]">
            <option value="nearest">Nearest</option><option value="cheapest">Cheapest</option><option value="top_rated">Top rated</option><option value="fastest">Fastest</option>
          </select>
        </label>
      </div>
    </div>
  );
}
