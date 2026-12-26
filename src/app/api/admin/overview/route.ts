import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const auth = await createClient();
    const { data: { user }, error } = await auth.auth.getUser();
    if (error || !user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    const admin = createAdminClient();
    const { data: profile } = await admin.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Admin access required." }, { status: 403 });

    const dayStart = new Date();
    dayStart.setHours(0, 0, 0, 0);
    const [ordersResult, shopsResult, paymentsResult] = await Promise.all([
      admin.from("orders").select("id, status, total_amount, created_at, shops(name), payments(id, status, amount)").order("created_at", { ascending: false }).limit(200),
      admin.from("shops").select("id, status, source").is("source", null).limit(1000),
      admin.from("payments").select("amount").eq("status", "paid").gte("created_at", dayStart.toISOString())
    ]);
    if (ordersResult.error) throw ordersResult.error;
    if (shopsResult.error) throw shopsResult.error;
    if (paymentsResult.error) throw paymentsResult.error;
    const orders = ordersResult.data ?? [];
    return NextResponse.json({
      orders,
      ordersToday: orders.filter((order) => new Date(order.created_at) >= dayStart).length,
      grossToday: (paymentsResult.data ?? []).reduce((total, payment) => total + Number(payment.amount), 0),
      activeShops: (shopsResult.data ?? []).filter((shop) => shop.status === "approved").length,
      pendingShops: (shopsResult.data ?? []).filter((shop) => shop.status === "pending").length
    });
  } catch (error) {
    console.error("GET /api/admin/overview failed:", error);
    return NextResponse.json({ error: "Could not load marketplace overview." }, { status: 500 });
  }
}
