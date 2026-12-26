import Razorpay from "razorpay";
import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const auth = await createClient();
    const { data: { user }, error } = await auth.auth.getUser();
    if (error || !user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    const admin = createAdminClient();
    const { data: profile } = await admin.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    const { paymentId, amount } = await request.json() as { paymentId?: string; amount?: number };
    if (!paymentId || (amount !== undefined && (!Number.isFinite(amount) || amount <= 0))) {
      return NextResponse.json({ error: "Payment and refund amount are invalid." }, { status: 400 });
    }
    const { data: payment, error: paymentError } = await admin.from("payments")
      .select("id, order_id, provider_payment_id, amount, status").eq("id", paymentId).single();
    if (paymentError || !payment || payment.status !== "paid" || !payment.provider_payment_id) {
      return NextResponse.json({ error: "Paid payment was not found or has already been refunded." }, { status: 404 });
    }
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) return NextResponse.json({ error: "Refunds are not configured." }, { status: 503 });
    const refundAmount = Number(payment.amount);
    if (amount !== undefined && amount !== refundAmount) {
      return NextResponse.json({ error: "Only full refunds are supported in this MVP." }, { status: 400 });
    }
    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
    await razorpay.payments.refund(payment.provider_payment_id, { amount: Math.round(refundAmount * 100) });
    const { error: updatePaymentError } = await admin.from("payments").update({
      status: "refunded", updated_at: new Date().toISOString()
    }).eq("id", payment.id);
    if (updatePaymentError) throw updatePaymentError;
    const { error: updateOrderError } = await admin.from("orders").update({
      status: "cancelled", updated_at: new Date().toISOString()
    }).eq("id", payment.order_id).in("status", ["received", "printing", "ready"]);
    if (updateOrderError) throw updateOrderError;
    return NextResponse.json({ refunded: true, amount: refundAmount });
  } catch (error) {
    console.error("POST /api/admin/refund failed:", error);
    return NextResponse.json({ error: "Could not process refund." }, { status: 500 });
  }
}
