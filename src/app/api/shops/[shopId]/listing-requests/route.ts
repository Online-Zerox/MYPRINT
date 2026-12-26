import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

type RouteContext = { params: Promise<{ shopId: string }> };

export async function POST(request: Request, context: RouteContext) {
  try {
    const { shopId } = await context.params;
    let body: {
      requestType?: string;
      contactName?: string;
      contactEmail?: string;
      contactPhone?: string;
      details?: string;
    };
    try {
      const parsed = await request.json();
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return NextResponse.json({ error: "Enter a valid request." }, { status: 400 });
      }
      body = parsed;
    } catch {
      return NextResponse.json({ error: "Enter a valid request." }, { status: 400 });
    }

    const requestType = body.requestType;
    const contactName = body.contactName?.trim();
    const contactEmail = body.contactEmail?.trim() || null;
    const contactPhone = body.contactPhone?.trim() || null;
    const details = body.details?.trim();
    if (!["correction", "removal"].includes(String(requestType))) {
      return NextResponse.json({ error: "Choose correction or removal." }, { status: 400 });
    }
    if (!contactName || contactName.length > 120 || !details || details.length < 10 || details.length > 2000) {
      return NextResponse.json({ error: "Enter your name and at least 10 characters describing the request." }, { status: 400 });
    }
    if (contactEmail && (contactEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail))) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }
    if (contactPhone && (contactPhone.length > 40 || /[\u0000-\u001f\u007f]/.test(contactPhone))) {
      return NextResponse.json({ error: "Enter a valid phone number." }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: shop, error: shopError } = await admin.from("shops")
      .select("id")
      .eq("id", shopId)
      .eq("source", "manual_import")
      .eq("listing_status", "unclaimed")
      .eq("is_hidden", false)
      .maybeSingle();
    if (shopError) throw shopError;
    if (!shop) return NextResponse.json({ error: "This public listing is no longer available." }, { status: 404 });

    const { error } = await admin.from("shop_listing_requests").insert({
      shop_id: shop.id,
      request_type: requestType,
      contact_name: contactName,
      contact_email: contactEmail,
      contact_phone: contactPhone,
      details
    });
    if (error) throw error;
    return NextResponse.json({ submitted: true }, { status: 201 });
  } catch (error) {
    console.error("POST /api/shops/[shopId]/listing-requests failed:", error);
    return NextResponse.json({ error: "Could not submit the listing request." }, { status: 500 });
  }
}
