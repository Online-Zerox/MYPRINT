import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    let body: {
      area?: unknown; latitude?: unknown; longitude?: unknown;
    };
    try {
      const parsed = await request.json();
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return NextResponse.json({ error: "Area request must be a JSON object." }, { status: 400 });
      }
      body = parsed;
    } catch {
      return NextResponse.json({ error: "Area request must contain valid JSON." }, { status: 400 });
    }
    if (typeof body.area !== "string" || body.area.trim().length < 2 || body.area.trim().length > 160 ||
        typeof body.latitude !== "number" || !Number.isFinite(body.latitude) || body.latitude < -90 || body.latitude > 90 ||
        typeof body.longitude !== "number" || !Number.isFinite(body.longitude) || body.longitude < -180 || body.longitude > 180) {
      return NextResponse.json({ error: "Area details are invalid." }, { status: 400 });
    }
    const auth = await createClient();
    const { data: { user }, error } = await auth.auth.getUser();
    if (error || !user) return NextResponse.json({ error: "Sign in to save a shop alert for this area." }, { status: 401 });
    const admin = createAdminClient();
    const { error: insertError } = await admin.from("shop_area_notifications").upsert({
      user_id: user.id,
      area: body.area.trim(),
      latitude: body.latitude,
      longitude: body.longitude
    }, { onConflict: "user_id,area" });
    if (insertError) throw insertError;
    return NextResponse.json({ saved: true }, { status: 201 });
  } catch (error) {
    console.error("POST /api/shops/notify failed:", error);
    return NextResponse.json({ error: "Could not save your shop alert." }, { status: 500 });
  }
}
