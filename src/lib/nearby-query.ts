export type ServiceIntent = {
  key: "xerox" | "printout" | "colour" | "lamination" | "binding" | "a3" | "passport-photo";
  label: string;
};

export type ParsedNearbyQuery = {
  services: ServiceIntent[];
  radiusMeters: number | null;
  openNow: boolean;
  nearMe: boolean;
  placeName: string | null;
  queryText: string;
};

const serviceDefinitions: Array<ServiceIntent & { pattern: RegExp }> = [
  { key: "xerox", label: "Xerox", pattern: /(?<![\p{L}\p{N}])(?:xerox|photocopy|photocopies|copy|நகல்|ஜெராக்ஸ்)(?![\p{L}\p{N}])/iu },
  { key: "printout", label: "Printout", pattern: /(?<![\p{L}\p{N}])(?:printouts?|பிரிண்ட்)(?![\p{L}\p{N}])/iu },
  { key: "colour", label: "Colour print", pattern: /(?<![\p{L}\p{N}])(?:colou?r\s+prints?)(?![\p{L}\p{N}])/iu },
  { key: "lamination", label: "Lamination", pattern: /(?<![\p{L}\p{N}])lamination(?![\p{L}\p{N}])/iu },
  { key: "binding", label: "Binding", pattern: /(?<![\p{L}\p{N}])(?:spiral\s+)?binding(?![\p{L}\p{N}])/iu },
  { key: "a3", label: "A3", pattern: /(?<![\p{L}\p{N}])a\s*3(?:\s+prints?)?(?![\p{L}\p{N}])/iu },
  { key: "passport-photo", label: "Passport photo", pattern: /(?<![\p{L}\p{N}])passport\s+photos?(?![\p{L}\p{N}])/iu }
];

const distancePattern = /(?:\bwithin\s+)?(\d+(?:\.\d+)?)\s*(km|kilometers?|m|meters?)\b/iu;

function tidy(value: string) {
  return value.replace(/[(),]/g, " ").replace(/\s+/g, " ").trim();
}

export function parseNearbyQuery(input: string): ParsedNearbyQuery {
  let remainder = input.normalize("NFKC");
  // Keep the search radius in metres all the way through the public API contract.
  const distanceMatch = remainder.match(distancePattern);
  let radiusMeters: number | null = null;
  if (distanceMatch) {
    const amount = Number(distanceMatch[1]);
    radiusMeters = Math.min(25_000, Math.max(100, Math.round(
      amount * (/^k/i.test(distanceMatch[2]) ? 1000 : 1)
    )));
    remainder = remainder.replace(distancePattern, " ");
  }

  const openNow = /\bopen\s+now\b/iu.test(remainder);
  remainder = remainder.replace(/\bopen\s+now\b/giu, " ");
  const nearMe = /\bnear\s+me\b/iu.test(remainder);
  const nearby = /\bnearby\b/iu.test(remainder);
  remainder = remainder.replace(/\bnear\s+me\b|\bnearby\b/giu, " ");

  const services = serviceDefinitions
    .filter(({ pattern }) => pattern.test(remainder))
    .map(({ key, label }) => ({ key, label }));
  for (const { pattern } of serviceDefinitions) remainder = remainder.replace(new RegExp(pattern.source, "giu"), " ");

  remainder = remainder.replace(/\bshops?\b/giu, " ");
  const placeMatch = remainder.match(/\bin\s+(.+)$/iu);
  const placeName = placeMatch?.[1]?.trim() || null;
  if (placeMatch) remainder = remainder.slice(0, placeMatch.index);

  return {
    services,
    radiusMeters: radiusMeters ?? (nearby ? 3000 : null),
    openNow,
    nearMe,
    placeName,
    queryText: tidy(remainder)
  };
}

export function providerSearchText(parsed: ParsedNearbyQuery) {
  const parts = parsed.services.map((service) => service.label);
  if (parsed.queryText) parts.push(parsed.queryText);
  if (!parts.length) return "xerox photocopy print shop";
  return `${parts.join(" ")} shop`;
}

export function queryMatchesServices(query: ParsedNearbyQuery, services: readonly string[]) {
  const normalizedServices = services.map((service) => service.normalize("NFKC").toLocaleLowerCase());
  return query.services.every(({ key }) => {
    const aliases: Record<ServiceIntent["key"], string[]> = {
      xerox: ["xerox", "photocopy", "copy", "நகல்", "ஜெராக்ஸ்"],
      printout: ["printout", "print", "பிரிண்ட்"],
      colour: ["colour", "color"],
      lamination: ["lamination"],
      binding: ["binding", "spiral"],
      a3: ["a3"],
      "passport-photo": ["passport photo"]
    };
    return normalizedServices.some((service) => aliases[key].some((alias) => service.includes(alias)));
  });
}

export function removeQueryFilter(
  input: string,
  kind: "service" | "radius" | "openNow" | "place",
  key?: ServiceIntent["key"]
) {
  let result = input;
  if (kind === "service" && key) {
    const definition = serviceDefinitions.find((service) => service.key === key);
    if (definition) result = result.replace(new RegExp(definition.pattern.source, "giu"), " ");
  } else if (kind === "radius") {
    result = result.replace(new RegExp(distancePattern.source, "giu"), " ");
  } else if (kind === "openNow") {
    result = result.replace(/\bopen\s+now\b/giu, " ");
  } else if (kind === "place") {
    const place = parseNearbyQuery(input).placeName;
    if (place) result = result.replace(new RegExp(`\\bin\\s+${place.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "iu"), " ");
  }
  return tidy(result);
}
