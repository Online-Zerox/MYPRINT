import { NextResponse } from "next/server";
import { verifyPickupCode } from "@/lib/pickup-code";
import { createAdminClient, createClient } from "@/lib/supabase/server";

const nextStatuses: Record<string, string[]> = {
  received: ["printing"],
  printing: ["ready"],
  ready: ["collected"]
};

export async function POST(request: Request) {
  try {
    const auth = await createClient();
    const { data: { user }, error: authError } = await auth.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    const { orderId, status, pickupCode } = await request.json() as { orderId?: string; status?: string; pickupCode?: string };
    if (!orderId || !status || !["printing", "ready", "collected"].includes(status)) {
      return NextResponse.json({ error: "A valid order ID and next status are required." }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: shop, error: shopError } = await admin.from("shops").select("id")
      .eq("owner_id", user.id).order("created_at", { ascending: true }).limit(1).maybeSingle();
    if (shopError) throw shopError;
    if (!shop) return NextResponse.json({ error: "Shop owner access required." }, { status: 403 });
    const { data: order, error: orderError } = await admin.from("orders")
      .select("id, status, pickup_code_hash").eq("id", orderId).eq("shop_id", shop.id).single();
    if (orderError || !order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    if (!nextStatuses[order.status]?.includes(status)) {
      return NextResponse.json({ error: "That order status transition is not allowed." }, { status: 409 });
    }
    if (status === "collected") {
      if (!pickupCode || !/^\d{6}$/.test(pickupCode)) {
        return NextResponse.json({ error: "Enter the customer's 6-digit pickup code." }, { status: 400 });
      }
      if (!verifyPickupCode(pickupCode, order.pickup_code_hash)) {
        return NextResponse.json({ error: "Pickup code does not match." }, { status: 403 });
      }
    }
    const { data: updated, error: updateError } = await admin.from("orders")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", order.id).eq("shop_id", shop.id).eq("status", order.status).select("id").maybeSingle();
    if (updateError) throw updateError;
    if (!updated) return NextResponse.json({ error: "Order status changed already. Refresh and retry." }, { status: 409 });
    return NextResponse.json({ updated: true, status });
  } catch (error) {
    console.error("POST /api/shop/orders/status failed:", error);
    return NextResponse.json({ error: "Could not update order status." }, { status: 500 });
  }
}
