import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

const allowedServices = new Set([
  "Xerox", "Photocopy", "Black & White Print", "Colour Print", "Binding", "Spiral Binding",
  "Lamination", "A3 Print", "Passport Photo", "Project Printing"
]);

export async function POST(request: Request) {
  try {
    const auth = await createClient();
    const { data: { user }, error: authError } = await auth.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in before registering your shop." }, { status: 401 });
    let body: {
      name?: string; address?: string; city?: string; phone?: string; collegeName?: string;
      latitude?: number; longitude?: number; bw?: number; color?: number; a3Multiplier?: number;
      binding?: number; lamination?: number; services?: unknown; keywords?: unknown; openingHours?: unknown; photoUrl?: unknown;
    };
    try {
      const parsed = await request.json();
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return NextResponse.json({ error: "Shop registration must be a JSON object." }, { status: 400 });
      }
      body = parsed;
    } catch {
      return NextResponse.json({ error: "Shop registration must contain valid JSON." }, { status: 400 });
    }
    if (!body.name?.trim() || !body.address?.trim() || !body.city?.trim() || !body.phone?.trim()) {
      return NextResponse.json({ error: "Shop name, address, city, and phone are required." }, { status: 400 });
    }
    if (!Number.isFinite(body.latitude) || body.latitude! < -90 || body.latitude! > 90 ||
        !Number.isFinite(body.longitude) || body.longitude! < -180 || body.longitude! > 180) {
      return NextResponse.json({ error: "Set a valid map location for your shop." }, { status: 400 });
    }
    if (!Array.isArray(body.services) || body.services.length > allowedServices.size ||
        body.services.some((service) => typeof service !== "string" || !allowedServices.has(service))) {
      return NextResponse.json({ error: "Choose valid shop services." }, { status: 400 });
    }
    if (!Array.isArray(body.keywords) || body.keywords.length > 20 ||
        body.keywords.some((keyword) => typeof keyword !== "string" || keyword.trim().length > 40 || /[\u0000-\u001f\u007f]/.test(keyword))) {
      return NextResponse.json({ error: "Search keywords must be 40 characters or fewer each." }, { status: 400 });
    }
    if (!body.openingHours || typeof body.openingHours !== "object" ||
        !("open" in body.openingHours) || !("close" in body.openingHours) ||
        typeof body.openingHours.open !== "string" || typeof body.openingHours.close !== "string" ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(body.openingHours.open) ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(body.openingHours.close)) {
      return NextResponse.json({ error: "Enter valid shop opening and closing times." }, { status: 400 });
    }
    if (body.photoUrl !== undefined && body.photoUrl !== "" &&
        (typeof body.photoUrl !== "string" || body.photoUrl.length > 1500 ||
          !/^https:\/\//i.test(body.photoUrl) || !URL.canParse(body.photoUrl))) {
      return NextResponse.json({ error: "Shop photo must be a valid HTTPS URL." }, { status: 400 });
    }
    for (const [field, value] of Object.entries({
      name: body.name, address: body.address, city: body.city, phone: body.phone, collegeName: body.collegeName ?? ""
    })) {
      if (value.length > (field === "address" ? 240 : 120) || /[\u0000-\u001f\u007f]/.test(value)) {
        return NextResponse.json({ error: `${field} is too long or contains invalid characters.` }, { status: 400 });
      }
    }
    const bw = Number(body.bw ?? 2);
    const color = Number(body.color ?? 8);
    const a3Multiplier = Number(body.a3Multiplier ?? 2);
    const binding = Number(body.binding ?? 25);
    const lamination = Number(body.lamination ?? 20);
    if (![bw, color, a3Multiplier, binding, lamination].every(Number.isFinite) || bw < 0 || color < 0 || a3Multiplier < 1 || binding < 0 || lamination < 0) {
      return NextResponse.json({ error: "Shop prices are invalid." }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: profile, error: profileError } = await admin.from("profiles").select("role").eq("id", user.id).single();
    if (profileError) throw profileError;
    if (profile.role === "admin") return NextResponse.json({ error: "Admin accounts cannot register a shop." }, { status: 403 });
    const { data: existing, error: existingError } = await admin.from("shops")
      .select("id").eq("owner_id", user.id).limit(1).maybeSingle();
    if (existingError) throw existingError;
    if (existing) return NextResponse.json({ error: "A shop is already registered for this account." }, { status: 409 });

    const { data: shop, error: shopError } = await admin.from("shops").insert({
      owner_id: user.id,
      name: body.name.trim(),
      address: body.address.trim(),
      city: body.city.trim(),
      phone: body.phone.trim(),
      college_name: body.collegeName?.trim() || null,
      latitude: Number.isFinite(body.latitude) ? body.latitude : null,
      longitude: Number.isFinite(body.longitude) ? body.longitude : null,
      opening_hours: body.openingHours,
      photo_url: body.photoUrl || null,
      services: [...new Set(body.services)],
      keywords: [...new Set(body.keywords.map((keyword) => keyword.trim()).filter(Boolean))],
      status: "pending",
      accepting_orders: false
    }).select("id").single();
    if (shopError) throw shopError;
    const { error: pricesError } = await admin.from("shop_prices").insert({
      shop_id: shop.id,
      bw_per_page: bw,
      color_per_page: color,
      a3_multiplier: a3Multiplier,
      binding_price: binding,
      lamination_price: lamination
    });
    if (pricesError) {
      await admin.from("shops").delete().eq("id", shop.id);
      throw pricesError;
    }
    if (profile.role !== "shop_owner") {
      const { error: roleError } = await admin.from("profiles").update({ role: "shop_owner" }).eq("id", user.id);
      if (roleError) {
        await admin.from("shops").delete().eq("id", shop.id);
        throw roleError;
      }
    }
    return NextResponse.json({ shopId: shop.id, status: "pending" }, { status: 201 });
  } catch (error) {
    console.error("POST /api/shop/register failed:", error);
    return NextResponse.json({ error: "Could not register your shop." }, { status: 500 });
  }
}
