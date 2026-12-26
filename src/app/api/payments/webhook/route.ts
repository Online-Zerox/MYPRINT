import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const signature = request.headers.get("x-razorpay-signature");
  if (!secret || !signature) return NextResponse.json({ error: "Webhook is not configured." }, { status: 401 });
  const rawBody = await request.text();
  const expected = createHmac("sha256", secret).update(rawBody).digest();
  let provided: Buffer;
  try {
    provided = Buffer.from(signature, "hex");
  } catch {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }
  if (provided.length !== expected.length || !timingSafeEqual(expected, provided)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }
  try {
    const event = JSON.parse(rawBody) as {
      event?: string;
      payload?: { payment?: { entity?: { id?: string; order_id?: string; amount?: number } } };
    };
    if (event.event !== "payment.captured") {
      return NextResponse.json({ received: true });
    }
    const paymentEntity = event.payload?.payment?.entity;
    if (!paymentEntity?.id || !paymentEntity.order_id || !Number.isInteger(paymentEntity.amount)) {
      return NextResponse.json({ error: "Webhook payment data is incomplete." }, { status: 400 });
    }
    const admin = createAdminClient();
    const { data: payment, error: paymentError } = await admin.from("payments")
      .select("id, order_id, amount, status")
      .eq("provider_order_id", paymentEntity.order_id)
      .single();
    if (paymentError || !payment) return NextResponse.json({ error: "Payment record was not found." }, { status: 404 });
    if (Math.round(Number(payment.amount) * 100) !== paymentEntity.amount) {
      return NextResponse.json({ error: "Webhook amount does not match the order." }, { status: 400 });
    }
    if (payment.status === "refunded") return NextResponse.json({ received: true });
    if (payment.status !== "paid") {
      const { error: updatePaymentError } = await admin.from("payments").update({
        status: "paid",
        provider_payment_id: paymentEntity.id,
        updated_at: new Date().toISOString()
      }).eq("id", payment.id).neq("status", "paid");
      if (updatePaymentError) throw updatePaymentError;
      const { error: updateOrderError } = await admin.from("orders").update({
        status: "received",
        updated_at: new Date().toISOString()
      }).eq("id", payment.order_id).eq("status", "pending_payment");
      if (updateOrderError) throw updateOrderError;
    }
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("POST /api/payments/webhook failed:", error);
    return NextResponse.json({ error: "Could not process payment webhook." }, { status: 500 });
  }
}
