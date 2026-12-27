import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

async function getAdminClient() {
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
    const result = await getAdminClient();
    if ("response" in result) return result.response;
    const { data, error } = await result.admin.from("complaints")
      .select("id, order_id, category, description, status, admin_note, created_at")
      .neq("status", "resolved").order("created_at", { ascending: false }).limit(100);
    if (error) throw error;
    return NextResponse.json({ complaints: data ?? [] });
  } catch (error) {
    console.error("GET /api/admin/complaints failed:", error);
    return NextResponse.json({ error: "Could not load complaints." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const result = await getAdminClient();
    if ("response" in result) return result.response;
    const { complaintId, status, adminNote } = await request.json() as {
      complaintId?: string; status?: string; adminNote?: string;
    };
    if (!complaintId || !["in_review", "resolved"].includes(String(status)) || (adminNote && adminNote.length > 2000)) {
      return NextResponse.json({ error: "Complaint update is invalid." }, { status: 400 });
    }
    const { data, error } = await result.admin.from("complaints").update({
      status,
      admin_note: adminNote?.trim() || null,
      updated_at: new Date().toISOString()
    }).eq("id", complaintId).select("id").maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ error: "Complaint not found." }, { status: 404 });
    return NextResponse.json({ updated: true });
  } catch (error) {
    console.error("PATCH /api/admin/complaints failed:", error);
    return NextResponse.json({ error: "Could not update complaint." }, { status: 500 });
  }
}
