import { NextResponse } from "next/server";
import { GET as nearbySearch } from "@/app/api/shops/nearby/route";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const rawRadius = url.searchParams.get("radius");
  const radiusMeters = rawRadius === null ? 3000 : Number(rawRadius);
  if (!Number.isFinite(radiusMeters) || radiusMeters < 100 || radiusMeters > 25_000) {
    return NextResponse.json({ error: "Radius must be between 100 and 25000 metres." }, { status: 400 });
  }

  // The public search contract uses metres; the existing nearby route accepts kilometres.
  url.pathname = "/api/shops/nearby";
  url.searchParams.set("radius", String(radiusMeters / 1000));
  return nearbySearch(new Request(url, { headers: request.headers }));
}
