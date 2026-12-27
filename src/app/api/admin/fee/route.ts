import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

async function adminClient() {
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
    const result = await adminClient();
    if ("response" in result) return result.response;
    const { data, error } = await result.admin.from("platform_config").select("fee_type, fee_value").eq("singleton", true).single();
    if (error) throw error;
    return NextResponse.json({ feeType: data.fee_type, feeValue: Number(data.fee_value) });
  } catch (error) {
    console.error("GET /api/admin/fee failed:", error);
    return NextResponse.json({ error: "Could not load platform fee." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const result = await adminClient();
    if ("response" in result) return result.response;
    const { feeType, feeValue } = await request.json() as { feeType?: string; feeValue?: number };
    if (!["flat", "percentage"].includes(String(feeType)) || !Number.isFinite(feeValue) || Number(feeValue) < 0 ||
      (feeType === "percentage" && Number(feeValue) > 100)) {
      return NextResponse.json({ error: "Fee type or value is invalid." }, { status: 400 });
    }
    const { error } = await result.admin.from("platform_config")
      .update({ fee_type: feeType, fee_value: feeValue, updated_at: new Date().toISOString() })
      .eq("singleton", true);
    if (error) throw error;
    return NextResponse.json({ updated: true });
  } catch (error) {
    console.error("PATCH /api/admin/fee failed:", error);
    return NextResponse.json({ error: "Could not update platform fee." }, { status: 500 });
  }
}
