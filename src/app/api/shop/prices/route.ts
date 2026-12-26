import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

function normalizePrices(prices: Record<string, unknown>) {
  return {
    bw_per_page: Number(prices.bw_per_page),
    color_per_page: Number(prices.color_per_page),
    a3_multiplier: Number(prices.a3_multiplier),
    double_sided_discount: Number(prices.double_sided_discount),
    binding_price: Number(prices.binding_price),
    lamination_price: Number(prices.lamination_price)
  };
}

async function getOwnerShop() {
  const auth = await createClient();
  const { data: { user }, error } = await auth.auth.getUser();
  if (error || !user) return { response: NextResponse.json({ error: "Sign in required." }, { status: 401 }) };
  const admin = createAdminClient();
  const { data: profile } = await admin.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "shop_owner") return { response: NextResponse.json({ error: "Shop owner access required." }, { status: 403 }) };
  const { data: shop, error: shopError } = await admin.from("shops").select("id")
    .eq("owner_id", user.id).order("created_at", { ascending: true }).limit(1).maybeSingle();
  if (shopError) throw shopError;
  if (!shop) return { response: NextResponse.json({ error: "Register your shop to continue." }, { status: 404 }) };
  return { admin, shop };
}

export async function GET() {
  try {
    const result = await getOwnerShop();
    if ("response" in result) return result.response;
    const { data, error } = await result.admin.from("shop_prices").select("*").eq("shop_id", result.shop.id).single();
    if (error) throw error;
    return NextResponse.json({ prices: normalizePrices(data) });
  } catch (error) {
    console.error("GET /api/shop/prices failed:", error);
    return NextResponse.json({ error: "Could not load shop prices." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const result = await getOwnerShop();
    if ("response" in result) return result.response;
    const body = await request.json() as {
      bw_per_page?: number; color_per_page?: number; a3_multiplier?: number;
      double_sided_discount?: number; binding_price?: number; lamination_price?: number;
    };
    const values = [
      body.bw_per_page, body.color_per_page, body.a3_multiplier,
      body.double_sided_discount, body.binding_price, body.lamination_price
    ];
    if (values.some((value) => !Number.isFinite(value)) ||
      Number(body.bw_per_page) < 0 || Number(body.color_per_page) < 0 ||
      Number(body.a3_multiplier) < 1 || Number(body.double_sided_discount) < 0 ||
      Number(body.double_sided_discount) > 1 || Number(body.binding_price) < 0 ||
      Number(body.lamination_price) < 0) {
      return NextResponse.json({ error: "One or more shop prices are invalid." }, { status: 400 });
    }
    const { data, error } = await result.admin.from("shop_prices").update({
      ...body, updated_at: new Date().toISOString()
    }).eq("shop_id", result.shop.id).select("*").single();
    if (error) throw error;
    return NextResponse.json({ prices: normalizePrices(data) });
  } catch (error) {
    console.error("PATCH /api/shop/prices failed:", error);
    return NextResponse.json({ error: "Could not update shop prices." }, { status: 500 });
  }
}
