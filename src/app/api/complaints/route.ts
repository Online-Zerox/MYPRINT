import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const auth = await createClient();
    const { data: { user }, error } = await auth.auth.getUser();
    if (error || !user) return NextResponse.json({ error: "Sign in to submit a complaint." }, { status: 401 });
    const { orderId, category, description } = await request.json() as {
      orderId?: string; category?: string; description?: string;
    };
    const categories = ["print_quality", "late_order", "payment", "shop_behavior", "other"];
    if (!orderId || !category || !categories.includes(category) || !description || description.trim().length < 10 || description.trim().length > 2000) {
      return NextResponse.json({ error: "Provide an order, complaint category, and 10–2,000 character description." }, { status: 400 });
    }
    const admin = createAdminClient();
    const { data: order, error: orderError } = await admin.from("orders")
      .select("id").eq("id", orderId).eq("customer_id", user.id).maybeSingle();
    if (orderError) throw orderError;
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    const { data, error: insertError } = await admin.from("complaints").insert({
      order_id: orderId,
      customer_id: user.id,
      category,
      description: description.trim()
    }).select("id").single();
    if (insertError) throw insertError;
    return NextResponse.json({ complaintId: data.id }, { status: 201 });
  } catch (error) {
    console.error("POST /api/complaints failed:", error);
    return NextResponse.json({ error: "Could not submit complaint." }, { status: 500 });
  }
}
