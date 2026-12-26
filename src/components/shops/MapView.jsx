"use client";

import { MapPin } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import { loadGoogleMaps } from "@/lib/google-maps";
import { BRAND_COLORS } from "@/config/brand.config";

const hasGoogleKey = Boolean(process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY);
const googleAuthFailureHandlers = new Set();
let previousGoogleAuthFailure;

function dispatchGoogleAuthFailure() {
  if (typeof previousGoogleAuthFailure === "function") previousGoogleAuthFailure();
  googleAuthFailureHandlers.forEach((handler) => handler());
}

function markerElement(text, selected = false) {
  const background = selected ? BRAND_COLORS.coral : BRAND_COLORS.violet;
  return `<span style="display:grid;place-items:center;width:30px;height:30px;border:2px solid white;border-radius:50%;background:${background};color:white;font-size:12px;font-weight:700;box-shadow:0 2px 8px #0004">${text}</span>`;
}

export default function MapView({
  location,
  shops = [],
  onLocationChange,
  onShopSelect,
  onShopAction,
  selectedShopId,
  picker = false,
  className = ""
}) {
  const mapElement = useRef(null);
  const mapInstance = useRef(null);
  const markers = useRef([]);
  const pinMarker = useRef(null);
  const onLocationChangeRef = useRef(onLocationChange);
  const onShopSelectRef = useRef(onShopSelect);
  const [mapType, setMapType] = useState("loading");
  const [mapError, setMapError] = useState("");

  useEffect(() => {
    onLocationChangeRef.current = onLocationChange;
    onShopSelectRef.current = onShopSelect;
  }, [onLocationChange, onShopSelect]);

  useEffect(() => {
    let active = true;
    let googleClickListener;

    async function initializeOpenStreetMap() {
      const { default: L } = await import("leaflet");
      if (!active || !mapElement.current) return;
      const map = L.map(mapElement.current, { scrollWheelZoom: false })
        .setView([location.lat, location.lng], picker ? 15 : 13);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(map);
      mapInstance.current = { kind: "leaflet", map, library: L };
      setMapType("leaflet");
      window.setTimeout(() => map.invalidateSize(), 100);
      map.on("click", (event) => {
        if (!picker || !pinMarker.current) return;
        pinMarker.current.setLatLng(event.latlng);
        onLocationChangeRef.current?.({ lat: event.latlng.lat, lng: event.latlng.lng });
      });
    }

    async function initializeMap() {
      if (hasGoogleKey) {
        try {
          const maps = await loadGoogleMaps();
          if (active && maps && mapElement.current) {
            const map = new maps.Map(mapElement.current, {
              center: { lat: location.lat, lng: location.lng },
              zoom: picker ? 15 : 13,
              mapTypeControl: false,
              streetViewControl: false,
              fullscreenControl: false,
              gestureHandling: "cooperative"
            });
            mapInstance.current = { kind: "google", map, library: maps };
            googleClickListener = map.addListener("click", (event) => {
              if (!picker || !event.latLng || !pinMarker.current) return;
              pinMarker.current.setPosition(event.latLng);
              onLocationChangeRef.current?.({ lat: event.latLng.lat(), lng: event.latLng.lng() });
            });
            setMapType("google");
            return;
          }
        } catch (error) {
          if (process.env.NODE_ENV !== "production") {
            console.debug("Google Maps unavailable; using OpenStreetMap:", error);
          }
        }
      }

      try {
        await initializeOpenStreetMap();
      } catch (error) {
        if (active) {
          if (process.env.NODE_ENV !== "production") {
            console.error("OpenStreetMap could not be initialized:", error);
          }
          setMapError("The map could not be loaded. Search for a location or choose a city instead.");
          setMapType("error");
        }
      }
    }

    const handleGoogleAuthFailure = () => {
      if (!active) return;
      if (process.env.NODE_ENV !== "production") {
        console.debug("Google Maps authorization failed; switching to OpenStreetMap.");
      }
      googleClickListener?.remove();
      if (mapInstance.current?.kind === "google") {
        markers.current.forEach((marker) => marker.setMap(null));
      }
      mapInstance.current = null;
      markers.current = [];
      pinMarker.current = null;
      setMapType("loading");
      void initializeOpenStreetMap().catch((error) => {
        if (active) {
          if (process.env.NODE_ENV !== "production") {
            console.error("OpenStreetMap could not be initialized:", error);
          }
          setMapError("The map could not be loaded. Search for a location or choose a city instead.");
          setMapType("error");
        }
      });
    };
    if (googleAuthFailureHandlers.size === 0) {
      previousGoogleAuthFailure = window.gm_authFailure;
      window.gm_authFailure = dispatchGoogleAuthFailure;
    }
    googleAuthFailureHandlers.add(handleGoogleAuthFailure);

    void initializeMap();
    return () => {
      active = false;
      googleAuthFailureHandlers.delete(handleGoogleAuthFailure);
      if (googleAuthFailureHandlers.size === 0 && window.gm_authFailure === dispatchGoogleAuthFailure) {
        window.gm_authFailure = previousGoogleAuthFailure;
        previousGoogleAuthFailure = undefined;
      }
      googleClickListener?.remove();
      if (mapInstance.current?.kind === "leaflet") mapInstance.current.map.remove();
      mapInstance.current = null;
      markers.current = [];
      pinMarker.current = null;
    };
  }, []);

  useEffect(() => {
    const instance = mapInstance.current;
    if (!instance) return;

    if (instance.kind === "google") {
      instance.map.setCenter({ lat: location.lat, lng: location.lng });
    } else {
      instance.map.panTo([location.lat, location.lng], { animate: true });
    }

    if (instance.kind === "google") {
      markers.current.forEach((marker) => marker.setMap(null));
      const nextMarkers = [];
      const { map, library: maps } = instance;
      if (picker) {
        const pin = new maps.Marker({
          map,
          position: { lat: location.lat, lng: location.lng },
          draggable: true,
          title: "Drag to fine-tune your location",
          label: { text: "You", color: "#ffffff", fontWeight: "700" }
        });
        pin.addListener("dragend", (event) => {
          if (event.latLng) onLocationChangeRef.current?.({ lat: event.latLng.lat(), lng: event.latLng.lng() });
        });
        pinMarker.current = pin;
        nextMarkers.push(pin);
      }
      shops.forEach((shop, index) => {
        if (!Number.isFinite(shop.latitude) || !Number.isFinite(shop.longitude)) return;
        const unclaimed = shop.source === "imported" || shop.listingStatus === "unclaimed";
        const marker = new maps.Marker({
          map,
          position: { lat: shop.latitude, lng: shop.longitude },
          title: shop.name,
          label: { text: String(index + 1), color: "#ffffff", fontWeight: "700" },
          icon: {
            path: maps.SymbolPath.CIRCLE,
            scale: shop.id === selectedShopId ? 17 : 14,
            fillColor: shop.id === selectedShopId ? BRAND_COLORS.coral : unclaimed ? "#94a3b8" : BRAND_COLORS.violet,
            fillOpacity: 1,
            strokeColor: "#ffffff",
            strokeWeight: 2
          }
        });
        marker.addListener("click", () => onShopSelectRef.current?.(shop.id));
        nextMarkers.push(marker);
      });
      markers.current = nextMarkers;
      return;
    }

    const { map, library: L } = instance;
    markers.current.forEach((marker) => marker.remove());
    const nextMarkers = [];
    if (picker) {
      const pin = L.marker([location.lat, location.lng], {
        draggable: true,
        icon: L.divIcon({ className: "", html: markerElement("You"), iconSize: [30, 30], iconAnchor: [15, 15] })
      }).addTo(map);
      pin.on("dragend", () => {
        const point = pin.getLatLng();
        onLocationChangeRef.current?.({ lat: point.lat, lng: point.lng });
      });
      pinMarker.current = pin;
      nextMarkers.push(pin);
    }
    shops.forEach((shop, index) => {
      if (!Number.isFinite(shop.latitude) || !Number.isFinite(shop.longitude)) return;
      const unclaimed = shop.source === "imported" || shop.listingStatus === "unclaimed";
      const marker = L.marker([shop.latitude, shop.longitude], {
        icon: L.divIcon({
          className: "",
          html: unclaimed && shop.id !== selectedShopId
            ? `<span style="display:grid;place-items:center;width:30px;height:30px;border:2px solid white;border-radius:50%;background:#94a3b8;color:white;font-size:12px;font-weight:700;box-shadow:0 2px 8px #0004">${index + 1}</span>`
            : markerElement(String(index + 1), shop.id === selectedShopId),
          iconSize: [30, 30],
          iconAnchor: [15, 15]
        }),
        title: shop.name
      }).addTo(map);
      marker.on("click", () => onShopSelectRef.current?.(shop.id));
      nextMarkers.push(marker);
    });
    markers.current = nextMarkers;
  }, [location.lat, location.lng, mapType, picker, selectedShopId, shops]);

  const selectedShop = shops.find((shop) => shop.id === selectedShopId);

  return (
    <div className={`relative min-h-[300px] overflow-hidden rounded-2xl border border-[#e4e6ed] bg-[#f0f2f7] ${className}`}>
      <div ref={mapElement} className="absolute inset-0" aria-label={picker ? "Map to select your location" : "Map of nearby print shops"} />
      {mapError && (
        <div className="absolute inset-0 z-10 grid place-items-center bg-[#f4f5f8] p-6 text-center">
          <div className="max-w-sm">
            <MapPin size={24} className="mx-auto mb-2 text-brand-violet" aria-hidden="true" />
            <p className="m-0 text-sm leading-6 text-[#636b7d]">{mapError}</p>
          </div>
        </div>
      )}
      {mapType === "loading" && <div className="absolute inset-0 z-10 grid place-items-center bg-[#f4f5f8] text-sm text-[#727b8f]">Loading map…</div>}
      {selectedShop && !picker && (
        <article className="absolute bottom-8 left-3 right-3 z-[1000] rounded-xl border border-[#e4e6ed] bg-white p-3 shadow-lg sm:left-auto sm:w-72">
          <h3 className="m-0 text-sm font-bold text-[#24233b]">{selectedShop.name}</h3>
          <p className="mb-0 mt-1 text-xs text-[#737b8e]">{selectedShop.area ?? selectedShop.address}</p>
          {onShopAction && selectedShop.source !== "imported" && selectedShop.listingStatus !== "unclaimed" && (
            <button type="button" className="mt-2 text-xs font-bold text-brand-blue" onClick={() => onShopAction(selectedShop)}>
              View shop details
            </button>
          )}
        </article>
      )}
    </div>
  );
}
