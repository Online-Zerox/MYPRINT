import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  try {
    const admin = createAdminClient();
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const [collectedResult, expiredResult] = await Promise.all([
      admin.from("orders").select("id").eq("status", "collected").is("files_purged_at", null).lt("updated_at", oneHourAgo).limit(1000),
      admin.from("orders").select("id").lt("created_at", sevenDaysAgo).neq("status", "collected").is("files_purged_at", null).limit(1000)
    ]);
    if (collectedResult.error) throw collectedResult.error;
    if (expiredResult.error) throw expiredResult.error;
    const orderIds = [...new Set([...(collectedResult.data ?? []), ...(expiredResult.data ?? [])].map((order) => order.id))];
    if (!orderIds.length) return NextResponse.json({ deletedFiles: 0 });
    let deletedFiles = 0;
    for (let index = 0; index < orderIds.length; index += 100) {
      const batchOrderIds = orderIds.slice(index, index + 100);
      const { data: files, error: filesError } = await admin.from("order_files")
        .select("id, storage_path").in("order_id", batchOrderIds);
      if (filesError) throw filesError;
      const paths = (files ?? []).map((file) => file.storage_path);
      if (paths.length) {
        const { error: storageError } = await admin.storage.from("print-files").remove(paths);
        if (storageError) throw storageError;
        const { error: rowsError } = await admin.from("order_files").delete().in("id", (files ?? []).map((file) => file.id));
        if (rowsError) throw rowsError;
        deletedFiles += paths.length;
      }
    }
    const { error: markError } = await admin.from("orders").update({ files_purged_at: new Date().toISOString() }).in("id", orderIds);
    if (markError) throw markError;
    return NextResponse.json({ deletedFiles });
  } catch (error) {
    console.error("GET /api/cron/purge-files failed:", error);
    return NextResponse.json({ error: "Could not purge expired documents." }, { status: 500 });
  }
}
