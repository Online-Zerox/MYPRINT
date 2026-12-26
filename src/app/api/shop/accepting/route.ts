import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export async function PATCH(request: Request) {
  try {
    const auth = await createClient();
    const { data: { user }, error } = await auth.auth.getUser();
    if (error || !user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    const { accepting } = await request.json() as { accepting?: boolean };
    if (typeof accepting !== "boolean") return NextResponse.json({ error: "Accepting status must be true or false." }, { status: 400 });
    const admin = createAdminClient();
    const { data: shop, error: shopError } = await admin.from("shops")
      .select("id").eq("owner_id", user.id).eq("status", "approved")
      .order("created_at", { ascending: true }).limit(1).maybeSingle();
    if (shopError) throw shopError;
    if (!shop) return NextResponse.json({ error: "No approved shop was found for this account." }, { status: 404 });
    const { error: updateError } = await admin.from("shops").update({ accepting_orders: accepting }).eq("id", shop.id);
    if (updateError) throw updateError;
    return NextResponse.json({ accepting });
  } catch (error) {
    console.error("PATCH /api/shop/accepting failed:", error);
    return NextResponse.json({ error: "Could not update shop availability." }, { status: 500 });
  }
}
