import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { parseNearbyQuery, providerSearchText, queryMatchesServices } from "@/lib/nearby-query";
import { demoShops } from "@/lib/shops";
import { createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const maximumRadiusKm = 25;
const googleFieldMask = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.location",
  "places.primaryTypeDisplayName",
  "places.utcOffsetMinutes",
  "places.rating",
  "places.userRatingCount",
  "places.currentOpeningHours",
  "places.nationalPhoneNumber",
  "places.websiteUri",
  "places.googleMapsUri",
  "places.photos.name",
  "places.photos.authorAttributions"
].join(",");
const osmCache = new Map<string, { expiresAt: number; shops: any[] }>();

type SearchFilters = {
  openNow: boolean;
  colour: boolean;
  a3: boolean;
  binding: boolean;
  lamination: boolean;
  topRated: boolean;
  zeroxOnly: boolean;
};

type RegisteredShopRow = {
  id: string;
  name: string;
  address: string;
  college_name: string | null;
  city: string;
  latitude: number;
  longitude: number;
  distance_meters: number;
  services: string[] | null;
  keywords: string[] | null;
  photo_url: string | null;
  is_open: boolean;
  accepting_orders: boolean;
  closing_time: string | null;
  phone: string | null;
  rating: number;
  reviews: number;
  bw: number;
  color: number;
  a3: number;
  binding: number;
  lamination: number;
  ready_in_minutes: number;
};

function validCoordinate(value: number, min: number, max: number) {
  return Number.isFinite(value) && value >= min && value <= max;
}

function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number) {
  const radians = (value: number) => value * Math.PI / 180;
  const dLat = radians(lat2 - lat1);
  const dLng = radians(lng2 - lng1);
  const a = Math.min(1, Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(dLng / 2) ** 2);
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function normalizeText(value: string) {
  return value.normalize("NFKD").toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function hasShopServices(services: string[], parsedQuery: ReturnType<typeof parseNearbyQuery>, filters: SearchFilters) {
  const required = [...parsedQuery.services];
  if (filters.colour && !required.some((service) => service.key === "colour")) required.push({ key: "colour", label: "Colour print" });
  if (filters.a3 && !required.some((service) => service.key === "a3")) required.push({ key: "a3", label: "A3" });
  if (filters.binding && !required.some((service) => service.key === "binding")) required.push({ key: "binding", label: "Binding" });
  if (filters.lamination && !required.some((service) => service.key === "lamination")) required.push({ key: "lamination", label: "Lamination" });
  return queryMatchesServices({ ...parsedQuery, services: required }, services);
}

function matchesImportedName(name: string, address: string, parsedQuery: ReturnType<typeof parseNearbyQuery>, filters: SearchFilters) {
  if (filters.openNow || parsedQuery.openNow || filters.topRated ||
      filters.colour || filters.a3 || filters.binding || filters.lamination || filters.zeroxOnly) return false;
  const searchText = normalizeText(`${name} ${address}`);
  const knownNames: Record<string, string[]> = {
    xerox: ["xerox", "photocopy", "copy", "நகல்", "ஜெராக்ஸ்"],
    printout: ["printout", "print", "பிரிண்ட்"],
    colour: ["colour print", "color print"],
    lamination: ["lamination"],
    binding: ["binding"],
    a3: ["a3"],
    "passport-photo": ["passport photo"]
  };
  return parsedQuery.services.every(({ key }) =>
    knownNames[key].some((term) => searchText.includes(normalizeText(term)))
  );
}

function matchesExternalFilters(shop: any, filters: SearchFilters) {
  if (filters.zeroxOnly) return false;
  if (filters.openNow && shop.isOpen !== true) return false;
  if (filters.topRated && Number(shop.rating) < 4) return false;
  const services = (shop.services ?? []).map((service: string) => service.toLocaleLowerCase());
  if (filters.colour && !services.some((service: string) => service.includes("colour") || service.includes("color"))) return false;
  if (filters.a3 && !services.some((service: string) => service.includes("a3"))) return false;
  if (filters.binding && !services.some((service: string) => service.includes("binding"))) return false;
  if (filters.lamination && !services.some((service: string) => service.includes("lamination"))) return false;
  return true;
}

function formatOpening(hours: any, utcOffsetMinutes = 330) {
  if (typeof hours?.openNow !== "boolean") return "Hours not provided";
  const periods = Array.isArray(hours.periods) ? hours.periods : [];
  const placeTime = new Date(Date.now() + utcOffsetMinutes * 60_000);
  const today = placeTime.getUTCDay();
  const currentMinute = placeTime.getUTCHours() * 60 + placeTime.getUTCMinutes();
  const formatTime = (hour: number, minute: number) =>
    `${hour % 12 || 12}${minute ? `:${String(minute).padStart(2, "0")}` : ""} ${hour >= 12 ? "PM" : "AM"}`;
  if (hours.openNow) {
    const nextClose = periods
      .map((period: any) => period?.close)
      .filter((close: any) => close && Number.isInteger(close.day) && typeof close.hour === "number")
      .map((close: any) => ({
        ...close,
        dayDelta: (close.day - today + 7) % 7,
        minuteOfDay: close.hour * 60 + (close.minute ?? 0)
      }))
      .filter((close: any) => close.dayDelta > 0 || close.minuteOfDay > currentMinute)
      .sort((a: any, b: any) => a.dayDelta - b.dayDelta || a.minuteOfDay - b.minuteOfDay)[0];
    return nextClose ? `Open · closes ${formatTime(nextClose.hour, nextClose.minute ?? 0)}` : "Open now";
  }
  const nextOpen = periods
    .map((period: any) => period?.open)
    .filter((open: any) => open && Number.isInteger(open.day) && typeof open.hour === "number")
    .map((open: any) => ({
      ...open,
      dayDelta: (open.day - today + 7) % 7,
      minuteOfDay: open.hour * 60 + (open.minute ?? 0)
    }))
    .filter((open: any) => open.dayDelta > 0 || open.minuteOfDay > currentMinute)
    .sort((a: any, b: any) =>
      a.dayDelta - b.dayDelta || a.minuteOfDay - b.minuteOfDay
    )[0];
  if (!nextOpen) return "Closed";
  return `Closed · opens ${formatTime(nextOpen.hour, nextOpen.minute ?? 0)}`;
}

function mapRegisteredShop(shop: RegisteredShopRow) {
  const distanceKm = shop.distance_meters / 1000;
  let openingText = shop.is_open ? "Open now" : "Closed";
  if (shop.is_open && shop.closing_time) {
    const [hour, minute] = shop.closing_time.split(":").map(Number);
    if (Number.isInteger(hour) && Number.isInteger(minute)) {
      const opensAt = new Intl.DateTimeFormat("en", {
        hour: "numeric",
        minute: minute ? "2-digit" : undefined,
        timeZone: "UTC"
      }).format(new Date(Date.UTC(2020, 0, 1, hour, minute)));
      openingText = shop.is_open ? `Open · closes ${opensAt}` : `Closed · opens ${opensAt}`;
    }
  }
  return {
    id: shop.id,
    externalId: null,
    source: "zerox" as const,
    shopType: "Print shop",
    name: shop.name,
    address: [shop.college_name, shop.address, shop.city].filter(Boolean).join(", "),
    latitude: Number(shop.latitude),
    longitude: Number(shop.longitude),
    distanceKm: Number(distanceKm.toFixed(2)),
    distance: distanceKm < 1 ? `${Math.round(shop.distance_meters)} m` : `${distanceKm.toFixed(1)} km`,
    rating: Number(shop.rating) || 0,
    reviewCount: Number(shop.reviews) || 0,
    isOpen: Boolean(shop.is_open),
    openingText,
    phone: shop.phone,
    website: null,
    mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${shop.name} ${shop.address} ${shop.city}`)}`,
    photoUrl: shop.photo_url,
    photoAttributions: [],
    services: shop.services ?? [],
    acceptingOrders: Boolean(shop.accepting_orders),
    bw: Number(shop.bw) || 0,
    color: Number(shop.color) || 0,
    a3: Number(shop.a3) || 0,
    binding: Number(shop.binding) || 0,
    lamination: Number(shop.lamination) || 0,
    readyInMinutes: Number(shop.ready_in_minutes) || 30
  };
}

async function registeredShops(
  latitude: number,
  longitude: number,
  radius: number,
  parsedQuery: ReturnType<typeof parseNearbyQuery>,
  filters: SearchFilters
) {
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "false") {
    return demoShops
      .map((shop) => {
        const meters = distanceMeters(latitude, longitude, shop.latitude ?? NaN, shop.longitude ?? NaN);
        const distanceKm = meters / 1000;
        const normalizedQuery = normalizeText(parsedQuery.queryText);
        const searchText = normalizeText([shop.name, shop.area, ...(shop.services ?? []), ...(shop.keywords ?? [])].join(" "));
        if (distanceKm > radius || (normalizedQuery && !searchText.includes(normalizedQuery)) ||
            !hasShopServices(shop.services ?? [], parsedQuery, filters) ||
            ((filters.openNow || parsedQuery.openNow) && shop.isOpen !== true) ||
            (filters.topRated && Number(shop.rating) < 4)) return null;
        return {
          ...shop,
          id: shop.id,
          externalId: null,
          source: "zerox" as const,
          shopType: "Print shop",
          address: shop.area,
          latitude: shop.latitude!,
          longitude: shop.longitude!,
          distanceKm: Number(distanceKm.toFixed(2)),
          distance: distanceKm < 1 ? `${Math.round(meters)} m` : `${distanceKm.toFixed(1)} km`,
          reviewCount: shop.reviews,
          openingText: shop.isOpen === false ? "Closed" : shop.hours,
          phone: null,
          website: null,
          mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shop.name)}`,
          photoAttributions: [],
          acceptingOrders: shop.acceptingOrders !== false,
          readyInMinutes: shop.readyInMinutes ?? 30
        };
      })
      .filter((shop): shop is NonNullable<typeof shop> => shop !== null);
  }

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("search_shops_nearby", {
    p_lat: latitude,
    p_lng: longitude,
    p_radius_m: radius * 1000,
    p_query: parsedQuery.queryText || null,
    p_include_closed: true,
    p_open_now: filters.openNow || parsedQuery.openNow,
    p_colour: filters.colour || parsedQuery.services.some((service) => service.key === "colour"),
    p_a3: filters.a3 || parsedQuery.services.some((service) => service.key === "a3"),
    p_binding: filters.binding || parsedQuery.services.some((service) => service.key === "binding"),
    p_lamination: filters.lamination || parsedQuery.services.some((service) => service.key === "lamination"),
    p_min_rating: 0,
    p_max_price: null,
    p_sort: "nearest",
    p_page: 1,
    p_page_size: 100
  });
  if (error) throw error;
  const rows = (data ?? []) as RegisteredShopRow[];
  const { data: contacts, error: contactError } = rows.length
    ? await admin.from("shops").select("id, phone").in("id", rows.map((shop) => shop.id))
    : { data: [], error: null };
  if (contactError) throw contactError;
  const phoneById = new Map((contacts ?? []).map((shop) => [shop.id, shop.phone]));
  const registered = rows
    .map((shop) => mapRegisteredShop({ ...shop, phone: phoneById.get(shop.id) ?? null }))
    .filter((shop) => hasShopServices(shop.services, parsedQuery, filters) &&
      (!(filters.openNow || parsedQuery.openNow) || shop.isOpen) &&
      (!filters.topRated || shop.rating >= 4));

  if (filters.zeroxOnly) return registered;
  const { data: importedRows, error: importedError } = await admin.from("shops")
    .select("id, name, address, city, phone, latitude, longitude")
    .eq("source", "manual_import")
    .eq("listing_status", "unclaimed")
    .eq("is_hidden", false)
    .eq("needs_manual_pin", false)
    .not("latitude", "is", null)
    .not("longitude", "is", null)
    .limit(500);
  if (importedError) throw importedError;
  const normalizedQuery = normalizeText(parsedQuery.queryText);
  const imported = (importedRows ?? []).flatMap((shop) => {
    const lat = Number(shop.latitude);
    const lng = Number(shop.longitude);
    if (!validCoordinate(lat, -90, 90) || !validCoordinate(lng, -180, 180)) return [];
    const meters = distanceMeters(latitude, longitude, lat, lng);
    if (meters > radius * 1000) return [];
    const searchText = normalizeText([shop.name, shop.address, shop.city].join(" "));
    if ((normalizedQuery && !searchText.includes(normalizedQuery)) ||
        !matchesImportedName(shop.name, shop.address, parsedQuery, filters)) return [];
    const distanceKm = meters / 1000;
    return [{
      id: shop.id,
      externalId: null,
      source: "imported" as const,
      shopType: null,
      listingStatus: "unclaimed",
      name: shop.name,
      address: shop.address,
      latitude: lat,
      longitude: lng,
      distanceKm: Number(distanceKm.toFixed(2)),
      distance: distanceKm < 1 ? `${Math.round(meters)} m` : `${distanceKm.toFixed(1)} km`,
      rating: 0,
      reviewCount: 0,
      isOpen: null,
      openingText: null,
      phone: shop.phone,
      website: null,
      mapUrl: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
      photoUrl: null,
      photoAttributions: [],
      services: [],
      acceptingOrders: false,
      bw: null,
      color: null,
      a3: null,
      binding: null,
      lamination: null,
      readyInMinutes: null
    }];
  });
  return [...registered, ...imported];
}

function safePhotoName(value: unknown) {
  if (typeof value !== "string" || !/^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_=-]+$/.test(value)) return null;
  return value;
}

async function searchGoogle(query: string, latitude: number, longitude: number, radius: number) {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) throw new Error("GOOGLE_PLACES_API_KEY is not configured.");
  const quotaLimit = Number(process.env.GOOGLE_PLACES_DAILY_QUOTA ?? 500);
  if (!Number.isInteger(quotaLimit) || quotaLimit < 1 || quotaLimit > 10000) {
    throw new Error("GOOGLE_PLACES_DAILY_QUOTA must be an integer between 1 and 10000.");
  }

  // The SQL RPC is the shared, atomic daily cap; Google place content stays request-scoped.
  const admin = createAdminClient();
  const { data: quotaCount, error: quotaError } = await admin.rpc("consume_google_places_daily_quota", {
    p_daily_limit: quotaLimit
  });
  if (quotaError) throw new Error(`Could not enforce the Google Places daily quota: ${quotaError.message}`);
  if (!quotaCount) return null;

  const response = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": key,
      "X-Goog-FieldMask": googleFieldMask
    },
    body: JSON.stringify({
      textQuery: query || "xerox photocopy shop",
      locationBias: { circle: { center: { latitude, longitude }, radius: radius * 1000 } },
      maxResultCount: 20,
      languageCode: "en",
      regionCode: "IN"
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000)
  });
  if (!response.ok) throw new Error(`Google Places returned ${response.status}.`);
  const payload = await response.json();
  return (payload.places ?? []).flatMap((place: any) => {
    if (typeof place.id !== "string" || typeof place.displayName?.text !== "string") return [];
    const lat = Number(place.location?.latitude);
    const lng = Number(place.location?.longitude);
    if (!validCoordinate(lat, -90, 90) || !validCoordinate(lng, -180, 180)) return [];
    const meters = distanceMeters(latitude, longitude, lat, lng);
    if (meters > radius * 1000) return [];
    const photo = Array.isArray(place.photos) ? place.photos[0] : null;
    const photoName = safePhotoName(photo?.name);
    const distanceKm = meters / 1000;
    return [{
      id: `google-${place.id}`,
      externalId: place.id,
      source: "google" as const,
      shopType: place.primaryTypeDisplayName?.text ?? null,
      name: place.displayName.text,
      address: place.formattedAddress ?? "",
      latitude: lat,
      longitude: lng,
      distanceKm: Number(distanceKm.toFixed(2)),
      distance: distanceKm < 1 ? `${Math.round(meters)} m` : `${distanceKm.toFixed(1)} km`,
      rating: Number(place.rating) || 0,
      reviewCount: Number(place.userRatingCount) || 0,
      isOpen: typeof place.currentOpeningHours?.openNow === "boolean" ? place.currentOpeningHours.openNow : null,
      openingText: formatOpening(place.currentOpeningHours, Number(place.utcOffsetMinutes) || 330),
      phone: place.nationalPhoneNumber ?? null,
      website: place.websiteUri ?? null,
      mapUrl: place.googleMapsUri ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.displayName.text)}`,
      photoUrl: photoName ? `/api/shops/nearby/photo?name=${encodeURIComponent(photoName)}` : null,
      photoAttributions: (photo?.authorAttributions ?? []).map((item: any) => ({
        name: typeof item.displayName === "string" ? item.displayName : "",
        uri: typeof item.uri === "string" ? item.uri : ""
      })),
      services: [],
      acceptingOrders: false,
      bw: 0,
      color: 0,
      a3: 0,
      binding: 0,
      lamination: 0,
      readyInMinutes: null
    }];
  });
}

async function searchOpenStreetMap(latitude: number, longitude: number, radius: number) {
  const cacheKey = `${latitude.toFixed(6)}:${longitude.toFixed(6)}:${radius}`;
  const cached = osmCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.shops;
  if (cached) osmCache.delete(cacheKey);

  const query = `[out:json][timeout:15];(nwr["shop"="copyshop"](around:${radius * 1000},${latitude},${longitude});nwr["shop"="stationery"](around:${radius * 1000},${latitude},${longitude}););out center tags 80;`;
  const response = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "Zerox/1.0" },
    body: new URLSearchParams({ data: query }),
    cache: "no-store",
    signal: AbortSignal.timeout(18000)
  });
  if (!response.ok) throw new Error(`OpenStreetMap Overpass returned ${response.status}.`);
  const payload = await response.json();
  const shops = (payload.elements ?? []).flatMap((element: any) => {
    const tags = element.tags ?? {};
    const shopType = tags.shop;
    const serviceTags = Object.entries(tags)
      .filter(([key, value]) => key.startsWith("service:") && value === "yes")
      .map(([key]) => key.slice(8).replaceAll("_", " "));
    const name = typeof tags.name === "string" ? tags.name : shopType === "copyshop" ? "Copy shop" : "Stationery shop";
    const likelyPrintShop = shopType === "copyshop" ||
      [...serviceTags, name, tags.description ?? ""].join(" ").toLowerCase().match(/print|copy|xerox|photocopy/);
    if (!likelyPrintShop) return [];
    const lat = Number(element.lat ?? element.center?.lat);
    const lng = Number(element.lon ?? element.center?.lon);
    if (!validCoordinate(lat, -90, 90) || !validCoordinate(lng, -180, 180)) return [];
    const meters = distanceMeters(latitude, longitude, lat, lng);
    if (meters > radius * 1000) return [];
    const address = [
      tags["addr:housenumber"], tags["addr:street"], tags["addr:suburb"],
      tags["addr:city"] ?? tags["addr:town"]
    ].filter(Boolean).join(", ") || "Address not provided";
    const distanceKm = meters / 1000;
    return [{
      id: `osm-${element.type}-${element.id}`,
      externalId: `${element.type}/${element.id}`,
      source: "osm" as const,
      shopType: shopType === "copyshop" ? "Copy shop" : shopType === "stationery" ? "Stationery shop" : null,
      name,
      address,
      latitude: lat,
      longitude: lng,
      distanceKm: Number(distanceKm.toFixed(2)),
      distance: distanceKm < 1 ? `${Math.round(meters)} m` : `${distanceKm.toFixed(1)} km`,
      rating: 0,
      reviewCount: 0,
      isOpen: null,
      openingText: tags.opening_hours ? `Hours: ${tags.opening_hours}` : "Hours not provided",
      phone: tags.phone ?? null,
      website: tags.website ?? null,
      mapUrl: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
      photoUrl: null,
      photoAttributions: [],
      services: [...new Set(serviceTags)],
      acceptingOrders: false,
      bw: 0,
      color: 0,
      a3: 0,
      binding: 0,
      lamination: 0,
      readyInMinutes: null
    }];
  });
  if (osmCache.size >= 100) {
    const oldestKey = osmCache.keys().next().value;
    if (oldestKey) osmCache.delete(oldestKey);
  }
  // OSM data may be briefly cached; Google Places content is never cached here.
  osmCache.set(cacheKey, { expiresAt: Date.now() + 60_000, shops });
  return shops;
}

function removeDuplicates(registered: any[], external: any[]) {
  const accepted = [...registered];
  return external.filter((candidate) => {
    const normalizedName = normalizeText(candidate.name);
    const duplicate = accepted.some((shop) =>
      normalizeText(shop.name) === normalizedName &&
      distanceMeters(shop.latitude, shop.longitude, candidate.latitude, candidate.longitude) < 50
    );
    if (duplicate) return false;
    accepted.push(candidate);
    return true;
  });
}

function readFilter(params: URLSearchParams, name: string) {
  const value = params.get(name);
  if (value === null || value === "false" || value === "0") return false;
  if (value === "true" || value === "1") return true;
  throw new Error(`${name} must be true or false.`);
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const rawLat = params.get("lat");
  const rawLng = params.get("lng");
  const lat = rawLat === null || !rawLat.trim() ? NaN : Number(rawLat);
  const lng = rawLng === null || !rawLng.trim() ? NaN : Number(rawLng);
  const requestedRadiusParameter = Number(params.get("radius") ?? 3);
  const query = (params.get("q") ?? "").trim().replace(/\s+/g, " ");
  const parsedQuery = parseNearbyQuery(query);
  const requestedRadiusKm = parsedQuery.radiusMeters === null
    ? requestedRadiusParameter
    : parsedQuery.radiusMeters / 1000;
  if (!validCoordinate(lat, -90, 90) || !validCoordinate(lng, -180, 180)) {
    return NextResponse.json({ error: "Provide valid latitude and longitude coordinates." }, { status: 400 });
  }
  if (!Number.isFinite(requestedRadiusKm) || requestedRadiusKm < 0.1 || requestedRadiusKm > maximumRadiusKm) {
    return NextResponse.json({ error: "Radius must be between 100 metres and 25 kilometres." }, { status: 400 });
  }
  if (query.length > 120 || /[\u0000-\u001f\u007f]/.test(query)) {
    return NextResponse.json({ error: "Search text must be 120 characters or fewer." }, { status: 400 });
  }

  let filters: SearchFilters;
  try {
    filters = {
      openNow: readFilter(params, "openNow"),
      colour: readFilter(params, "colour"),
      a3: readFilter(params, "a3"),
      binding: readFilter(params, "binding"),
      lamination: readFilter(params, "lamination"),
      topRated: readFilter(params, "topRated"),
      zeroxOnly: readFilter(params, "zeroxOnly")
    };
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Shop filters are invalid." }, { status: 400 });
  }

  try {
    if (process.env.NEXT_PUBLIC_DEMO_MODE === "false") {
      const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
      const clientIp = request.headers.get("x-real-ip")?.trim() || forwardedFor || "unknown";
      const keyHash = createHash("sha256").update(clientIp).digest("hex");
      const { data: requestCount, error: rateError } = await createAdminClient()
        .rpc("consume_shop_search_rate_limit", { p_key_hash: keyHash });
      if (rateError) throw rateError;
      if (Number(requestCount) > 60) {
        return NextResponse.json(
          { error: "Too many shop searches. Please wait a minute and try again." },
          { status: 429, headers: { "Retry-After": "60" } }
        );
      }
    }

    const externalFilters = { ...filters, openNow: filters.openNow || parsedQuery.openNow };
    const registered = await registeredShops(
      lat,
      lng,
      maximumRadiusKm,
      parsedQuery,
      filters
    );
    let external: any[] = [];
    let provider: "google" | "openstreetmap" | "registered" = filters.zeroxOnly ? "registered" : "openstreetmap";
    let quotaReached = false;
    let providerWarning: string | null = null;
    if (!filters.zeroxOnly) {
      try {
        if (process.env.GOOGLE_PLACES_API_KEY) {
          const googleResults = await searchGoogle(providerSearchText(parsedQuery), lat, lng, maximumRadiusKm);
          if (googleResults === null) {
            quotaReached = true;
            provider = "openstreetmap";
            external = await searchOpenStreetMap(lat, lng, maximumRadiusKm);
          } else {
            provider = "google";
            external = googleResults;
          }
        } else {
          external = await searchOpenStreetMap(lat, lng, maximumRadiusKm);
        }
      } catch (sourceError) {
        if (!registered.length) throw sourceError;
        console.warn("External shop search unavailable; returning registered shops only:", sourceError);
        provider = "registered";
        providerWarning = "External nearby listings are temporarily unavailable; showing Xeroz marketplace listings only.";
      }
    }

    const externalShops = removeDuplicates(registered, external)
      .filter((shop) => matchesExternalFilters(shop, externalFilters))
      .filter((shop) => provider !== "openstreetmap" || !parsedQuery.services.length ||
        queryMatchesServices(parsedQuery, [...(shop.services ?? []), shop.name, shop.shopType ?? ""]));
    const allShops = [...registered, ...externalShops];
    const shopsWithinRequestedRadius = allShops.filter((shop) => shop.distanceKm <= requestedRadiusKm);
    const noResultsWithinRadius = shopsWithinRequestedRadius.length === 0;
    let radiusUsedKm = requestedRadiusKm;
    if (noResultsWithinRadius) {
      const expansionRadii = [3, 5, 10, 25].filter((candidate) => candidate > requestedRadiusKm);
      radiusUsedKm = maximumRadiusKm;
      for (const candidate of expansionRadii) {
        if (allShops.filter((shop) => shop.distanceKm <= candidate).length >= 3) {
          radiusUsedKm = candidate;
          break;
        }
      }
    }

    const sourceRank = (shop: any) => shop.source === "zerox" ? 0 : shop.source === "imported" ? 1 : 2;
    const shops = allShops
      .filter((shop) => shop.distanceKm <= radiusUsedKm)
      .sort((a, b) => sourceRank(a) - sourceRank(b) || a.distanceKm - b.distanceKm);
    return NextResponse.json({
      shops,
      provider,
      quotaReached,
      providerWarning,
      total: shops.length,
      requestedRadiusMeters: Math.round(requestedRadiusKm * 1000),
      radiusUsed: radiusUsedKm,
      radiusUsedMeters: Math.round(radiusUsedKm * 1000),
      shopsWithinRequestedRadius: shopsWithinRequestedRadius.length,
      noResultsWithinRadius,
      expanded: radiusUsedKm > requestedRadiusKm,
      attribution: provider === "google"
        ? "Google Maps"
        : provider === "openstreetmap" ? "© OpenStreetMap contributors" : "",
      attributionUrl: provider === "google"
        ? "https://maps.google.com/"
        : provider === "openstreetmap" ? "https://www.openstreetmap.org/copyright" : ""
    }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch (error) {
    console.error("GET /api/shops/nearby failed:", error);
    const message = error instanceof Error ? error.message : "";
    if (/Supabase server credentials are not configured/.test(message)) {
      return NextResponse.json({
        error: "Live shop search is not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
      }, { status: 503 });
    }
    if (/search_shops_nearby|schema cache|does not exist|daily quota|quota is not configured/i.test(message)) {
      return NextResponse.json({
        error: "Nearby-shop setup is incomplete. Apply supabase/schema.sql and supabase/nearby-search.sql, then configure the server-only Places key if using Google."
      }, { status: 503 });
    }
    return NextResponse.json({ error: "Could not load nearby shops. Try again shortly." }, { status: 502 });
  }
}
