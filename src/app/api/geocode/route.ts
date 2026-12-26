import { NextResponse } from "next/server";

const userAgent = "PrintMarketplace/1.0 (https://github.com/tkannan0708/MYPRINT)";

type NominatimSearchResult = {
  address?: Record<string, string>;
  display_name: string;
  lat: string;
  lon: string;
};

function isCoordinate(value: number, min: number, max: number) {
  return Number.isFinite(value) && value >= min && value <= max;
}

function areaLabel(address: Record<string, string>, fallback: string) {
  const area = address.neighbourhood ?? address.suburb ?? address.city_district ??
    address.town ?? address.city ?? address.village ?? address.county;
  const state = address.state ?? address.region;
  if (area && state && area !== state) return `${area}, ${state}`;
  const parts = fallback.split(",").map((part) => part.trim()).filter(Boolean);
  if (parts.length >= 3 && /^india$/i.test(parts.at(-1) ?? "")) return `${parts[0]}, ${parts.at(-2)}`;
  return area ?? fallback;
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const query = params.get("q")?.trim();
  const rawLat = params.get("lat");
  const rawLng = params.get("lng");

  if (query !== undefined && query !== null) {
    if (query.length < 2 || query.length > 160 || /[\u0000-\u001f\u007f]/.test(query)) {
      return NextResponse.json({ error: "Enter a location between 2 and 160 characters." }, { status: 400 });
    }
    try {
      const url = new URL("https://nominatim.openstreetmap.org/search");
      url.search = new URLSearchParams({
        q: query,
        format: "jsonv2",
        addressdetails: "1",
        limit: "5"
      }).toString();
      const response = await fetch(url, {
        headers: { "User-Agent": userAgent, "Accept-Language": "en" },
        next: { revalidate: 3600 }
      });
      if (!response.ok) throw new Error(`OpenStreetMap search returned ${response.status}.`);
      const results = await response.json() as NominatimSearchResult[];
      const locations = results.map((item) => ({
          label: areaLabel(item.address ?? {}, item.display_name),
          displayName: item.display_name,
          latitude: Number(item.lat),
          longitude: Number(item.lon)
        })).filter((item) => isCoordinate(item.latitude, -90, 90) && isCoordinate(item.longitude, -180, 180));
      return NextResponse.json(
        { results: locations },
        { headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" } }
      );
    } catch (error) {
      console.error("GET /api/geocode search failed:", error);
      return NextResponse.json({ error: "Location search is temporarily unavailable. Choose a city or move the map pin." }, { status: 502 });
    }
  }

  const latitude = rawLat === null ? NaN : Number(rawLat);
  const longitude = rawLng === null ? NaN : Number(rawLng);
  if (!isCoordinate(latitude, -90, 90) || !isCoordinate(longitude, -180, 180)) {
    return NextResponse.json({ error: "Provide valid latitude and longitude coordinates." }, { status: 400 });
  }
  try {
    const url = new URL("https://nominatim.openstreetmap.org/reverse");
    url.search = new URLSearchParams({
      lat: String(latitude),
      lon: String(longitude),
      format: "jsonv2",
      addressdetails: "1"
    }).toString();
    const response = await fetch(url, {
      headers: { "User-Agent": userAgent, "Accept-Language": "en" },
      next: { revalidate: 3600 }
    });
    if (!response.ok) throw new Error(`OpenStreetMap reverse geocoding returned ${response.status}.`);
    const result = await response.json();
    const label = areaLabel(result.address ?? {}, result.display_name ?? `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
    return NextResponse.json(
      { label },
      { headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" } }
    );
  } catch (error) {
    console.error("GET /api/geocode reverse failed:", error);
    return NextResponse.json({ error: "Could not identify this area. You can still confirm the map pin." }, { status: 502 });
  }
}
