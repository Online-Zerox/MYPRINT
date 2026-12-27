"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";

const MapView = dynamic(() => import("@/components/shops/MapView"), {
  ssr: false,
  loading: () => <div className="grid min-h-72 place-items-center text-sm text-slate-500">Loading map…</div>
});

export default function ShopPinEditor({ shop, onSavePin, onClose }) {
  const [pin, setPin] = useState({
    lat: shop.latitude !== null && shop.latitude !== undefined && Number.isFinite(Number(shop.latitude)) ? Number(shop.latitude) : 12.13,
    lng: shop.longitude !== null && shop.longitude !== undefined && Number.isFinite(Number(shop.longitude)) ? Number(shop.longitude) : 78.16
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const savingRef = useRef(false);

  async function updatePin(value) {
    if (savingRef.current) return;
    const nextPin = {
      lat: Number(value.lat ?? value.latitude),
      lng: Number(value.lng ?? value.longitude)
    };
    if (!Number.isFinite(nextPin.lat) || !Number.isFinite(nextPin.lng)) return;
    setPin(nextPin);
    setError("");
    savingRef.current = true;
    setSaving(true);
    try {
      await onSavePin(nextPin);
      onClose();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save this map pin.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
      <p className="mb-2 text-sm font-semibold text-slate-700">Click the exact shop location, or drag the marker and release. The pin saves automatically.</p>
      <MapView
        location={pin}
        picker
        onLocationChange={updatePin}
        className="h-72 min-h-72"
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 text-xs text-slate-500">{pin.lat.toFixed(6)}, {pin.lng.toFixed(6)}</p>
        <div className="flex gap-2">
          <button type="button" onClick={onClose} className="min-h-9 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-600">Close map</button>
          {saving && <span role="status" className="self-center text-xs text-slate-500">Saving pin…</span>}
        </div>
      </div>
      {error && <p role="alert" className="mb-0 mt-2 text-xs text-red-700">{error}</p>}
    </div>
  );
}
