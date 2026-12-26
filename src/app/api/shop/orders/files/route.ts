import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  try {
    const auth = await createClient();
    const { data: { user }, error: authError } = await auth.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    const orderId = new URL(request.url).searchParams.get("orderId");
    if (!orderId) return NextResponse.json({ error: "Order ID is required." }, { status: 400 });
    const admin = createAdminClient();
    const { data: shop } = await admin.from("shops").select("id")
      .eq("owner_id", user.id).order("created_at", { ascending: true }).limit(1).maybeSingle();
    if (!shop) return NextResponse.json({ error: "Shop owner access required." }, { status: 403 });
    const { data: order, error: orderError } = await admin.from("orders")
      .select("id, status").eq("id", orderId).eq("shop_id", shop.id).single();
    if (orderError || !order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    if (!["received", "printing", "ready"].includes(order.status)) {
      return NextResponse.json({ error: "Files are not available for this order." }, { status: 409 });
    }
    const { data: files, error: filesError } = await admin.from("order_files")
      .select("storage_path, original_name").eq("order_id", orderId);
    if (filesError) throw filesError;
    const signedFiles = await Promise.all((files ?? []).map(async (file) => {
      const { data, error } = await admin.storage.from("print-files").createSignedUrl(file.storage_path, 60);
      if (error) throw error;
      return { name: file.original_name, url: data.signedUrl };
    }));
    return NextResponse.json({ files: signedFiles });
  } catch (error) {
    console.error("GET /api/shop/orders/files failed:", error);
    return NextResponse.json({ error: "Could not create secure file links." }, { status: 500 });
  }
}
