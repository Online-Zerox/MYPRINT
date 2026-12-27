import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const photoName = new URL(request.url).searchParams.get("name");
  if (!photoName || !/^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_=-]+$/.test(photoName)) {
    return NextResponse.json({ error: "A valid Google Places photo reference is required." }, { status: 400 });
  }
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) return NextResponse.json({ error: "Google Places photos are not configured." }, { status: 503 });

  try {
    const quotaLimit = Number(process.env.GOOGLE_PLACES_DAILY_QUOTA ?? 500);
    const { data: quotaCount, error: quotaError } = await createAdminClient()
      .rpc("consume_google_places_daily_quota", { p_daily_limit: quotaLimit });
    if (quotaError) throw new Error(`Could not enforce the Google Places daily quota: ${quotaError.message}`);
    if (!quotaCount) {
      return NextResponse.json({ error: "Google Places daily quota reached." }, { status: 429 });
    }
    const response = await fetch(
      `https://places.googleapis.com/v1/${photoName}/media?maxWidthPx=480&key=${encodeURIComponent(key)}`,
      { cache: "no-store", redirect: "follow", signal: AbortSignal.timeout(8000) }
    );
    if (!response.ok) throw new Error(`Google Places photo returned ${response.status}.`);
    const contentType = response.headers.get("content-type") ?? "image/jpeg";
    return new NextResponse(await response.arrayBuffer(), {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch (error) {
    console.error("GET /api/shops/nearby/photo failed:", error);
    return NextResponse.json({ error: "Could not load this Google Places photo." }, { status: 502 });
  }
}
