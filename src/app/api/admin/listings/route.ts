import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";

const isCoordinate = (value: unknown, min: number, max: number) =>
  typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;

function distanceFromDharmapuriKm(latitude: number, longitude: number) {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const center = { latitude: 12.13, longitude: 78.16 };
  const dLat = radians(latitude - center.latitude);
  const dLng = radians(longitude - center.longitude);
  const value = Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(center.latitude)) * Math.cos(radians(latitude)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}

export async function GET() {
  try {
    const result = await requireAdmin();
    if ("response" in result) return result.response;
    const [shopsResult, claimsResult, requestsResult] = await Promise.all([
      result.admin.from("shops")
        .select("id, name, address, city, pincode, phone, latitude, longitude, listing_status, claimed_by, is_hidden, needs_manual_pin, imported_at")
        .eq("source", "manual_import")
        .order("name"),
      result.admin.from("shop_claim_requests")
        .select("id, shop_id, user_id, verified_phone, profile, status, created_at, shops(name, address, city)")
        .eq("status", "pending")
        .order("created_at"),
      result.admin.from("shop_listing_requests")
        .select("id, shop_id, request_type, contact_name, contact_email, contact_phone, details, status, created_at, shops(name, address, city)")
        .in("status", ["open", "in_review"])
        .order("created_at")
    ]);
    if (shopsResult.error) throw shopsResult.error;
    if (claimsResult.error) throw claimsResult.error;
    if (requestsResult.error) throw requestsResult.error;
    return NextResponse.json({
      shops: shopsResult.data ?? [],
      claims: claimsResult.data ?? [],
      requests: requestsResult.data ?? []
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("GET /api/admin/listings failed:", error);
    return NextResponse.json({ error: "Could not load imported shop listings." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const result = await requireAdmin();
    if ("response" in result) return result.response;
    let body: {
      action?: string;
      listingId?: string;
      claimRequestId?: string;
      listingRequestId?: string;
      decision?: string;
      adminNote?: string;
      name?: string;
      address?: string;
      city?: string;
      pincode?: string;
      phone?: string | null;
      latitude?: number | null;
      longitude?: number | null;
      isHidden?: boolean;
    };
    try {
      const parsed = await request.json();
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return NextResponse.json({ error: "Request body must be an object." }, { status: 400 });
      }
      body = parsed;
    } catch {
      return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
    }

    if (body.action === "review-claim") {
      if (!body.claimRequestId || !["approve", "reject"].includes(String(body.decision))) {
        return NextResponse.json({ error: "A claim request and valid decision are required." }, { status: 400 });
      }
      const { data: claim, error: claimError } = await result.admin.from("shop_claim_requests")
        .select("id, shop_id, user_id, profile")
        .eq("id", body.claimRequestId)
        .eq("status", "pending")
        .maybeSingle();
      if (claimError) throw claimError;
      if (!claim) return NextResponse.json({ error: "Pending shop claim was not found." }, { status: 404 });

      if (body.decision === "approve") {
        const profile = claim.profile as {
          bw: number; color: number; a3Multiplier: number; binding: number; lamination: number;
          openingHours: { open: string; close: string }; services: string[]; photoUrl: string | null;
        };
        const { error: pricesError } = await result.admin.from("shop_prices").upsert({
          shop_id: claim.shop_id,
          bw_per_page: profile.bw,
          color_per_page: profile.color,
          a3_multiplier: profile.a3Multiplier,
          binding_price: profile.binding,
          lamination_price: profile.lamination
        });
        if (pricesError) throw pricesError;
        const { error: profileError } = await result.admin.from("profiles")
          .update({ role: "shop_owner" })
          .eq("id", claim.user_id);
        if (profileError) throw profileError;
        const { data: shop, error: shopError } = await result.admin.from("shops")
          .update({
            opening_hours: profile.openingHours,
            services: profile.services,
            photo_url: profile.photoUrl,
            status: "approved",
            listing_status: "verified",
            accepting_orders: false,
            is_open: true
          })
          .eq("id", claim.shop_id)
          .eq("source", "manual_import")
          .eq("claimed_by", claim.user_id)
          .select("id")
          .maybeSingle();
        if (shopError) throw shopError;
        if (!shop) return NextResponse.json({ error: "The claimed shop is no longer available for review." }, { status: 409 });
      } else {
        const { error: shopError } = await result.admin.from("shops")
          .update({
            owner_id: null,
            claimed_by: null,
            listing_status: "unclaimed",
            status: "approved",
            accepting_orders: false
          })
          .eq("id", claim.shop_id)
          .eq("source", "manual_import")
          .eq("claimed_by", claim.user_id);
        if (shopError) throw shopError;
      }
      const { error: updateError } = await result.admin.from("shop_claim_requests")
        .update({ status: body.decision === "approve" ? "approved" : "rejected", admin_note: body.adminNote?.trim() || null })
        .eq("id", claim.id);
      if (updateError) throw updateError;
      return NextResponse.json({ updated: true });
    }

    if (body.action === "review-request") {
      if (!body.listingRequestId || !["in_review", "resolved", "rejected"].includes(String(body.decision))) {
        return NextResponse.json({ error: "A listing request and valid status are required." }, { status: 400 });
      }
      const { error } = await result.admin.from("shop_listing_requests")
        .update({ status: body.decision, admin_note: body.adminNote?.trim() || null })
        .eq("id", body.listingRequestId)
        .in("status", ["open", "in_review"]);
      if (error) throw error;
      return NextResponse.json({ updated: true });
    }

    if (!body.listingId || !["update", "hide", "delete"].includes(String(body.action))) {
      return NextResponse.json({ error: "Choose a valid listing action." }, { status: 400 });
    }
    if (body.action === "delete") {
      const { data, error } = await result.admin.from("shops").delete()
        .eq("id", body.listingId)
        .eq("source", "manual_import")
        .select("id")
        .maybeSingle();
      if (error) throw error;
      if (!data) return NextResponse.json({ error: "Imported listing was not found." }, { status: 404 });
      return NextResponse.json({ deleted: true });
    }
    if (body.action === "hide") {
      if (typeof body.isHidden !== "boolean") {
        return NextResponse.json({ error: "Choose whether to hide this listing." }, { status: 400 });
      }
      const { data, error } = await result.admin.from("shops").update({ is_hidden: body.isHidden })
        .eq("id", body.listingId)
        .eq("source", "manual_import")
        .select("id")
        .maybeSingle();
      if (error) throw error;
      if (!data) return NextResponse.json({ error: "Imported listing was not found." }, { status: 404 });
      return NextResponse.json({ updated: true });
    }
    if (body.action === "update") {
      const name = body.name?.trim();
      const address = body.address?.trim();
      const city = body.city?.trim();
      const pincode = body.pincode?.trim();
      const phone = body.phone?.trim() || null;
      if (!name || name.length > 120 || !address || address.length > 400 || !city || city.length > 120 ||
          !pincode || !/^\d{6}$/.test(pincode) || (phone && (phone.length > 40 || /[\u0000-\u001f\u007f]/.test(phone)))) {
        return NextResponse.json({ error: "Enter a valid name, address, city, six-digit pincode, and business phone." }, { status: 400 });
      }
      const hasLatitude = body.latitude !== null && body.latitude !== undefined;
      const hasLongitude = body.longitude !== null && body.longitude !== undefined;
      if (hasLatitude !== hasLongitude ||
          (hasLatitude && (!isCoordinate(body.latitude, -90, 90) || !isCoordinate(body.longitude, -180, 180)))) {
        return NextResponse.json({ error: "Set both valid map coordinates or clear both." }, { status: 400 });
      }
      if (hasLatitude && distanceFromDharmapuriKm(body.latitude!, body.longitude!) > 25) {
        return NextResponse.json({ error: "Imported Dharmapuri shop pins must be within 25 km of Dharmapuri." }, { status: 400 });
      }
      const { data, error } = await result.admin.from("shops").update({
        name, address, city, pincode, phone,
        latitude: hasLatitude ? body.latitude : null,
        longitude: hasLongitude ? body.longitude : null,
        needs_manual_pin: !hasLatitude
      })
        .eq("id", body.listingId)
        .eq("source", "manual_import")
        .select("id")
        .maybeSingle();
      if (error) throw error;
      if (!data) return NextResponse.json({ error: "Imported listing was not found." }, { status: 404 });
      return NextResponse.json({ updated: true });
    }
  } catch (error) {
    console.error("PATCH /api/admin/listings failed:", error);
    return NextResponse.json({ error: "Could not update the imported listing." }, { status: 500 });
  }
}
