"use client";

import { Bell, LoaderCircle, MapPin, Printer } from "lucide-react";
import ShopCard from "@/components/shops/ShopCard";

function Skeletons() {
  return (
    <div className="space-y-3" aria-label="Loading nearby shops" aria-busy="true">
      {[0, 1, 2, 3].map((item) => (
        <div key={item} className="animate-pulse rounded-2xl border border-[#e9eaf0] bg-white p-4">
          <div className="flex gap-4">
            <div className="h-24 w-28 shrink-0 rounded-xl bg-[#eeeff4]" />
            <div className="flex-1 space-y-3 py-1">
              <div className="h-4 w-2/3 rounded bg-[#eeeff4]" />
              <div className="h-3 w-1/2 rounded bg-[#eeeff4]" />
              <div className="h-8 w-3/4 rounded bg-[#eeeff4]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ResultsList({ shops, loading, error, radius, radiusUsed, areaName, visibleCount, onShowMore, onSelect, onHover, onNotify, onInvite, onRetry }) {
  if (loading) return <Skeletons />;
  if (error) {
    return (
      <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-center text-sm text-red-800">
        <p className="m-0">{error}</p>
        <button type="button" onClick={onRetry} className="mt-4 min-h-10 rounded-xl bg-red-800 px-4 py-2 font-bold text-white">Retry</button>
      </div>
    );
  }
  if (!shops.length) {
    return (
      <div className="rounded-2xl border border-dashed border-[#d6d9e3] bg-white px-5 py-10 text-center">
        <Printer size={28} className="mx-auto mb-3 text-[#8176b8]" aria-hidden="true" />
        <h2 className="mb-2 text-base font-bold text-[#30334a]">
          No shops found within {radiusUsed ? `${radiusUsed / 1000} km` : `${radius / 1000} km`}{areaName ? ` of ${areaName}` : ""}
        </h2>
        <p className="mb-4 text-sm text-[#626b7d]">There are no listed options within 25 km yet. You can ask us to notify you or invite a nearby shop.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" onClick={onNotify} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#dfe3ef] px-4 py-2 text-sm font-bold text-brand-blue hover:bg-brand-ice">
            <Bell size={15} aria-hidden="true" /> Notify me when a shop joins near me
          </button>
          <button type="button" onClick={onInvite} className="inline-flex min-h-11 items-center rounded-xl bg-brand-blue px-4 py-2 text-sm font-bold text-white hover:brightness-95">
            Invite a shop near you
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-3">
        {shops.slice(0, visibleCount).map((shop, index) => (
          <div key={shop.id} id={`shop-result-${shop.id}`} onMouseEnter={() => onHover(shop.id)}>
            <ShopCard
              shop={{ ...shop, position: index + 1 }}
              localResult
              onSelect={shop.source === "zerox" ? onSelect : undefined}
            />
          </div>
        ))}
      </div>
      {visibleCount < shops.length && (
        <div className="pt-5 text-center">
          <button type="button" onClick={onShowMore} className="min-h-11 rounded-xl border border-[#dfe3ef] px-5 py-2 text-sm font-bold text-brand-blue hover:bg-brand-ice">
            Show more shops
          </button>
        </div>
      )}
      {loading && <p role="status" className="py-4 text-center text-sm text-slate-500"><LoaderCircle size={15} className="mr-1 inline animate-spin" />Refreshing results…</p>}
      {!shops.length && <p className="sr-only"><MapPin /> No shop results</p>}
    </>
  );
}
