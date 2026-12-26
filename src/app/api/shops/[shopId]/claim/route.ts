import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

type RouteContext = { params: Promise<{ shopId: string }> };
type ClaimProfile = {
  bw: number;
  color: number;
  a3Multiplier: number;
  binding: number;
  lamination: number;
  openingHours: { open: string; close: string };
  services: string[];
  photoUrl: string | null;
};

const allowedServices = new Set([
  "Xerox", "Photocopy", "Black & White Print", "Colour Print", "Binding", "Spiral Binding",
  "Lamination", "A3 Print", "Passport Photo", "Project Printing"
]);
const validPhone = (value: string) => value.replace(/\D/g, "");

export async function POST(request: Request, context: RouteContext) {
  try {
    const auth = await createClient();
    const { data: { user }, error: authError } = await auth.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in with the shop phone by OTP to claim this listing." }, { status: 401 });
    if (!user.phone || !user.phone_confirmed_at) {
      return NextResponse.json({ error: "Verify your phone number with an SMS code before claiming this shop." }, { status: 403 });
    }

    const { shopId } = await context.params;
    const admin = createAdminClient();
    const { data: shop, error: shopError } = await admin.from("shops")
      .select("id, phone")
      .eq("id", shopId)
      .eq("source", "manual_import")
      .eq("listing_status", "unclaimed")
      .eq("is_hidden", false)
      .maybeSingle();
    if (shopError) throw shopError;
    if (!shop) return NextResponse.json({ error: "This listing cannot be claimed right now." }, { status: 404 });
    if (shop.phone && validPhone(user.phone) !== validPhone(shop.phone)) {
      return NextResponse.json({ error: "The verified phone number must match the business phone listed here." }, { status: 403 });
    }

    let profile: ClaimProfile;
    try {
      const body = await request.json();
      const openingHours = body?.openingHours;
      const services = body?.services;
      const photoUrl = body?.photoUrl ?? null;
      const numericValues = [body?.bw, body?.color, body?.a3Multiplier, body?.binding, body?.lamination].map(Number);
      if (!numericValues.every(Number.isFinite) || numericValues.some((value, index) => value < (index === 2 ? 1 : 0))) {
        return NextResponse.json({ error: "Enter valid prices for the services you offer." }, { status: 400 });
      }
      if (!openingHours || !/^([01]\d|2[0-3]):[0-5]\d$/.test(openingHours.open) ||
          !/^([01]\d|2[0-3]):[0-5]\d$/.test(openingHours.close)) {
        return NextResponse.json({ error: "Enter valid opening and closing times." }, { status: 400 });
      }
      if (!Array.isArray(services) || services.length > allowedServices.size ||
          services.some((service: unknown) => typeof service !== "string" || !allowedServices.has(service))) {
        return NextResponse.json({ error: "Choose valid shop services." }, { status: 400 });
      }
      if (photoUrl !== null && (typeof photoUrl !== "string" || photoUrl.length > 1500 ||
          !URL.canParse(photoUrl) || new URL(photoUrl).protocol !== "https:")) {
        return NextResponse.json({ error: "Provide a secure HTTPS photo URL or leave it blank." }, { status: 400 });
      }
      profile = {
        bw: numericValues[0],
        color: numericValues[1],
        a3Multiplier: numericValues[2],
        binding: numericValues[3],
        lamination: numericValues[4],
        openingHours,
        services: [...new Set(services)],
        photoUrl
      };
    } catch {
      return NextResponse.json({ error: "Enter a valid shop profile." }, { status: 400 });
    }

    const { data: claimed, error: claimError } = await admin.from("shops")
      .update({
        listing_status: "claimed",
        owner_id: user.id,
        claimed_by: user.id,
        status: "pending",
        accepting_orders: false
      })
      .eq("id", shop.id)
      .eq("listing_status", "unclaimed")
      .eq("is_hidden", false)
      .select("id")
      .maybeSingle();
    if (claimError) throw claimError;
    if (!claimed) return NextResponse.json({ error: "Another owner has already started claiming this listing." }, { status: 409 });

    const { error: requestError } = await admin.from("shop_claim_requests").insert({
      shop_id: shop.id,
      user_id: user.id,
      verified_phone: user.phone,
      profile
    });
    if (requestError) {
      const { error: rollbackError } = await admin.from("shops")
        .update({ listing_status: "unclaimed", owner_id: null, claimed_by: null, status: "approved" })
        .eq("id", shop.id)
        .eq("claimed_by", user.id);
      if (rollbackError) console.error("Could not roll back failed shop claim:", rollbackError);
      throw requestError;
    }

    return NextResponse.json({ submitted: true, needsManualVerification: !shop.phone }, { status: 201 });
  } catch (error) {
    console.error("POST /api/shops/[shopId]/claim failed:", error);
    return NextResponse.json({ error: "Could not submit this shop claim." }, { status: 500 });
  }
}
