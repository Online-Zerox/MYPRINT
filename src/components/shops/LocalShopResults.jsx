"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Map, MapPin, X } from "lucide-react";
import FilterChips from "@/components/shops/FilterChips";
import LocationPicker from "@/components/shops/LocationPicker";
import ResultsList from "@/components/shops/ResultsList";
import ShopSearchBar from "@/components/shops/ShopSearchBar";
import { useLocation } from "@/components/shops/LocationContext";
import { parseNearbyQuery, removeQueryFilter } from "@/lib/nearby-query";

const ShopMap = dynamic(() => import("@/components/shops/ShopMap"), {
  ssr: false,
  loading: () => <div className="grid min-h-[420px] place-items-center rounded-2xl bg-slate-100 text-sm text-slate-500">Loading map…</div>
});

const initialFilters = {
  openNow: false,
  rating: false,
  colour: false,
  a3: false,
  binding: false,
  lamination: false,
  zeroxOnly: false
};

function matchesFilters(shop, filters) {
  const services = (shop.services ?? []).map((service) => service.toLocaleLowerCase());
  if (filters.openNow && shop.isOpen !== true) return false;
  if (filters.rating && Number(shop.rating) < 4) return false;
  if (filters.colour && !services.some((service) => service.includes("colour") || service.includes("color"))) return false;
  if (filters.a3 && !services.some((service) => service.includes("a3"))) return false;
  if (filters.binding && !services.some((service) => service.includes("binding"))) return false;
  if (filters.lamination && !services.some((service) => service.includes("lamination"))) return false;
  if (filters.zeroxOnly && shop.source !== "zerox") return false;
  return true;
}

function sortShops(shops, sort) {
  return [...shops].sort((a, b) => {
    const sourceRank = (shop) => shop.source === "zerox" ? 0 : shop.source === "imported" ? 1 : 2;
    if (sourceRank(a) !== sourceRank(b)) return sourceRank(a) - sourceRank(b);
    if (sort === "top_rated") return (b.rating || 0) - (a.rating || 0) || a.distanceKm - b.distanceKm;
    if (sort === "cheapest" && a.source === "zerox") return (a.bw || 0) - (b.bw || 0) || a.distanceKm - b.distanceKm;
    return a.distanceKm - b.distanceKm;
  });
}

function formatRadius(metres) {
  return metres < 1000 ? `${metres} m` : `${metres / 1000} km`;
}

export default function LocalShopResults() {
  const {
    lat, lng, areaName, source, status, error: locationError,
    detectLocation, setManualLocation
  } = useLocation();
  const [query, setQuery] = useState("");
  const [radius, setRadius] = useState(3000);
  const [filters, setFilters] = useState(initialFilters);
  const [sort, setSort] = useState("nearest");
  const [shops, setShops] = useState([]);
  const [provider, setProvider] = useState("openstreetmap");
  const [attribution, setAttribution] = useState("");
  const [attributionUrl, setAttributionUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [desktop, setDesktop] = useState(false);
  const [selectedShopId, setSelectedShopId] = useState(null);
  const [visibleCount, setVisibleCount] = useState(10);
  const [retryCount, setRetryCount] = useState(0);
  const [resolvedPlaceName, setResolvedPlaceName] = useState("");
  const [geocodingPlace, setGeocodingPlace] = useState(false);
  const [noResultsWithinRadius, setNoResultsWithinRadius] = useState(false);
  const [radiusUsed, setRadiusUsed] = useState(3000);
  const requestRef = useRef(null);

  const hasLocation = Number.isFinite(lat) && Number.isFinite(lng) && status === "ready";
  const parsedQuery = useMemo(() => parseNearbyQuery(query), [query]);
  const activeRadius = parsedQuery.radiusMeters ?? radius;
  const searchDescription = parsedQuery.services.length
    ? `${parsedQuery.services.map((service) => service.label.toLocaleLowerCase()).join(" / ")} shops`
    : "xerox shops";
  const visibleShops = useMemo(() => sortShops(
    shops.filter((shop) => matchesFilters(shop, filters)),
    sort
  ), [filters, shops, sort]);
  const displayMap = hasLocation && (desktop || mapOpen);

  useEffect(() => {
    const queryList = window.matchMedia("(min-width: 1024px)");
    const update = () => setDesktop(queryList.matches);
    update();
    queryList.addEventListener("change", update);
    return () => queryList.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const place = parsedQuery.placeName;
    if (!place) {
      setResolvedPlaceName("");
      setGeocodingPlace(false);
      return undefined;
    }
    if (place.toLocaleLowerCase() === resolvedPlaceName.toLocaleLowerCase()) return undefined;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setGeocodingPlace(true);
      setMessage("");
      try {
        const response = await fetch(`/api/geocode?q=${encodeURIComponent(place)}`, {
          signal: controller.signal
        });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Could not find that place.");
        const result = payload.results?.[0];
        const placeLat = Number(result?.latitude);
        const placeLng = Number(result?.longitude);
        if (!result || !Number.isFinite(placeLat) || !Number.isFinite(placeLng)) {
          throw new Error(`Could not find “${place}”. Choose a location manually.`);
        }
        setManualLocation({
          lat: placeLat,
          lng: placeLng,
          areaName: result.label || place
        });
        setResolvedPlaceName(place);
      } catch (placeError) {
        if (placeError?.name !== "AbortError") {
          setMessage(placeError instanceof Error ? placeError.message : "Could not find that place.");
          setPickerOpen(true);
        }
      } finally {
        if (!controller.signal.aborted) setGeocodingPlace(false);
      }
    }, 450);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [parsedQuery.placeName, resolvedPlaceName, setManualLocation]);

  useEffect(() => {
    if (!hasLocation) return undefined;
    if (geocodingPlace ||
        (parsedQuery.placeName && parsedQuery.placeName.toLocaleLowerCase() !== resolvedPlaceName.toLocaleLowerCase())) {
      setLoading(false);
      return undefined;
    }
    const controller = new AbortController();
    requestRef.current?.abort();
    requestRef.current = controller;
    setLoading(true);
    setError("");
    setMessage("");
    setVisibleCount(10);

    const timer = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({
          lat: String(lat),
          lng: String(lng),
          radius: String(activeRadius),
          q: query
        });
        for (const [key, value] of Object.entries({
          openNow: filters.openNow || parsedQuery.openNow,
          colour: filters.colour,
          a3: filters.a3,
          binding: filters.binding,
          lamination: filters.lamination,
          topRated: filters.rating,
          zeroxOnly: filters.zeroxOnly
        })) {
          if (value) params.set(key, "true");
        }
        const response = await fetch(`/api/search?${params}`, {
          cache: "no-store",
          signal: controller.signal
        });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || `Shop search failed (${response.status}).`);
        setShops(Array.isArray(payload.shops) ? payload.shops : []);
        setProvider(payload.provider || "openstreetmap");
        setAttribution(payload.attribution || "");
        setAttributionUrl(payload.attributionUrl || "");
        setNoResultsWithinRadius(Boolean(payload.noResultsWithinRadius));
        setRadiusUsed(Number(payload.radiusUsedMeters) || activeRadius);
        if (payload.providerWarning) {
          setMessage(payload.providerWarning);
        } else if (payload.quotaReached) {
          setMessage("Google Places daily quota reached; showing OpenStreetMap results instead.");
        }
      } catch (requestError) {
        if (requestError?.name !== "AbortError") {
          setError(requestError instanceof Error ? requestError.message : "Could not load nearby shops.");
          setShops([]);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [activeRadius, filters, geocodingPlace, hasLocation, lat, lng, parsedQuery.openNow, parsedQuery.placeName, query, resolvedPlaceName, retryCount]);

  const changeLocation = useCallback(() => setPickerOpen(true), []);

  const useCurrentLocation = useCallback(async () => {
    const result = await detectLocation();
    if (!result) setPickerOpen(true);
  }, [detectLocation]);

  const confirmManualLocation = useCallback((next) => {
    if (setManualLocation(next)) {
      setResolvedPlaceName(parsedQuery.placeName ?? "");
      setPickerOpen(false);
    }
  }, [parsedQuery.placeName, setManualLocation]);

  const updateRadius = useCallback((nextRadius) => {
    setRadius(nextRadius);
    const queryWithoutRadius = removeQueryFilter(query, "radius");
    setQuery(`${queryWithoutRadius}${queryWithoutRadius ? " " : ""}within ${formatRadius(nextRadius)}`);
  }, [query]);

  const removeSearchChip = useCallback((kind, key) => {
    setQuery(removeQueryFilter(query, kind, key));
  }, [query]);

  const selectShop = useCallback((shop) => {
    try {
      sessionStorage.setItem("marketplace-selected-shop", JSON.stringify(shop));
      window.location.assign("/#upload");
    } catch (storageError) {
      console.error("Selected print shop could not be saved:", storageError);
      setMessage("Could not start an order. Please try selecting the shop again.");
    }
  }, []);

  const selectMapPin = useCallback((shopId) => {
    setSelectedShopId(shopId);
    window.setTimeout(() => {
      document.getElementById(`shop-result-${shopId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 50);
  }, []);

  const notifyForArea = useCallback(async () => {
    if (!hasLocation) return;
    try {
      const response = await fetch("/api/shops/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ area: areaName || "Selected area", latitude: lat, longitude: lng })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Could not save an alert for this area.");
      setMessage(`We’ll notify you when Zerox shops join near ${areaName}.`);
    } catch (notifyError) {
      setMessage(notifyError instanceof Error ? notifyError.message : "Could not save an alert for this area.");
    }
  }, [areaName, hasLocation, lat, lng]);

  const inviteNearby = useCallback(() => {
    const registrationUrl = new URL("/shop-owner/register", window.location.origin).toString();
    const text = `Know a print shop near ${areaName || "you"}? Invite them to list free on Xeroz: ${registrationUrl}`;
    if (navigator.share) {
      void navigator.share({ title: "Invite a nearby print shop", text, url: registrationUrl })
        .catch((shareError) => {
          if (shareError?.name !== "AbortError") {
            window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
          }
        });
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
    }
  }, [areaName]);

  const showMore = useCallback(() => setVisibleCount((count) => count + 10), []);

  return (
    <section className="bg-[#f7f8fc] px-4 py-6 sm:px-6 sm:py-9">
      <div className="mx-auto max-w-7xl">
        <div className="sticky top-0 z-30 -mx-2 mb-5 bg-[#f7f8fc]/95 px-2 py-2 backdrop-blur">
          <ShopSearchBar value={query} onChange={setQuery} areaName={areaName} onLocationClick={changeLocation} />
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 px-2 text-sm">
            <p className="m-0 flex min-w-0 flex-1 items-center gap-1.5 font-semibold text-[#34384d]">
              <span aria-hidden="true">📍</span>
              <span className="truncate">{areaName ? `${areaName}${source === "ip" ? " (approximate)" : ""}` : "Choose an area to find nearby shops"}</span>
            </p>
            <button type="button" disabled={status === "locating"} onClick={() => void useCurrentLocation()} className="min-h-9 rounded-lg px-2 text-xs font-bold text-brand-blue underline underline-offset-2 disabled:opacity-60">
              {status === "locating" ? "Finding location…" : "Use precise location"}
            </button>
            <button type="button" onClick={changeLocation} className="min-h-9 px-2 text-xs font-bold text-brand-blue underline underline-offset-2">Change</button>
          </div>
          {parsedQuery.services.length > 0 || parsedQuery.radiusMeters || parsedQuery.openNow || parsedQuery.placeName ? (
            <div className="mt-2 flex flex-wrap gap-2 px-2" aria-label="Search filters">
              {parsedQuery.services.map((service) => (
                <button key={service.key} type="button" onClick={() => removeSearchChip("service", service.key)} className="inline-flex min-h-8 items-center gap-1 rounded-full border border-[#dfe3ed] bg-white px-3 text-xs font-semibold text-[#4c5265]">
                  {service.label}<X size={12} aria-hidden="true" />
                </button>
              ))}
              {parsedQuery.radiusMeters !== null && (
                <button type="button" onClick={() => removeSearchChip("radius")} className="inline-flex min-h-8 items-center gap-1 rounded-full border border-[#dfe3ed] bg-white px-3 text-xs font-semibold text-[#4c5265]">
                  within {formatRadius(parsedQuery.radiusMeters)}<X size={12} aria-hidden="true" />
                </button>
              )}
              {parsedQuery.openNow && (
                <button type="button" onClick={() => removeSearchChip("openNow")} className="inline-flex min-h-8 items-center gap-1 rounded-full border border-[#dfe3ed] bg-white px-3 text-xs font-semibold text-[#4c5265]">
                  Open now<X size={12} aria-hidden="true" />
                </button>
              )}
              {parsedQuery.placeName && (
                <button type="button" onClick={() => removeSearchChip("place")} className="inline-flex min-h-8 items-center gap-1 rounded-full border border-[#dfe3ed] bg-white px-3 text-xs font-semibold text-[#4c5265]">
                  {parsedQuery.placeName}<X size={12} aria-hidden="true" />
                </button>
              )}
            </div>
          ) : null}
        </div>

        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mb-1 flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-[#6b638c]">
              <MapPin size={13} aria-hidden="true" />
              {hasLocation ? `Showing results near ${areaName}${source === "ip" ? " (approximate)" : ""}` : "Choose a location to see nearby shops"}
            </p>
            <h1 className="m-0 text-2xl font-extrabold tracking-[-0.03em] text-[#25263c] sm:text-3xl">Xerox shops near me</h1>
          </div>
        </div>

        <div className="mb-5 rounded-2xl border border-[#e6e8ef] bg-white p-3 sm:p-4">
          <FilterChips value={filters} onChange={setFilters} radius={activeRadius} onRadiusChange={updateRadius} sort={sort} onSortChange={setSort} />
        </div>

        {(locationError || message || geocodingPlace) && (
          <p role="status" className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {geocodingPlace ? `Finding ${parsedQuery.placeName}…` : locationError || message}
          </p>
        )}

        {noResultsWithinRadius && hasLocation && (
          <div role="status" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            <p className="m-0 font-semibold">
              {shops.length
                ? `No ${searchDescription} within ${formatRadius(activeRadius)} of ${areaName}. Nearest options are a short distance away:`
                : `No ${searchDescription} within ${formatRadius(activeRadius)} of ${areaName}.`}
            </p>
            {radiusUsed > activeRadius && (
              <p className="mb-0 mt-1 text-xs">
                {shops.length
                  ? `Expanded search to ${formatRadius(radiusUsed)}; each result shows its real distance.`
                  : `No matching shops were found within ${formatRadius(radiusUsed)} either.`}
              </p>
            )}
          </div>
        )}

        {!hasLocation ? (
          <div className="rounded-2xl border border-[#e4e6ed] bg-white px-5 py-10 text-center shadow-sm">
            <MapPin size={28} className="mx-auto mb-3 text-[#8176b8]" aria-hidden="true" />
            <h2 className="mb-2 text-base font-bold text-[#30334a]">Find print shops wherever you are</h2>
            <p className="mb-5 text-sm text-[#626b7d]">Your location is only requested when you choose to use GPS.</p>
            <div className="flex flex-col justify-center gap-2 sm:flex-row">
              <button type="button" disabled={status === "locating"} onClick={() => void useCurrentLocation()} className="min-h-11 rounded-xl bg-brand-coral px-4 py-2 text-sm font-bold text-brand-navy disabled:opacity-60">
                {status === "locating" ? "Finding your location…" : "Use my current location"}
              </button>
              <button type="button" onClick={changeLocation} className="min-h-11 rounded-xl border border-[#dfe3ef] px-4 py-2 text-sm font-bold text-brand-blue hover:bg-brand-ice">
                Choose location manually
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="m-0 text-sm font-semibold text-slate-600">
                {loading ? "Finding nearby shops…" : `${visibleShops.length} nearby ${visibleShops.length === 1 ? "shop" : "shops"}`}
              </p>
              <button type="button" onClick={() => setMapOpen((open) => !open)} className="fixed bottom-5 right-5 z-40 inline-flex min-h-12 items-center gap-2 rounded-full bg-brand-blue px-4 text-sm font-bold text-white shadow-xl lg:hidden">
                {mapOpen ? <X size={17} aria-hidden="true" /> : <Map size={17} aria-hidden="true" />}
                {mapOpen ? "List" : "Map"}
              </button>
            </div>

            <div className={displayMap ? "grid gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(380px,.95fr)]" : "block"}>
              <div className={mapOpen && !desktop ? "hidden" : "min-w-0"}>
                <ResultsList
                  shops={visibleShops}
                  loading={loading}
                  error={error}
                  radius={activeRadius}
                  radiusUsed={radiusUsed}
                  areaName={areaName}
                  visibleCount={visibleCount}
                  onShowMore={showMore}
                  onSelect={selectShop}
                  onHover={setSelectedShopId}
                  onNotify={() => void notifyForArea()}
                  onInvite={inviteNearby}
                  onRetry={() => setRetryCount((count) => count + 1)}
                />
                {provider === "google" && (
                  <p className="mb-0 mt-3 text-right text-xs text-slate-500">
                    Results and places data by <a href={attributionUrl} target="_blank" rel="noreferrer" className="font-semibold underline">Google Maps</a>
                  </p>
                )}
                {provider === "openstreetmap" && (
                  <p className="mb-0 mt-3 text-right text-xs text-slate-500">
                    Map and places data: <a href={attributionUrl} target="_blank" rel="noreferrer" className="font-semibold underline">{attribution || "OpenStreetMap contributors"}</a>
                  </p>
                )}
              </div>
              {displayMap && (
                <aside className={mapOpen && !desktop ? "fixed inset-0 z-30 bg-[#f7f8fc] p-3 pt-20" : "hidden lg:sticky lg:top-24 lg:block lg:h-[calc(100dvh-7rem)]"}>
                  <ShopMap
                    location={{ lat, lng }}
                    shops={visibleShops.slice(0, visibleCount)}
                    selectedShopId={selectedShopId}
                    onShopSelect={selectMapPin}
                  />
                </aside>
              )}
            </div>
          </>
        )}

        <div className="mt-8 rounded-2xl border border-[#e8e5f7] bg-[#f3f1ff] p-5 sm:flex sm:items-center sm:justify-between sm:gap-4">
          <div>
            <h2 className="m-0 text-base font-bold text-[#25263c]">Own a print shop?</h2>
            <p className="mb-0 mt-1 text-sm text-slate-600">List it on Zerox free and reach nearby customers.</p>
          </div>
          <a href="/shop-owner/register" className="mt-3 inline-flex min-h-10 items-center rounded-xl bg-brand-blue px-4 py-2 text-sm font-bold text-white sm:mt-0">List your shop free</a>
        </div>
        <p className="mb-0 mt-5 text-xs leading-5 text-slate-500">
          Business details are listed from public sources. Owners can claim, correct, or remove their listing.
        </p>
      </div>

      {pickerOpen && (
        <LocationPicker
          open
          value={{ lat, lng, areaName }}
          initialError={locationError}
          onUseCurrent={() => void useCurrentLocation()}
          locating={status === "locating"}
          onClose={() => setPickerOpen(false)}
          onConfirm={confirmManualLocation}
        />
      )}
    </section>
  );
}
