"use client";

import dynamic from "next/dynamic";

const MapView = dynamic(() => import("@/components/shops/MapView"), {
  ssr: false,
  loading: () => <div className="grid min-h-[420px] place-items-center rounded-2xl bg-slate-100 text-sm text-slate-500">Loading map…</div>
});

export default function ShopMap({ location, shops, selectedShopId, onShopSelect }) {
  return (
    <div className="overflow-hidden rounded-2xl">
      <MapView
        location={location}
        shops={shops}
        selectedShopId={selectedShopId}
        onShopSelect={onShopSelect}
        className="h-full min-h-[420px] lg:min-h-0"
      />
    </div>
  );
}
