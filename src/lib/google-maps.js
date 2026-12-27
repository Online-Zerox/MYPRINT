let googleMapsPromise;

// Load Maps only when a configured browser key is available.
export function loadGoogleMaps() {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  if (!apiKey || typeof window === "undefined") return Promise.resolve(null);
  if (window.google?.maps) return Promise.resolve(window.google.maps);
  if (googleMapsPromise) return googleMapsPromise;

  googleMapsPromise = new Promise((resolve, reject) => {
    const callbackName = "__marketplaceGoogleMapsReady";
    window[callbackName] = () => resolve(window.google?.maps ?? null);
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&callback=${callbackName}`;
    script.async = true;
    script.defer = true;
    script.onerror = () => {
      googleMapsPromise = null;
      reject(new Error("Google Maps could not be loaded. Check the API key and enabled APIs."));
    };
    document.head.appendChild(script);
  });
  return googleMapsPromise;
}

export async function reverseGeocode(latitude, longitude) {
  const response = await fetch(`/api/geocode?lat=${encodeURIComponent(latitude)}&lng=${encodeURIComponent(longitude)}`, {
    cache: "no-store"
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error ?? "Reverse geocoding is unavailable.");
  return payload.label;
}
