import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

async function getAdmin() {
  const auth = await createClient();
  const { data: { user }, error } = await auth.auth.getUser();
  if (error || !user) return { response: NextResponse.json({ error: "Sign in required." }, { status: 401 }) };
  const admin = createAdminClient();
  const { data: profile } = await admin.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "admin") return { response: NextResponse.json({ error: "Admin access required." }, { status: 403 }) };
  return { admin };
}

export async function GET() {
  try {
    const result = await getAdmin();
    if ("response" in result) return result.response;
    const { data, error } = await result.admin.from("shops")
      .select("id, name, address, city, phone, created_at, status, profiles!shops_owner_id_fkey(display_name)")
      .eq("status", "pending")
      .is("source", null)
      .order("created_at");
    if (error) throw error;
    return NextResponse.json({ shops: data ?? [] });
  } catch (error) {
    console.error("GET /api/admin/shops failed:", error);
    return NextResponse.json({ error: "Could not load pending shops." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const result = await getAdmin();
    if ("response" in result) return result.response;
    const { shopId, decision } = await request.json() as { shopId?: string; decision?: "approved" | "rejected" };
    if (!shopId || !["approved", "rejected"].includes(String(decision))) {
      return NextResponse.json({ error: "A shop and valid decision are required." }, { status: 400 });
    }
    const { data, error } = await result.admin.from("shops")
      .update({ status: decision, accepting_orders: decision === "approved" })
      .eq("id", shopId).eq("status", "pending").select("id").maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ error: "Pending shop was not found." }, { status: 404 });
    return NextResponse.json({ updated: true });
  } catch (error) {
    console.error("PATCH /api/admin/shops failed:", error);
    return NextResponse.json({ error: "Could not update shop application." }, { status: 500 });
  }
}
