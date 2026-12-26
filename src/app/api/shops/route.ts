import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { findNearby } from "@/lib/search";
import { demoShops } from "@/lib/shops";
import { createAdminClient } from "@/lib/supabase/server";

const allowedRadii = new Set([3, 5, 10, 25]);
const allowedSorts = new Set(["nearest", "cheapest", "top_rated", "fastest"]);
const pageSize = 12;
const fallbackRateLimits = new Map<string, { startedAt: number; count: number }>();

type NearbyShopRow = {
  id: string;
  name: string;
  address: string;
  college_name: string | null;
  city: string;
  latitude: number;
  longitude: number;
  distance_meters: number;
  total_count: number;
  services: string[] | null;
  keywords: string[] | null;
  photo_url: string | null;
  is_open: boolean;
  accepting_orders: boolean;
  closing_time: string | null;
  rating: number;
  reviews: number;
  bw: number;
  color: number;
  a3: number;
  binding: number;
  lamination: number;
  ready_in_minutes: number;
};

function readBoolean(value: string | null, name: string) {
  if (value === null || value === "false" || value === "0") return false;
  if (value === "true" || value === "1") return true;
  throw new Error(`${name} must be true or false.`);
}

function validCoordinate(value: number, min: number, max: number) {
  return Number.isFinite(value) && value >= min && value <= max;
}

function formatDistance(meters: number) {
  return meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`;
}

function formatClosingTime(value: string | null) {
  if (!value) return "Open now";
  const [hours, minutes] = value.split(":").map(Number);
  if (!Number.isInteger(hours) || !Number.isInteger(minutes)) return `Open until ${value}`;
  return `Open until ${new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: minutes ? "2-digit" : undefined,
    hour12: true,
    timeZone: "UTC"
  }).format(new Date(Date.UTC(2020, 0, 1, hours, minutes)))}`;
}

function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number) {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const dLat = radians(lat2 - lat1);
  const dLng = radians(lng2 - lng1);
  const a = Math.min(1, Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(dLng / 2) ** 2);
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function isWithinOpenHours(isOpen: boolean, hours: { open?: string; close?: string } | null) {
  if (!isOpen || !hours?.open || !hours.close) return isOpen;
  const validTime = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (!validTime.test(hours.open) || !validTime.test(hours.close)) return isOpen;
  const indiaTime = new Date(Date.now() + 330 * 60 * 1000);
  const currentMinute = indiaTime.getUTCHours() * 60 + indiaTime.getUTCMinutes();
  const [openHour, openMinute] = hours.open.split(":").map(Number);
  const [closeHour, closeMinute] = hours.close.split(":").map(Number);
  const opens = openHour * 60 + openMinute;
  const closes = closeHour * 60 + closeMinute;
  return opens <= closes
    ? currentMinute >= opens && currentMinute < closes
    : currentMinute >= opens || currentMinute < closes;
}

function consumeLocalRateLimit(key: string) {
  const now = Date.now();
  for (const [storedKey, limit] of fallbackRateLimits) {
    if (now - limit.startedAt >= 60_000) fallbackRateLimits.delete(storedKey);
  }
  const current = fallbackRateLimits.get(key);
  if (!current || now - current.startedAt >= 60_000) {
    fallbackRateLimits.set(key, { startedAt: now, count: 1 });
    return 1;
  }
  current.count += 1;
  return current.count;
}

async function searchWithHaversine(
  admin: ReturnType<typeof createAdminClient>,
  options: {
    latitude: number; longitude: number; radiusMeters: number; query: string;
    includeClosed: boolean; openNow: boolean; colour: boolean; a3: boolean;
    binding: boolean; lamination: boolean; rating: number; maxPrice: number | null;
    sort: string; page: number;
  }
) {
  const { data, error } = await admin.from("shops").select(`
    id, name, address, college_name, city, latitude, longitude, services, keywords,
    photo_url, is_open, accepting_orders, opening_hours, ready_in_minutes,
    shop_prices(bw_per_page, color_per_page, a3_multiplier, binding_price, lamination_price),
    reviews(rating)
  `).eq("status", "approved").eq("listing_status", "verified").not("latitude", "is", null).not("longitude", "is", null).limit(1000);
  if (error) throw error;

  const rows = (data ?? []).map((shop) => {
    const distance = distanceMeters(options.latitude, options.longitude, Number(shop.latitude), Number(shop.longitude));
    const prices = Array.isArray(shop.shop_prices) ? shop.shop_prices[0] : shop.shop_prices;
    const reviews = Array.isArray(shop.reviews) ? shop.reviews : [];
    const rating = reviews.length ? reviews.reduce((sum, item) => sum + Number(item.rating), 0) / reviews.length : 0;
    const hoursOpen = isWithinOpenHours(Boolean(shop.is_open), shop.opening_hours);
    return {
      id: shop.id,
      name: shop.name,
      address: shop.address,
      college_name: shop.college_name,
      city: shop.city,
      latitude: Number(shop.latitude),
      longitude: Number(shop.longitude),
      distance_meters: distance,
      services: shop.services ?? [],
      keywords: shop.keywords ?? [],
      photo_url: shop.photo_url,
      is_open: hoursOpen,
      accepting_orders: Boolean(shop.accepting_orders),
      closing_time: shop.opening_hours?.close ?? null,
      rating,
      reviews: reviews.length,
      bw: Number(prices?.bw_per_page ?? 0),
      color: Number(prices?.color_per_page ?? 0),
      a3: Number(prices?.bw_per_page ?? 0) * Number(prices?.a3_multiplier ?? 2),
      binding: Number(prices?.binding_price ?? 0),
      lamination: Number(prices?.lamination_price ?? 0),
      ready_in_minutes: Number(shop.ready_in_minutes ?? 30)
    };
  }).filter((shop) => {
    const services = (shop.services as string[] | null) ?? [];
    const haystack = [
      shop.name, shop.address, shop.college_name, shop.city,
      ...(services ?? []), ...((shop.keywords as string[]) ?? [])
    ].filter(Boolean).join(" ").toLocaleLowerCase();
    return Number.isFinite(shop.latitude) && Number.isFinite(shop.longitude) &&
    shop.distance_meters <= options.radiusMeters &&
      (options.includeClosed || (shop.is_open && shop.accepting_orders)) &&
      (!options.openNow || shop.is_open) &&
      (!options.colour || services.includes("Colour Print")) &&
      (!options.a3 || services.includes("A3 Print")) &&
      (!options.binding || services.includes("Binding") || services.includes("Spiral Binding")) &&
      (!options.lamination || services.includes("Lamination")) &&
      (!options.rating || shop.rating >= options.rating) &&
      (options.maxPrice === null || shop.bw <= options.maxPrice) &&
      (!options.query || haystack.includes(options.query.toLocaleLowerCase()));
  });

  rows.sort((a, b) => {
    if (options.sort === "cheapest") return a.bw - b.bw || a.distance_meters - b.distance_meters;
    if (options.sort === "top_rated") return b.rating - a.rating || a.distance_meters - b.distance_meters;
    if (options.sort === "fastest") return a.ready_in_minutes - b.ready_in_minutes || a.distance_meters - b.distance_meters;
    return a.distance_meters - b.distance_meters;
  });

  const total = rows.length;
  return rows.slice((options.page - 1) * pageSize, options.page * pageSize)
    .map((shop) => ({ ...shop, total_count: total }));
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const params = url.searchParams;
  const rawQuery = params.get("q") ?? params.get("query") ?? "";
  const query = rawQuery.trim().replace(/\s+/g, " ");
  if (query.length > 120 || /[\u0000-\u001f\u007f]/.test(query)) {
    return NextResponse.json({ error: "Search text must be 120 characters or fewer." }, { status: 400 });
  }

  const rawLatitude = params.get("lat");
  const rawLongitude = params.get("lng");
  if (rawLatitude === null || rawLongitude === null) {
    return NextResponse.json({ error: "Provide both latitude and longitude." }, { status: 400 });
  }
  const latitude = rawLatitude.trim() ? Number(rawLatitude) : NaN;
  const longitude = rawLongitude.trim() ? Number(rawLongitude) : NaN;
  if (!validCoordinate(latitude, -90, 90) || !validCoordinate(longitude, -180, 180)) {
    return NextResponse.json({ error: "A valid latitude and longitude are required." }, { status: 400 });
  }

  const radius = Number(params.get("radius") ?? 3);
  const page = Number(params.get("page") ?? 1);
  const sort = params.get("sort") ?? "nearest";
  const rating = Number(params.get("rating") ?? 0);
  const maxPriceValue = params.get("maxPrice");
  const maxPrice = maxPriceValue === null || maxPriceValue === "" ? null : Number(maxPriceValue);
  if (!allowedRadii.has(radius)) {
    return NextResponse.json({ error: "Radius must be 3, 5, 10, or 25 km." }, { status: 400 });
  }
  if (!Number.isInteger(page) || page < 1 || page > 1000) {
    return NextResponse.json({ error: "Page must be a positive integer." }, { status: 400 });
  }
  if (!allowedSorts.has(sort)) {
    return NextResponse.json({ error: "Choose a supported sort order." }, { status: 400 });
  }
  if (!Number.isFinite(rating) || rating < 0 || rating > 5 ||
      (maxPrice !== null && (!Number.isFinite(maxPrice) || maxPrice < 0 || maxPrice > 10000))) {
    return NextResponse.json({ error: "Shop filters are invalid." }, { status: 400 });
  }

  let includeClosed: boolean;
  let openNow: boolean;
  let colour: boolean;
  let a3: boolean;
  let binding: boolean;
  let lamination: boolean;
  try {
    includeClosed = readBoolean(params.get("includeClosed"), "includeClosed");
    openNow = readBoolean(params.get("openNow") ?? params.get("open"), "openNow");
    colour = readBoolean(params.get("colour"), "colour");
    a3 = readBoolean(params.get("a3"), "a3");
    binding = readBoolean(params.get("binding"), "binding");
    lamination = readBoolean(params.get("lamination"), "lamination");
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Shop filters are invalid." }, { status: 400 });
  }

  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "false") {
    const radii = page === 1
      ? [radius, ...[3, 5, 10, 25].filter((candidate) => candidate > radius)]
      : [radius];
    const { results, expandedTo } = findNearby(demoShops, latitude, longitude, {
      radii,
      filters: {
        includeClosed,
        openNow,
        colour,
        a3,
        binding,
        lamination,
        rating,
        maxPrice
      },
      query,
      sort
    });
    const pageResults = results.slice((page - 1) * pageSize, page * pageSize);
    return NextResponse.json({
      shops: pageResults,
      results: pageResults,
      total: results.length,
      page,
      pageSize,
      radiusUsed: expandedTo,
      expandedTo
    }, { headers: { "Cache-Control": "private, no-store" } });
  }

  try {
    const admin = createAdminClient();
    const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    const clientIp = request.headers.get("x-real-ip")?.trim() || forwardedFor || "unknown";
    const keyHash = createHash("sha256").update(clientIp).digest("hex");
    const { data: requestCount, error: rateError } = await admin.rpc("consume_shop_search_rate_limit", {
      p_key_hash: keyHash
    });
    if (rateError && process.env.NODE_ENV === "development") {
      console.warn("Database shop-search rate limit unavailable; using process-local fallback:", rateError.message);
    }
    const checkedRequestCount = rateError ? consumeLocalRateLimit(keyHash) : Number(requestCount);
    if (checkedRequestCount > 60) {
      return NextResponse.json(
        { error: "Too many shop searches. Please wait a minute and try again." },
        { status: 429, headers: { "Retry-After": "60" } }
      );
    }

    const { data: platformConfig, error: configError } = await admin.from("platform_config")
      .select("fee_type, fee_value").eq("singleton", true).maybeSingle();
    if (configError) throw configError;

    const searchRadii = page === 1
      ? [radius, ...[3, 5, 10, 25].filter((candidate) => candidate > radius)]
      : [radius];
    let rows: NearbyShopRow[] = [];
    let radiusUsed = radius;
    for (const candidateRadius of searchRadii) {
      const { data, error } = await admin.rpc("search_shops_nearby", {
        p_lat: latitude,
        p_lng: longitude,
        p_radius_m: candidateRadius * 1000,
        p_query: query || null,
        p_include_closed: includeClosed,
        p_open_now: openNow,
        p_colour: colour,
        p_a3: a3,
        p_binding: binding,
        p_lamination: lamination,
        p_min_rating: rating,
        p_max_price: maxPrice,
        p_sort: sort,
        p_page: page,
        p_page_size: pageSize
      });

      if (error) {
        if (process.env.NODE_ENV === "development") {
          console.warn("PostGIS shop search unavailable; retrying with Haversine:", error.message);
        }
        rows = await searchWithHaversine(admin, {
          latitude,
          longitude,
          radiusMeters: candidateRadius * 1000,
          query,
          includeClosed,
          openNow,
          colour,
          a3,
          binding,
          lamination,
          rating,
          maxPrice,
          sort,
          page
        }) as NearbyShopRow[];
      } else {
        rows = (data ?? []) as NearbyShopRow[];
      }
      radiusUsed = candidateRadius;
      if (rows.length || page > 1) break;
    }
    const shops: Array<{ id: string; distanceMeters: number; distanceKm: number; [key: string]: unknown }> = rows.map((shop) => {
      const distanceMeters = Number(shop.distance_meters);
      const readyInMinutes = Number(shop.ready_in_minutes);
      return {
        id: shop.id,
        name: shop.name,
        area: [shop.college_name, shop.address, shop.city].filter(Boolean).join(" · "),
        latitude: Number(shop.latitude),
        longitude: Number(shop.longitude),
        distance: formatDistance(distanceMeters),
        distanceMeters,
        distanceKm: Number((distanceMeters / 1000).toFixed(2)),
        rating: Number(shop.rating),
        reviews: Number(shop.reviews),
        hours: shop.is_open ? formatClosingTime(shop.closing_time) : "Closed",
        closingTime: shop.closing_time,
        isOpen: shop.is_open,
        acceptingOrders: shop.accepting_orders,
        services: shop.services ?? [],
        keywords: shop.keywords ?? [],
        photoUrl: shop.photo_url,
        bw: Number(shop.bw),
        color: Number(shop.color),
        a3: Number(shop.a3),
        doubleDiscount: 0.1,
        binding: Number(shop.binding),
        lamination: Number(shop.lamination),
        readyIn: `${readyInMinutes} min`,
        readyInMinutes
      };
    });
    let importedShops: typeof shops = [];
    const canIncludeUnclaimed = page === 1 && sort === "nearest" && !openNow && !colour && !a3 && !binding && !lamination &&
      rating === 0 && maxPrice === null;
    if (canIncludeUnclaimed) {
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
      const normalizedQuery = query.toLocaleLowerCase().replace(/\bnear\s+me\b/gi, "").replace(/\bshops?\b/gi, "").trim();
      importedShops = (importedRows ?? []).flatMap((shop) => {
        const shopLatitude = Number(shop.latitude);
        const shopLongitude = Number(shop.longitude);
        if (!validCoordinate(shopLatitude, -90, 90) || !validCoordinate(shopLongitude, -180, 180)) return [];
        const metersAway = distanceMeters(latitude, longitude, shopLatitude, shopLongitude);
        const searchText = `${shop.name} ${shop.address} ${shop.city}`.toLocaleLowerCase();
        if (metersAway > radiusUsed * 1000 || (normalizedQuery && !searchText.includes(normalizedQuery))) return [];
        const distanceKm = metersAway / 1000;
        return [{
          id: shop.id,
          name: shop.name,
          area: [shop.address, shop.city].filter(Boolean).join(" · "),
          latitude: shopLatitude,
          longitude: shopLongitude,
          distance: formatDistance(metersAway),
          distanceMeters: metersAway,
          distanceKm: Number(distanceKm.toFixed(2)),
          phone: shop.phone,
          mapUrl: `https://www.google.com/maps/dir/?api=1&destination=${shopLatitude},${shopLongitude}`,
          rating: 0,
          reviews: 0,
          hours: null,
          closingTime: null,
          isOpen: null,
          acceptingOrders: false,
          services: [],
          keywords: [],
          photoUrl: null,
          bw: null,
          color: null,
          a3: null,
          doubleDiscount: null,
          binding: null,
          lamination: null,
          readyIn: null,
          readyInMinutes: null,
          source: "imported",
          listingStatus: "unclaimed"
        }];
      });
    }
    shops.push(...importedShops);
    if (sort === "nearest") shops.sort((a, b) => a.distanceMeters - b.distanceMeters);

    return NextResponse.json({
      shops,
      total: Number(rows[0]?.total_count ?? 0) + importedShops.length,
      page,
      pageSize,
      radiusUsed,
      platformFee: platformConfig
        ? { type: platformConfig.fee_type, value: Number(platformConfig.fee_value) }
        : undefined
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("GET /api/shops failed:", error);
    const message = error instanceof Error ? error.message : "";
    if (/Supabase server credentials are not configured/.test(message)) {
      return NextResponse.json({
        error: "Live shop search is not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
      }, { status: 503 });
    }
    if (/does not exist|schema cache|could not find the function/i.test(message)) {
      return NextResponse.json({
        error: "Nearby-shop database setup is incomplete. Run supabase/schema.sql and supabase/nearby-search.sql, then apply the shop seed."
      }, { status: 503 });
    }
    return NextResponse.json({ error: "Could not load nearby shops. Check the server logs for details." }, { status: 500 });
  }
}
