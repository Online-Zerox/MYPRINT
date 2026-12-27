"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LoaderCircle, MapPin, Search, X } from "lucide-react";
import dynamic from "next/dynamic";
import { reverseGeocode } from "@/lib/google-maps";

const MapView = dynamic(() => import("@/components/shops/MapView"), {
  ssr: false,
  loading: () => <div className="grid min-h-72 place-items-center text-sm text-slate-500">Loading map…</div>
});

const QUICK_LOCATIONS = [
  { name: "Bengaluru", lat: 12.9716, lng: 77.5946 },
  { name: "Madurai", lat: 9.9252, lng: 78.1198 },
  { name: "Chennai", lat: 13.0827, lng: 80.2707 },
  { name: "Coimbatore", lat: 11.0168, lng: 76.9558 },
  { name: "Trichy", lat: 10.7905, lng: 78.7047 },
  { name: "Salem", lat: 11.6643, lng: 78.146 },
  { name: "Tirunelveli", lat: 8.7139, lng: 77.7567 }
];
const DEFAULT_CENTER = { lat: 12.9716, lng: 77.5946 };

function validCoordinates(lat, lng) {
  return Number.isFinite(Number(lat)) &&
    Number(lat) >= -90 && Number(lat) <= 90 &&
    Number.isFinite(Number(lng)) &&
    Number(lng) >= -180 && Number(lng) <= 180;
}

export default function LocationPicker({ open, value, onConfirm, onClose, initialError = "", onUseCurrent = undefined, locating = false }) {
  const [draft, setDraft] = useState(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [resolvingAddress, setResolvingAddress] = useState(false);
  const [error, setError] = useState("");
  const mapClickRequestRef = useRef(0);

  useEffect(() => {
    if (!open) return;
    const lat = Number(value?.lat);
    const lng = Number(value?.lng);
    const valid = validCoordinates(lat, lng);
    setDraft({
      lat: valid ? lat : DEFAULT_CENTER.lat,
      lng: valid ? lng : DEFAULT_CENTER.lng,
      areaName: valid ? value?.areaName || "Selected location" : ""
    });
    setQuery(valid ? value?.areaName || "" : "");
    setResults([]);
    setError("");
  }, [open, value?.areaName, value?.lat, value?.lng]);

  const searchOpenStreetMap = useCallback(async (event) => {
    event.preventDefault();
    const searchTerm = query.trim();
    if (!searchTerm) return;
    setSearching(true);
    setError("");
    setResults([]);
    try {
      const response = await fetch(`/api/geocode?q=${encodeURIComponent(searchTerm)}`);
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Location search failed.");
      const places = Array.isArray(payload.results) ? payload.results : [];
      setResults(places);
      if (!places.length) setError("No matching places found. Try a nearby area or landmark.");
    } catch (searchError) {
      setError(searchError.message || "Location search failed. Try again.");
    } finally {
      setSearching(false);
    }
  }, [query]);

  const selectPlace = useCallback((place) => {
    const lat = Number(place.latitude ?? place.lat);
    const lng = Number(place.longitude ?? place.lng);
    if (!validCoordinates(lat, lng)) {
      setError("That search result did not have valid coordinates. Choose another place.");
      return;
    }
    const next = {
      lat,
      lng,
      areaName: place.label || place.displayName || place.display_name || place.name || "Selected location"
    };
    setDraft(next);
    setQuery(next.areaName);
    setResults([]);
    setError("");
  }, []);

  const selectQuickLocation = useCallback((place) => {
    setDraft({ lat: place.lat, lng: place.lng, areaName: place.name });
    setQuery(place.name);
    setResults([]);
    setError("");
  }, []);

  const handleMapChange = useCallback(async ({ lat, lng }) => {
    if (!validCoordinates(lat, lng)) return;
    const requestId = ++mapClickRequestRef.current;
    setDraft((current) => ({ ...(current || {}), lat, lng, areaName: "Selected location" }));
    setQuery("Selected location");
    setResolvingAddress(true);
    try {
      const areaName = await reverseGeocode(lat, lng);
      if (requestId !== mapClickRequestRef.current) return;
      const resolved = areaName || "Selected location";
      setDraft((current) => ({ ...current, areaName: resolved }));
      setQuery(resolved);
    } catch (geocodeError) {
      if (requestId === mapClickRequestRef.current) {
        if (process.env.NODE_ENV !== "production") {
          console.debug("[LocationPicker] Pin reverse geocoding failed.", geocodeError);
        }
        setDraft((current) => ({ ...current, areaName: "Selected location" }));
      }
    } finally {
      if (requestId === mapClickRequestRef.current) setResolvingAddress(false);
    }
  }, []);

  const confirm = useCallback(() => {
    if (!draft || !validCoordinates(draft.lat, draft.lng)) {
      setError("Choose a valid location to continue.");
      return;
    }
    const areaName = draft.areaName?.trim() || "Selected location";
    onConfirm?.({ lat: Number(draft.lat), lng: Number(draft.lng), areaName });
  }, [draft, onConfirm]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-slate-950/45 sm:items-center sm:p-5"
      role="presentation"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose?.(); }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="location-picker-title"
        className="max-h-[94dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="location-picker-title" className="text-xl font-extrabold text-[#25243a]">Choose your location</h2>
            <p className="mt-1 text-sm text-slate-500">Search an area, landmark, college, or PIN code.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close location picker" className="rounded-full p-2 text-slate-500 hover:bg-slate-100">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={searchOpenStreetMap} className="mt-5 flex gap-2">
          <label htmlFor="location-search" className="sr-only">Search areas or landmarks</label>
          <div className="relative min-w-0 flex-1">
            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              id="location-search"
              value={query}
              onChange={(event) => { setQuery(event.target.value); setResults([]); }}
              placeholder="Area, street, landmark, college, PIN code"
              autoComplete="off"
              className="h-12 w-full rounded-xl border border-slate-200 pl-10 pr-3 text-sm outline-none focus:border-[#6552c7] focus:ring-2 focus:ring-[#6552c7]/15"
            />
          </div>
          <button type="submit" disabled={searching || !query.trim()} className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-brand-coral px-4 text-sm font-bold text-brand-navy disabled:opacity-55">
            {searching ? <LoaderCircle size={16} className="animate-spin" /> : "Search"}
          </button>
        </form>
        <p className="mt-2 text-xs text-slate-500">
          Search uses OpenStreetMap. The Zerox Places search runs server-side when Google Places is configured.
        </p>

        {results.length > 0 && (
          <ul className="mt-2 max-h-44 divide-y overflow-y-auto rounded-xl border border-slate-200" aria-label="Location search results">
            {results.map((place, index) => (
              <li key={`${place.lat}-${place.lng}-${index}`}>
                <button type="button" onClick={() => selectPlace(place)} className="flex w-full items-start gap-2 p-3 text-left text-sm hover:bg-slate-50">
                  <MapPin size={16} className="mt-0.5 shrink-0 text-brand-violet" />
                  <span>{place.label || place.displayName || place.display_name || place.name}</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-5">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Popular locations</p>
          <div className="flex flex-wrap gap-2">
            {QUICK_LOCATIONS.map((place) => (
              <button
                type="button"
                key={place.name}
                onClick={() => selectQuickLocation(place)}
                className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-brand-violet hover:text-brand-violet"
              >{place.name}</button>
            ))}
          </div>
        </div>

        <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200">
          {draft && <MapView location={draft} onLocationChange={handleMapChange} picker />}
          <div className="flex min-h-11 items-center gap-2 bg-slate-50 px-3 py-2 text-xs text-slate-600">
            {resolvingAddress ? <LoaderCircle size={14} className="animate-spin" /> : <MapPin size={14} className="text-brand-violet" />}
            <span className="truncate">{resolvingAddress ? "Finding the selected area…" : draft?.areaName || "Move the pin to select a location"}</span>
          </div>
        </div>

        {(error || initialError) && (
          <div role="alert" className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
            <p className="m-0">{error || initialError}</p>
            {initialError && onUseCurrent && (
              <button type="button" disabled={locating} onClick={onUseCurrent} className="mt-2 font-bold underline underline-offset-2 disabled:opacity-60">
                {locating ? "Finding your location…" : /too long|timeout/i.test(initialError) ? "Retry" : "Use my current location"}
              </button>
            )}
          </div>
        )}
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="min-h-11 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700">Cancel</button>
          <button type="button" onClick={confirm} disabled={!draft || !validCoordinates(draft.lat, draft.lng)} className="min-h-11 rounded-xl bg-brand-coral px-5 text-sm font-bold text-brand-navy disabled:opacity-50">
            Confirm location
          </button>
        </div>
      </section>
    </div>
  );
}
