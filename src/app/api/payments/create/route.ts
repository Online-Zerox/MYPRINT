import Razorpay from "razorpay";
import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const authClient = await createClient();
    const { data: { user }, error: authError } = await authClient.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in to pay for your order." }, { status: 401 });
    const { orderId } = await request.json() as { orderId?: string };
    if (!orderId) return NextResponse.json({ error: "Order ID is required." }, { status: 400 });

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) return NextResponse.json({ error: "Online payment is not configured." }, { status: 503 });

    const admin = createAdminClient();
    const { data: order, error: orderError } = await admin
      .from("orders").select("id, customer_id, total_amount, status, print_options")
      .eq("id", orderId).eq("customer_id", user.id).single();
    if (orderError || !order || order.status !== "pending_payment") {
      return NextResponse.json({ error: "This order is not available for payment." }, { status: 404 });
    }
    const { data: files, error: filesError } = await admin.from("order_files")
      .select("id, uploaded").eq("order_id", order.id);
    if (filesError) throw filesError;
    const expectedFiles = Number((order.print_options as Record<string, unknown>).fileCount);
    if (!files?.length || files.length !== expectedFiles || files.some((file) => !file.uploaded)) {
      return NextResponse.json({ error: "Upload and verify all order files before paying." }, { status: 409 });
    }

    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
    const providerOrder = await razorpay.orders.create({
      amount: Math.round(Number(order.total_amount) * 100),
      currency: "INR",
      receipt: order.id
    });
    const { error: paymentError } = await admin.from("payments").insert({
      order_id: order.id,
      customer_id: user.id,
      provider_order_id: providerOrder.id,
      amount: order.total_amount,
      status: "created"
    });
    if (paymentError) throw paymentError;
    return NextResponse.json({ keyId, razorpayOrderId: providerOrder.id, amount: providerOrder.amount });
  } catch (error) {
    console.error("POST /api/payments/create failed:", error);
    return NextResponse.json({ error: "Could not start payment. Please try again." }, { status: 500 });
  }
}
