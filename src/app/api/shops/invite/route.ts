import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  let body: { source?: unknown; externalId?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invite details must be valid JSON." }, { status: 400 });
  }
  const validSource = body?.source === "google" || body?.source === "osm";
  const validExternalId = typeof body?.externalId === "string" &&
    (body.source === "google"
      ? /^[A-Za-z0-9_-]{1,200}$/.test(body.externalId)
      : /^(node|way|relation)\/\d{1,20}$/.test(body.externalId));
  if (!validSource || !validExternalId) {
    return NextResponse.json({ error: "Invite shop details are invalid." }, { status: 400 });
  }

  try {
    const admin = createAdminClient();
    const { error } = await admin.from("shop_invites").insert({
      source: body.source,
      external_id: body.externalId
    });
    if (error) throw error;
    return NextResponse.json({ recorded: true }, { status: 201 });
  } catch (error) {
    console.error("POST /api/shops/invite failed:", error);
    return NextResponse.json({ error: "Could not record this shop invitation." }, { status: 503 });
  }
}
