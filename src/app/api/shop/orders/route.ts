import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

async function getOwnerShop() {
  const auth = await createClient();
  const { data: { user }, error } = await auth.auth.getUser();
  if (error || !user) return { response: NextResponse.json({ error: "Sign in required." }, { status: 401 }) };
  const admin = createAdminClient();
  const { data: profile } = await admin.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "shop_owner") return { response: NextResponse.json({ error: "Shop owner access required." }, { status: 403 }) };
  const { data: shop, error: shopError } = await admin.from("shops")
    .select("id, name, status, accepting_orders").eq("owner_id", user.id)
    .order("created_at", { ascending: true }).limit(1).maybeSingle();
  if (shopError) throw shopError;
  if (!shop) return { response: NextResponse.json({ error: "Register your shop to continue." }, { status: 404 }) };
  return { admin, shop };
}

export async function GET() {
  try {
    const result = await getOwnerShop();
    if ("response" in result) return result.response;
    const { data, error } = await result.admin.from("orders")
      .select("id, status, total_amount, price_breakdown, print_options, created_at, order_files(original_name, page_count)")
      .eq("shop_id", result.shop.id)
      .in("status", ["received", "printing", "ready", "collected"])
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw error;
    const orders = data ?? [];
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const todaysOrders = orders.filter((order) => new Date(order.created_at) >= startOfDay);
    const earnings = todaysOrders.reduce((sum, order) => {
      const breakdown = order.price_breakdown as { printing?: number; finishing?: number };
      return sum + Number(breakdown.printing ?? 0) + Number(breakdown.finishing ?? 0);
    }, 0);
    const { data: reviews, error: reviewsError } = await result.admin.from("reviews").select("rating").eq("shop_id", result.shop.id);
    if (reviewsError) throw reviewsError;
    const averageRating = reviews?.length
      ? reviews.reduce((sum, review) => sum + Number(review.rating), 0) / reviews.length
      : 0;
    return NextResponse.json({
      shop: result.shop,
      orders,
      stats: {
        ordersToday: todaysOrders.length,
        earningsToday: earnings,
        readyForPickup: orders.filter((order) => order.status === "ready").length,
        averageRating,
        reviewCount: reviews?.length ?? 0
      }
    });
  } catch (error) {
    console.error("GET /api/shop/orders failed:", error);
    return NextResponse.json({ error: "Could not load shop orders." }, { status: 500 });
  }
}
