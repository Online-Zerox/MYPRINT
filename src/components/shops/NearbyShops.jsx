"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { List, Map as MapIcon, MapPin } from "lucide-react";
import dynamic from "next/dynamic";
import Filters from "@/components/shops/Filters";
import LocationDebugPanel from "@/components/shops/LocationDebugPanel";
import SearchBar from "@/components/shops/SearchBar";
import ShopList from "@/components/shops/ShopList";
import { useLocation } from "@/components/shops/LocationContext";
import { findNearby } from "@/lib/search";
import { demoShops } from "@/lib/shops";

const LocationPicker = dynamic(() => import("@/components/shops/LocationPicker"), { ssr: false });
const MapView = dynamic(() => import("@/components/shops/MapView"), {
  ssr: false,
  loading: () => <div className="grid min-h-72 place-items-center text-sm text-slate-500">Loading map…</div>
});

const INITIAL_FILTERS = {
  radius: 3,
  includeClosed: false,
  openNow: false,
  colour: false,
  a3: false,
  binding: false,
  lamination: false,
  rating: 0,
  maxPrice: null
};
const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";
const SEARCH_RADII = [3, 5, 10, 25];

/** @param {{ signedIn?: boolean, onSelectShop?: (shop: import("@/lib/shops").Shop) => void, onRequireSignIn?: () => void, searchValue?: string, onSearchValueChange?: (value: string) => void, locationPickerRequest?: number }} props */
export default function NearbyShops({ signedIn = false, onSelectShop, onRequireSignIn, searchValue, onSearchValueChange, locationPickerRequest = 0, sectionId = "shops" }) {
  const {
    lat,
    lng,
    areaName,
    source,
    status: locationStatus,
    error: locationError,
    permissionState,
    detectLocation,
    setManualLocation
  } = useLocation();
  const [localQuery, setLocalQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [sort, setSort] = useState("nearest");
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [effectiveRadius, setEffectiveRadius] = useState(INITIAL_FILTERS.radius);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [mapMode, setMapMode] = useState(false);
  const [selectedMapShopId, setSelectedMapShopId] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [lastApiUrl, setLastApiUrl] = useState("");
  const [secureContext, setSecureContext] = useState(false);
  const abortControllerRef = useRef(null);
  const fetchShopsRef = useRef(null);

  const query = searchValue ?? localQuery;
  const setQuery = onSearchValueChange ?? setLocalQuery;
  const hasLocation = Number.isFinite(lat) && Number.isFinite(lng) && locationStatus === "ready";
  const criteriaKey = useMemo(() => JSON.stringify({
    lat, lng, query: debouncedQuery, filters, sort
  }), [debouncedQuery, filters, lat, lng, sort]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    setSecureContext(window.isSecureContext);
  }, []);

  useEffect(() => {
    if (locationPickerRequest > 0) setPickerOpen(true);
  }, [locationPickerRequest]);

  const buildApiUrl = useCallback((requestedPage) => {
    const params = new URLSearchParams({
      lat: String(lat),
      lng: String(lng),
      radius: String(requestedPage > 1 ? effectiveRadius : filters.radius),
      q: debouncedQuery,
      sort,
      page: String(requestedPage),
      includeClosed: String(filters.includeClosed),
      openNow: String(filters.openNow),
      colour: String(filters.colour),
      a3: String(filters.a3),
      binding: String(filters.binding),
      lamination: String(filters.lamination),
      rating: String(filters.rating),
      ...(filters.maxPrice !== null ? { maxPrice: String(filters.maxPrice) } : {})
    });
    return `/api/shops?${params.toString()}`;
  }, [debouncedQuery, effectiveRadius, filters, lat, lng, sort]);

  const fetchShops = useCallback(async (requestedPage, append = false) => {
    if (!hasLocation) return;
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const apiUrl = buildApiUrl(requestedPage);
    setLastApiUrl(demoMode ? "Demo shop catalogue (local search)" : apiUrl);
    setLoading(true);
    setError("");
    setFeedback("");
    if (!append) {
      setShops([]);
      setTotal(0);
      setEffectiveRadius(filters.radius);
    }

    if (!demoMode && process.env.NODE_ENV !== "production") {
      console.debug("[NearbyShops] Requesting shops:", apiUrl);
    }
    try {
      if (demoMode) {
        const radii = requestedPage === 1
          ? [filters.radius, ...SEARCH_RADII.filter((candidate) => candidate > filters.radius)]
          : [effectiveRadius];
        const { results: matches, expandedTo: radiusUsed } = findNearby(demoShops, lat, lng, {
          radii,
          filters,
          query: debouncedQuery,
          sort
        });
        setShops((current) => append ? [...current, ...matches.slice((requestedPage - 1) * 12, requestedPage * 12)] : matches.slice(0, 12));
        setTotal(matches.length);
        setPage(requestedPage);
        setEffectiveRadius(radiusUsed);
        if (radiusUsed > filters.radius) {
          setFeedback(`No shops were found within ${filters.radius} km. Showing results within ${radiusUsed} km instead.`);
        }
        return;
      }

      const response = await fetch(apiUrl, { signal: controller.signal, cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || `Shop search failed (${response.status}).`);
      const foundShops = Array.isArray(payload.shops) ? payload.shops : [];
      setShops((current) => append ? [...current, ...foundShops] : foundShops);
      setTotal(Number(payload.total) || 0);
      setPage(requestedPage);
      setEffectiveRadius(Number(payload.radiusUsed) || filters.radius);
      if (payload.radiusUsed && payload.radiusUsed > filters.radius) {
        setFeedback(`No shops were found within ${filters.radius} km. Showing results within ${payload.radiusUsed} km instead.`);
      }
    } catch (requestError) {
      if (requestError?.name !== "AbortError") {
        setError(requestError instanceof Error ? requestError.message : "Could not load print shops.");
      }
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [buildApiUrl, debouncedQuery, effectiveRadius, filters, hasLocation, lat, lng, sort]);

  useEffect(() => {
    fetchShopsRef.current = fetchShops;
  }, [fetchShops]);

  useEffect(() => {
    if (!hasLocation) {
      abortControllerRef.current?.abort();
      setShops([]);
      setTotal(0);
      setLoading(false);
      return;
    }
    setPage(1);
    void fetchShopsRef.current?.(1);
    return () => abortControllerRef.current?.abort();
  }, [criteriaKey, hasLocation]);

  const updateFilters = useCallback((next) => {
    setFilters((current) => ({ ...current, ...next }));
    setPage(1);
  }, []);

  const useCurrentLocation = useCallback(async () => {
    const result = await detectLocation();
    if (!result) setPickerOpen(true);
  }, [detectLocation]);

  const confirmManualLocation = useCallback((next) => {
    if (setManualLocation(next)) {
      setPickerOpen(false);
      setPage(1);
    }
  }, [setManualLocation]);

  const chooseShop = useCallback((shop) => {
    if (onSelectShop) {
      onSelectShop(shop);
      document.getElementById("upload")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    sessionStorage.setItem("marketplace-selected-shop", JSON.stringify(shop));
    window.location.assign("/#upload");
  }, [onSelectShop]);

  const notifyForArea = useCallback(async () => {
    if (!hasLocation) return;
    if (demoMode) {
      setFeedback("Shop alerts are not saved in demo mode. Switch to live mode to submit an alert.");
      return;
    }
    if (!signedIn) {
      setFeedback(`Sign in to save an alert for shops near ${areaName}.`);
      onRequireSignIn?.();
      return;
    }
    try {
      const response = await fetch("/api/shops/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ area: areaName, latitude: lat, longitude: lng })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Could not save this area.");
      setFeedback(`Alert area saved near ${areaName}.`);
    } catch (notifyError) {
      setFeedback(notifyError instanceof Error ? notifyError.message : "Could not save this area.");
    }
  }, [areaName, hasLocation, lat, lng, onRequireSignIn, signedIn]);

  const loadMore = useCallback(() => {
    if (!loading && shops.length < total) void fetchShops(page + 1, true);
  }, [fetchShops, loading, page, shops.length, total]);

  const retry = useCallback(() => {
    void fetchShops(1);
  }, [fetchShops]);

  return (
    <section id={sectionId || undefined} className="bg-[#f7f8fc] py-7 sm:py-10">
      <div className="shell">
        <div className="sticky top-0 z-30 -mx-2 mb-6 bg-[#f7f8fc]/95 px-2 py-2 backdrop-blur sm:mb-8">
          <SearchBar
            value={query}
            onChange={setQuery}
            locationLabel={areaName || "Choose location"}
            onOpenLocation={() => setPickerOpen(true)}
          />
        </div>

        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mb-1 flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-[#6b638c]">
              <MapPin size={13} aria-hidden="true" />
              {hasLocation ? `Showing shops near ${areaName}${source === "ip" ? " (approximate)" : ""}` : "Set a location to see nearby print shops"}
            </p>
            <h2 className="m-0 text-2xl font-extrabold tracking-[-0.03em] text-[#25263c] sm:text-3xl">Find nearby print shops</h2>
          </div>
          {hasLocation && (
            <div className="inline-flex rounded-xl border border-[#e2e4ec] bg-white p-1" role="group" aria-label="Shop display mode">
              <button type="button" aria-pressed={!mapMode} onClick={() => setMapMode(false)} className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold ${!mapMode ? "bg-brand-blue text-white" : "text-[#656c7d]"}`}><List size={15} aria-hidden="true" /> List</button>
              <button type="button" aria-pressed={mapMode} onClick={() => setMapMode(true)} className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold ${mapMode ? "bg-brand-blue text-white" : "text-[#656c7d]"}`}><MapIcon size={15} aria-hidden="true" /> Map</button>
            </div>
          )}
        </div>

        <div className="mb-5">
          <Filters value={filters} onChange={updateFilters} sort={sort} onSortChange={setSort} radius={filters.radius} onRadiusChange={(radius) => updateFilters({ radius })} />
        </div>

        {(locationError || feedback) && (
          <p role="status" className={`mb-4 rounded-xl px-4 py-3 text-sm ${locationError ? "bg-amber-50 text-amber-900" : "bg-brand-ice text-brand-blue"}`}>
            {locationError || feedback}
          </p>
        )}
        {!hasLocation ? (
          <ShopList
            shops={[]}
            loading={false}
            error=""
            total={0}
            page={1}
            radius={filters.radius}
            hasLocation={false}
            onSetLocation={() => setPickerOpen(true)}
            onUseCurrent={() => void useCurrentLocation()}
            locating={locationStatus === "locating"}
          />
        ) : mapMode && shops.length > 0 && !error ? (
          <MapView
            location={{ lat, lng }}
            shops={shops}
            selectedShopId={selectedMapShopId}
            onShopSelect={(id) => {
              setSelectedMapShopId(id);
            }}
            onShopAction={chooseShop}
          />
        ) : (
          <ShopList
            shops={shops}
            loading={loading}
            error={error}
            total={total}
            page={page}
            radius={effectiveRadius}
            onLoadMore={loadMore}
            onSelect={chooseShop}
            onNotify={() => void notifyForArea()}
            onRetry={retry}
          />
        )}

        <p className="mb-0 mt-4 text-xs text-[#667085]">
          We use your location only to show nearby shops. <button type="button" onClick={() => setPickerOpen(true)} className="font-bold text-brand-blue underline underline-offset-2">Change location</button>
        </p>
        <p className="mb-0 mt-2 text-xs text-[#667085]">
          Business details are listed from public sources. Owners can claim, correct, or remove their listing.
        </p>

        <LocationDebugPanel
          secureContext={secureContext}
          permissionState={permissionState}
          source={source}
          lat={lat}
          lng={lng}
          lastApiUrl={lastApiUrl}
          shopCount={shops.length}
          error={error || locationError}
        />
      </div>

      {pickerOpen && <LocationPicker
        open
        value={{ lat, lng, areaName }}
        initialError={locationError}
        onUseCurrent={() => void useCurrentLocation()}
        locating={locationStatus === "locating"}
        onClose={() => setPickerOpen(false)}
        onConfirm={confirmManualLocation}
      />}
    </section>
  );
}
