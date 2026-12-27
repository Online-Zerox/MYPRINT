import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const shops = [
  { name: "SUN XEROX", address: "26/56, opp. A V Theater, Dharmapuri, Tamil Nadu 636701", area: "Dharmapuri", city: "Dharmapuri", pincode: "636701" },
  { name: "Naveen Mobiles & Xerox Shop", address: "CK Srinivasa Rao St, Dharmapuri, Tamil Nadu 636701", area: "Dharmapuri", city: "Dharmapuri", pincode: "636701" },
  { name: "I Print Xerox", address: "Kandasamy Vathiyar St, Dharmapuri, Tamil Nadu 636701", area: "Dharmapuri", city: "Dharmapuri", pincode: "636701" },
  { name: "KRISH XEROX & STATIONERY", address: "3/295A, Krishnagiri Main Road (Pachamuthu College Bus Stop), Muthupatti, Nallanahalli, Tamil Nadu 636801", area: "Nallanahalli", city: "Dharmapuri", pincode: "636801" },
  { name: "RAJESH XEROX", address: "No. 1, Basement, P.N. Towers, Kandasamy Vathiyar St, opp. Canara Bank, Dharmapuri, Tamil Nadu 636701", area: "Dharmapuri", city: "Dharmapuri", pincode: "636701" },
  { name: "Devi Sri Xerox", address: "Erikarai Road, Pidamaneri Rd, V G Palayam, Dharmapuri, Tamil Nadu 636701", area: "V G Palayam", city: "Dharmapuri", pincode: "636701" },
  { name: "Sri Sivasakthi Xerox", address: "Broker Office, Santhai Pettai Road, Dharmapuri, Tamil Nadu 636701", area: "Dharmapuri", city: "Dharmapuri", pincode: "636701" },
  { name: "VEL STUDIO", address: "Opp. Collectorate, Dharmapuri, Virupakshipuram, Tamil Nadu 636705", area: "Virupakshipuram", city: "Dharmapuri", pincode: "636705" },
  { name: "Surya Press", address: "1st Floor, 14A, P.R. Sundaram Street, opp. Town School, Dharmapuri, Tamil Nadu 636701", area: "Dharmapuri", city: "Dharmapuri", pincode: "636701" },
  { name: "ishwarya graphics", address: "5-A Narasimma, Arumuga Achari St, near Town BSNL Office Back Side, Dharmapuri, Tamil Nadu 636701", area: "Dharmapuri", city: "Dharmapuri", pincode: "636701" }
];

const townCenter = { latitude: 12.13, longitude: 78.16 };
const maxExpectedDistanceKm = 25;
const sleep = (milliseconds) => new Promise((resolvePromise) => setTimeout(resolvePromise, milliseconds));
let lastNominatimRequestAt = 0;

function distanceKm(a, b) {
  const radians = (degrees) => degrees * Math.PI / 180;
  const dLat = radians(b.latitude - a.latitude);
  const dLng = radians(b.longitude - a.longitude);
  const value = Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}

function normalize(value) {
  return value.normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function buildAttempts(shop) {
  const landmark = shop.address.match(/\(([^)]+)\)/)?.[1]?.trim();
  const addressWithoutNumberOrBracketedText = shop.address
    .replace(/\([^)]*\)/g, " ")
    .replace(/^\s*(?:no\.?\s*)?[\d/-]+[a-z]?\s*,?\s*/i, "")
    .replace(/\s+/g, " ")
    .trim();
  return [
    { label: "full address", query: `${shop.address}, India` },
    { label: "shop name + area + pincode", query: `${shop.name}, ${shop.area}, ${shop.pincode}, Tamil Nadu, India` },
    ...(landmark ? [{ label: "bracketed landmark + city", query: `${landmark}, ${shop.city}, Tamil Nadu, India` }] : []),
    { label: "address without house number/bracketed text", query: `${addressWithoutNumberOrBracketedText}, India` }
  ];
}

async function lookupWithGoogle(query) {
  const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
  url.searchParams.set("address", query);
  url.searchParams.set("key", process.env.GOOGLE_GEOCODING_API_KEY);
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`Google Geocoding returned HTTP ${response.status}`);
  const payload = await response.json();
  if (payload.status !== "OK" || !payload.results?.length) throw new Error(`Google Geocoding: ${payload.status ?? "no results"}`);
  return payload.results.map((result) => {
    const component = (type) => result.address_components?.find((item) => item.types.includes(type))?.long_name;
    return {
      latitude: Number(result.geometry.location.lat),
      longitude: Number(result.geometry.location.lng),
      matchedAddress: result.formatted_address,
      postcode: result.address_components?.find((item) => item.types.includes("postal_code"))?.long_name ?? null,
      city: component("locality") ?? component("administrative_area_level_3") ?? "",
      confidence: result.geometry.location_type,
      precise: result.types.some((type) => ["premise", "street_address", "establishment"].includes(type))
    };
  });
}

async function lookupWithNominatim(query) {
  const wait = Math.max(0, 1000 - (Date.now() - lastNominatimRequestAt));
  if (wait) await sleep(wait);
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("namedetails", "1");
  url.searchParams.set("limit", "5");
  url.searchParams.set("q", query);
  const response = await fetch(url, {
    headers: {
      "User-Agent": "XerozShopListingGeocoder/1.0 (public business listing geocoding)",
      "Accept-Language": "en"
    },
    signal: AbortSignal.timeout(15000)
  });
  lastNominatimRequestAt = Date.now();
  if (!response.ok) throw new Error(`Nominatim returned HTTP ${response.status}`);
  const results = await response.json();
  return results.map((candidate) => {
    const address = candidate.address ?? {};
    return {
      latitude: Number(candidate.lat),
      longitude: Number(candidate.lon),
      matchedAddress: candidate.display_name,
      postcode: address.postcode ?? null,
      city: address.city ?? address.town ?? address.village ?? address.municipality ?? "",
      confidence: candidate.type ?? candidate.addresstype ?? "unknown",
      precise: Boolean(address.house_number || candidate.type === "shop" || candidate.type === "commercial")
    };
  });
}

async function applyToSupabase(results) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("--apply requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");

  for (const result of results) {
    if (!result.latitude || !result.longitude) continue;
    const endpoint = new URL("/rest/v1/shops", url);
    endpoint.searchParams.set("name", `eq.${result.name}`);
    endpoint.searchParams.set("pincode", `eq.${result.pincode}`);
    endpoint.searchParams.set("source", "eq.manual_import");
    const response = await fetch(endpoint, {
      method: "PATCH",
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        Prefer: "return=representation"
      },
      body: JSON.stringify({
        latitude: result.latitude,
        longitude: result.longitude,
        needs_manual_pin: result.needsManualPin
      }),
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) throw new Error(`Could not update ${result.name}: Supabase returned HTTP ${response.status}.`);
    const updated = await response.json();
    if (updated.length !== 1) {
      throw new Error(`Expected one seeded row for ${result.name} (${result.pincode}); found ${updated.length}.`);
    }
    console.log(`Stored coordinates for ${result.name}${result.needsManualPin ? " (manual pin review required)" : ""}.`);
  }
}

async function main() {
  const useGoogle = Boolean(process.env.GOOGLE_GEOCODING_API_KEY);
  const lookup = useGoogle
    ? (attempt) => lookupWithGoogle(attempt.query)
    : (attempt) => lookupWithNominatim(attempt.query);
  const results = [];

  for (const shop of shops) {
    let result = null;
    let coarseMatch = null;
    let lastFailure = "No matching result within 25 km";
    const attemptsTried = [];
    try {
      for (const [index, attempt] of buildAttempts(shop).entries()) {
        let candidates;
        try {
          candidates = await lookup(attempt);
        } catch (error) {
          lastFailure = error instanceof Error ? error.message : "Geocoding request failed";
          attemptsTried.push({ number: index + 1, label: attempt.label, resultCount: 0, error: lastFailure });
          console.log(`${shop.name}: attempt ${index + 1} (${attempt.label}) failed: ${lastFailure}`);
          continue;
        }

        const inRange = candidates
          .filter((candidate) => Number.isFinite(candidate.latitude) && Number.isFinite(candidate.longitude))
          .map((candidate) => ({
            ...candidate,
            distanceFromDharmapuriKm: Number(distanceKm(townCenter, candidate).toFixed(1))
          }))
          .filter((candidate) =>
            candidate.distanceFromDharmapuriKm <= maxExpectedDistanceKm &&
            (!candidate.postcode || candidate.postcode === shop.pincode)
          );
        const preciseMatch = inRange.find((candidate) => candidate.precise);
        attemptsTried.push({
          number: index + 1,
          label: attempt.label,
          resultCount: candidates.length,
          acceptableCount: inRange.length,
          preciseMatch: Boolean(preciseMatch)
        });
        if (!preciseMatch) {
          lastFailure = candidates.length ? "No result within 25 km with a matching postcode" : "No matching result";
          if (inRange.length && !coarseMatch) {
            coarseMatch = { candidate: inRange[0], attempt: attempt.label };
            lastFailure = "Only a street or area-level match was found";
          }
          console.log(`${shop.name}: attempt ${index + 1} (${attempt.label}) ${inRange.length ? "matched only an area or street; trying the next fallback" : "returned no acceptable result."}`);
          continue;
        }

        result = {
          ...shop,
          ...preciseMatch,
          successfulAttempt: attempt.label,
          attemptsTried,
          needsManualPin: false,
          manualPinReason: ""
        };
        console.log(`${shop.name}: attempt ${index + 1} succeeded (${attempt.label}) at ${preciseMatch.latitude}, ${preciseMatch.longitude} (${preciseMatch.distanceFromDharmapuriKm} km from town center)`);
        break;
      }
    } catch (error) {
      lastFailure = error instanceof Error ? error.message : "Geocoding failed";
      console.error(`${shop.name}: geocoding error: ${lastFailure}`);
    }
    if (!result && coarseMatch) {
      result = {
        ...shop,
        ...coarseMatch.candidate,
        successfulAttempt: null,
        lastAreaMatchAttempt: coarseMatch.attempt,
        attemptsTried,
        needsManualPin: true,
        manualPinReason: "Only a street or area-level match was found; verify the exact shop entrance"
      };
      console.error(`${shop.name}: NEEDS MANUAL PIN — ${result.manualPinReason}`);
    }
    if (!result) {
      result = {
        ...shop,
        latitude: null,
        longitude: null,
        matchedAddress: null,
        postcode: null,
        city: null,
        confidence: null,
        successfulAttempt: null,
        attemptsTried,
        distanceFromDharmapuriKm: null,
        needsManualPin: true,
        manualPinReason: lastFailure
      };
      console.error(`${shop.name}: NEEDS MANUAL PIN — ${lastFailure}`);
    }
    results.push(result);
  }

  const outputPath = resolve("supabase/dharmapuri-geocoding-results.json");
  await writeFile(outputPath, `${JSON.stringify({ provider: useGoogle ? "google" : "nominatim", generatedAt: new Date().toISOString(), shops: results }, null, 2)}\n`);
  const needingPins = results.filter((result) => result.needsManualPin);
  console.log(`\nWrote ${outputPath}`);
  console.log(`Manual pins required (${needingPins.length}): ${needingPins.map((result) => `${result.name} — ${result.address} (${result.manualPinReason || "verify exact business location"})`).join("\n  ") || "none"}`);
  if (process.argv.includes("--apply")) await applyToSupabase(results);
}

await main();
