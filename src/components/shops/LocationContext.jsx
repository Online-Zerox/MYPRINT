"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { reverseGeocode } from "@/lib/google-maps";

const STORAGE_KEY = "marketplace-location";
const DEFAULT_OPTIONS = { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 };
/**
 * @typedef {{
 *   lat: number | null,
 *   lng: number | null,
 *   areaName: string,
 *   source: "gps" | "manual" | "ip" | null,
 *   status: "idle" | "locating" | "ready" | "denied" | "error",
 *   error: string | null,
 *   permissionState: string,
 *   detectLocation: () => Promise<{lat: number, lng: number, areaName: string, source: "gps" | "manual" | "ip"} | null>,
 *   setManualLocation: (location: {lat: number, lng: number, areaName: string}) => boolean,
 *   clearLocation: () => void
 * }} LocationContextValue
 */
const LocationContext = createContext(/** @type {LocationContextValue | null} */ (null));

function isValidSavedLocation(value) {
  return value !== null &&
    typeof value === "object" &&
    typeof value.lat === "number" &&
    Number.isFinite(value.lat) &&
    value.lat >= -90 &&
    value.lat <= 90 &&
    typeof value.lng === "number" &&
    Number.isFinite(value.lng) &&
    value.lng >= -180 &&
    value.lng <= 180 &&
    typeof value.areaName === "string" &&
    value.areaName.trim().length > 0 &&
    ["gps", "manual", "ip"].includes(value.source);
}

function getCurrentPosition(options) {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

function locationErrorMessage(error) {
  if (error.code === 1) {
    return "Location is blocked. Tap the lock icon in the address bar, set Location to Allow, then retry. Or choose your location manually.";
  }
  if (error.code === 2) return "We couldn't detect your location. Choose your location manually.";
  if (error.code === 3) return "Location took too long. Retry or choose your location manually.";
  return "We couldn't detect your location. Choose your location manually.";
}

export function LocationProvider({ children }) {
  const [location, setLocation] = useState({
    lat: null,
    lng: null,
    areaName: "",
    source: null,
    status: "idle",
    error: null
  });
  const [permissionState, setPermissionState] = useState("unknown");

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
      if (isValidSavedLocation(saved)) {
        setLocation({ ...saved, status: "ready", error: null });
      } else if (saved !== null) {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (error) {
      console.warn("Saved location could not be restored:", error);
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (storageError) {
        console.warn("Invalid saved location could not be removed:", storageError);
      }
    }
  }, []);

  const storeLocation = useCallback((next) => {
    const saved = {
      lat: next.lat,
      lng: next.lng,
      areaName: next.areaName,
      source: next.source
    };
    setLocation({ ...saved, status: "ready", error: null });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch (error) {
      console.warn("Location could not be persisted:", error);
    }
    return saved;
  }, []);

  const setManualLocation = useCallback(({ lat, lng, areaName }) => {
    const next = {
      lat: Number(lat),
      lng: Number(lng),
      areaName: typeof areaName === "string" ? areaName.trim() : "",
      source: "manual"
    };
    if (!isValidSavedLocation(next)) {
      setLocation((current) => ({ ...current, status: "error", error: "Choose a valid location to continue." }));
      return false;
    }
    storeLocation(next);
    return true;
  }, [storeLocation]);

  const clearLocation = useCallback(() => {
    setLocation({
      lat: null,
      lng: null,
      areaName: "",
      source: null,
      status: "idle",
      error: null
    });
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.warn("Saved location could not be cleared:", error);
    }
  }, []);

  const detectLocation = useCallback(async () => {
    if (typeof window === "undefined") return null;
    if (!window.isSecureContext) {
      const error = "Location requires a secure connection. Open this site over HTTPS or localhost, or choose your location manually.";
      setLocation((current) => ({ ...current, status: "error", error }));
      return null;
    }
    if (!("geolocation" in navigator)) {
      const error = "Location is unavailable in this browser. Choose your location manually.";
      setLocation((current) => ({ ...current, status: "error", error }));
      return null;
    }

    setLocation((current) => ({ ...current, status: "locating", error: null }));
    try {
      if (navigator.permissions?.query) {
        try {
          const permission = await navigator.permissions.query({ name: "geolocation" });
          setPermissionState(permission.state);
          if (permission.state === "denied") {
            const error = "Location is blocked. Tap the lock icon in the address bar, set Location to Allow, then retry. Or choose your location manually.";
            setLocation((current) => ({ ...current, status: "denied", error }));
            return null;
          }
        } catch (error) {
          setPermissionState("unsupported");
          if (process.env.NODE_ENV !== "production") {
            console.debug("[LocationProvider] Permissions API unavailable; requesting location directly.", error);
          }
        }
      } else {
        setPermissionState("unsupported");
      }

      let position;
      try {
        position = await getCurrentPosition(DEFAULT_OPTIONS);
      } catch (error) {
        if (error.code !== 3) throw error;
        position = await getCurrentPosition({ ...DEFAULT_OPTIONS, enableHighAccuracy: false });
      }

      const lat = position.coords.latitude;
      const lng = position.coords.longitude;
      if (!Number.isFinite(lat) || lat < -90 || lat > 90 ||
          !Number.isFinite(lng) || lng < -180 || lng > 180) {
        throw new Error("The browser returned invalid location coordinates.");
      }
      let areaName = "Your current location";
      try {
        areaName = await reverseGeocode(lat, lng) || areaName;
      } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.debug("[LocationProvider] Reverse geocoding failed; keeping coordinates.", error);
        }
      }

      const saved = storeLocation({ lat, lng, areaName, source: "gps" });
      if (navigator.permissions?.query) {
        try {
          const permission = await navigator.permissions.query({ name: "geolocation" });
          setPermissionState(permission.state);
        } catch {
          setPermissionState("unsupported");
        }
      }
      return saved;
    } catch (error) {
      const code = typeof error?.code === "number" ? error.code : 0;
      const message = locationErrorMessage({ code });
      setLocation((current) => ({
        ...current,
        status: code === 1 ? "denied" : "error",
        error: message
      }));
      return null;
    } finally {
      setLocation((current) => current.status === "locating"
        ? { ...current, status: current.lat !== null && current.lng !== null ? "ready" : "error" }
        : current);
    }
  }, [storeLocation]);

  const value = useMemo(() => ({
    ...location,
    permissionState,
    detectLocation,
    setManualLocation,
    clearLocation
  }), [clearLocation, detectLocation, location, permissionState, setManualLocation]);

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

/** @returns {LocationContextValue} */
export function useLocation() {
  const context = useContext(LocationContext);
  if (!context) throw new Error("useLocation must be used within a LocationProvider.");
  return context;
}
