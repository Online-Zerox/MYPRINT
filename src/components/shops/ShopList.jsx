"use client";

import { Bell, LoaderCircle, MapPin, Printer } from "lucide-react";
import ShopCard from "@/components/shops/ShopCard";

function ShopSkeletons() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Loading print shops" aria-busy="true">
      {[0, 1, 2, 3, 4, 5].map((item) => (
        <div key={item} className="animate-pulse overflow-hidden rounded-2xl border border-[#e9eaf0] bg-white p-4">
          <div className="mb-4 h-24 rounded-xl bg-[#eeeff4]" />
          <div className="mb-2 h-4 w-2/3 rounded bg-[#eeeff4]" />
          <div className="mb-5 h-3 w-1/2 rounded bg-[#eeeff4]" />
          <div className="mb-4 h-5 w-3/4 rounded bg-[#eeeff4]" />
          <div className="h-9 rounded-lg bg-[#eeeff4]" />
        </div>
      ))}
    </div>
  );
}

export default function ShopList({
  shops,
  loading,
  error,
  total,
  page,
  radius,
  onLoadMore,
  onSelect,
  onNotify,
  onRetry,
  hasLocation = true,
  onSetLocation,
  onUseCurrent,
  locating = false
}) {
  if (!hasLocation) {
    return (
      <div className="rounded-2xl border border-[#e4e6ed] bg-white px-5 py-10 text-center shadow-sm">
        <MapPin size={28} className="mx-auto mb-3 text-[#8176b8]" aria-hidden="true" />
        <h3 className="mb-2 text-base font-bold text-[#30334a]">Set your location to see print shops near you</h3>
        <p className="mb-5 text-sm text-[#626b7d]">Use your current location or choose an area manually.</p>
        <div className="flex flex-col justify-center gap-2 sm:flex-row">
          <button type="button" disabled={locating} onClick={onUseCurrent} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-coral px-4 py-2 text-sm font-bold text-brand-navy disabled:opacity-60">
            {locating ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> : <MapPin size={16} aria-hidden="true" />}
            {locating ? "Finding your location…" : "Use my current location"}
          </button>
          <button type="button" onClick={onSetLocation} className="min-h-11 rounded-xl border border-[#dfe3ef] px-4 py-2 text-sm font-bold text-brand-blue hover:bg-brand-ice">
            Choose location manually
          </button>
        </div>
      </div>
    );
  }

  if (loading && page === 1) return <ShopSkeletons />;
  if (error) {
    return (
      <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-center text-sm text-red-800">
        <p className="m-0">{error}</p>
        <button type="button" onClick={onRetry} className="mt-4 min-h-10 rounded-xl bg-red-800 px-4 py-2 font-bold text-white hover:bg-red-900">
          Retry
        </button>
      </div>
    );
  }
  if (!shops.length) {
    return (
      <div className="rounded-2xl border border-dashed border-[#d6d9e3] bg-white px-5 py-10 text-center">
        <Printer size={28} className="mx-auto mb-3 text-[#8176b8]" aria-hidden="true" />
        <h3 className="mb-2 text-base font-bold text-[#30334a]">No shops within {radius} km.</h3>
        <p className="mb-4 text-sm text-[#626b7d]">Try a larger radius or another location.</p>
        <button type="button" onClick={onNotify} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#dfe3ef] px-4 py-2 text-sm font-bold text-brand-blue hover:bg-brand-ice">
          <Bell size={15} aria-hidden="true" /> Notify me when shops join near me
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {shops.map((shop) => (
          <ShopCard
            key={shop.id}
            shop={shop}
            localResult={shop.listingStatus === "unclaimed"}
            onSelect={onSelect}
          />
        ))}
      </div>
      {loading && page > 1 && <div className="py-4 text-center text-sm text-[#7a8292]" role="status">Loading more shops…</div>}
      {!loading && shops.length < total && (
        <div className="pt-6 text-center">
          <button type="button" onClick={onLoadMore} className="min-h-11 rounded-xl border border-[#dfe3ef] px-5 py-2 text-sm font-bold text-brand-blue hover:bg-brand-ice">
            Show more shops
          </button>
        </div>
      )}
    </>
  );
}
