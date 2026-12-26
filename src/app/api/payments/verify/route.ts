import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const authClient = await createClient();
    const { data: { user }, error: authError } = await authClient.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in to verify payment." }, { status: 401 });
    const body = await request.json() as {
      orderId?: string;
      razorpay_order_id?: string;
      razorpay_payment_id?: string;
      razorpay_signature?: string;
    };
    if (!body.orderId || !body.razorpay_order_id || !body.razorpay_payment_id || !body.razorpay_signature) {
      return NextResponse.json({ error: "Payment verification details are incomplete." }, { status: 400 });
    }
    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret) return NextResponse.json({ error: "Payment verification is not configured." }, { status: 503 });
    const expected = createHmac("sha256", secret)
      .update(`${body.razorpay_order_id}|${body.razorpay_payment_id}`)
      .digest("hex");
    const expectedBuffer = Buffer.from(expected);
    const providedBuffer = Buffer.from(body.razorpay_signature);
    if (expectedBuffer.length !== providedBuffer.length || !timingSafeEqual(expectedBuffer, providedBuffer)) {
      return NextResponse.json({ error: "Payment signature is invalid." }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: payment, error: paymentError } = await admin.from("payments")
      .select("id, order_id, customer_id, status")
      .eq("provider_order_id", body.razorpay_order_id)
      .eq("order_id", body.orderId)
      .eq("customer_id", user.id)
      .single();
    if (paymentError || !payment) return NextResponse.json({ error: "Payment record was not found." }, { status: 404 });
    if (payment.status === "refunded") return NextResponse.json({ error: "This payment has already been refunded." }, { status: 409 });
    if (payment.status !== "paid") {
      const { error: updatePaymentError } = await admin.from("payments").update({
        status: "paid",
        provider_payment_id: body.razorpay_payment_id,
        updated_at: new Date().toISOString()
      }).eq("id", payment.id);
      if (updatePaymentError) throw updatePaymentError;
    }
    const { error: updateOrderError } = await admin.from("orders").update({
      status: "received",
      updated_at: new Date().toISOString()
    }).eq("id", payment.order_id).eq("customer_id", user.id).eq("status", "pending_payment");
    if (updateOrderError) throw updateOrderError;
    return NextResponse.json({ verified: true });
  } catch (error) {
    console.error("POST /api/payments/verify failed:", error);
    return NextResponse.json({ error: "Could not verify payment. Please contact support if charged." }, { status: 500 });
  }
}
