import type { Shop } from "@/lib/shops";

type NearbyFilters = {
  includeClosed: boolean;
  openNow: boolean;
  colour: boolean;
  a3: boolean;
  binding: boolean;
  lamination: boolean;
  rating: number;
  maxPrice: number | null;
};

type NearbyShop = Shop & {
  distanceKm: number;
  distanceMeters: number;
  distance: string;
};

type FindNearbyOptions = {
  radii: number[];
  filters: NearbyFilters;
  query: string;
  sort: string;
};

export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const toRad = (degrees: number) => degrees * Math.PI / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.min(1,
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  );
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

export function findNearby(
  shops: readonly Shop[],
  userLat: number,
  userLng: number,
  { radii, filters, query, sort }: FindNearbyOptions
): { results: NearbyShop[]; expandedTo: number } {
  const withDistance = shops.map((shop) => {
    const distance = distanceKm(userLat, userLng, shop.latitude ?? NaN, shop.longitude ?? NaN);
    return {
      ...shop,
      distanceKm: distance,
      distanceMeters: distance * 1000,
      distance: distance < 1 ? `${Math.round(distance * 1000)} m` : `${distance.toFixed(1)} km`
    };
  });
  const normalizedQuery = query.toLocaleLowerCase();
  let results: NearbyShop[] = [];
  let expandedTo = radii[0] ?? 0;

  for (const radius of radii) {
    results = withDistance.filter((shop) => {
      const services = shop.services ?? [];
      const searchText = [
        shop.name, shop.area, ...(shop.keywords ?? []), ...services
      ].join(" ").toLocaleLowerCase();
      return shop.distanceKm <= radius &&
        (filters.includeClosed || (shop.isOpen !== false && shop.acceptingOrders !== false)) &&
        (!filters.openNow || shop.isOpen !== false) &&
        (!filters.colour || services.includes("Colour Print")) &&
        (!filters.a3 || services.includes("A3 Print")) &&
        (!filters.binding || services.includes("Binding") || services.includes("Spiral Binding")) &&
        (!filters.lamination || services.includes("Lamination")) &&
        (!filters.rating || shop.rating >= filters.rating) &&
        (filters.maxPrice === null || shop.bw <= filters.maxPrice) &&
        (!normalizedQuery || searchText.includes(normalizedQuery));
    });
    expandedTo = radius;
    if (results.length) break;
  }

  results.sort((a, b) => {
    if (sort === "cheapest") return a.bw - b.bw || a.distanceMeters - b.distanceMeters;
    if (sort === "top_rated") return b.rating - a.rating || a.distanceMeters - b.distanceMeters;
    if (sort === "fastest") return (a.readyInMinutes ?? 0) - (b.readyInMinutes ?? 0) || a.distanceMeters - b.distanceMeters;
    return a.distanceMeters - b.distanceMeters;
  });

  return { results, expandedTo };
}
