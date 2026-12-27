import { PDFDocument } from "pdf-lib";
import { NextResponse } from "next/server";
import { calculatePrice, countSelectedPages, type PrintOptions } from "@/lib/pricing";
import { createAdminClient, createClient } from "@/lib/supabase/server";

const allowedTypes: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp"
};

function isValidHeader(extension: string, bytes: Uint8Array) {
  if (extension === "pdf") return new TextDecoder().decode(bytes.slice(0, 5)) === "%PDF-";
  if (["docx", "pptx"].includes(extension)) return bytes[0] === 0x50 && bytes[1] === 0x4b;
  if (["doc", "ppt"].includes(extension)) return bytes[0] === 0xd0 && bytes[1] === 0xcf;
  if (extension === "png") return bytes.slice(0, 8).join(",") === "137,80,78,71,13,10,26,10";
  if (["jpg", "jpeg"].includes(extension)) return bytes[0] === 0xff && bytes[1] === 0xd8;
  if (extension === "webp") return new TextDecoder().decode(bytes.slice(0, 4)) === "RIFF" && new TextDecoder().decode(bytes.slice(8, 12)) === "WEBP";
  return false;
}

export async function POST(request: Request) {
  try {
    const auth = await createClient();
    const { data: { user }, error: authError } = await auth.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in before finalizing your order." }, { status: 401 });
    const { orderId } = await request.json() as { orderId?: string };
    if (!orderId) return NextResponse.json({ error: "Order ID is required." }, { status: 400 });
    const admin = createAdminClient();
    const { data: order, error: orderError } = await admin.from("orders")
      .select("id, customer_id, shop_id, status, print_options")
      .eq("id", orderId).eq("customer_id", user.id).single();
    if (orderError || !order || order.status !== "pending_payment") {
      return NextResponse.json({ error: "Order is not available for upload." }, { status: 404 });
    }
    const { data: files, error: filesError } = await admin.from("order_files")
      .select("id, storage_path, original_name, content_type, size_bytes, page_count, uploaded")
      .eq("order_id", orderId);
    if (filesError) throw filesError;
    if (!files?.length) return NextResponse.json({ error: "No files are attached to this order." }, { status: 400 });
    const verified: Array<{ id: string; pageCount: number }> = [];
    for (const file of files) {
      const { data: blob, error: downloadError } = await admin.storage.from("print-files").download(file.storage_path);
      if (downloadError || !blob) return NextResponse.json({ error: `Upload is missing for ${file.original_name}.` }, { status: 400 });
      if (blob.size !== Number(file.size_bytes) || blob.size > 20 * 1024 * 1024) {
        return NextResponse.json({ error: `${file.original_name} does not match the declared file size.` }, { status: 400 });
      }
      const extension = file.original_name.split(".").pop()?.toLowerCase() ?? "";
      const bytes = new Uint8Array(await blob.arrayBuffer());
      if (!allowedTypes[extension] || file.content_type !== allowedTypes[extension] || !isValidHeader(extension, bytes)) {
        return NextResponse.json({ error: `${file.original_name} is not a valid supported file.` }, { status: 400 });
      }
      let pageCount = 1;
      if (extension === "pdf") {
        try {
          pageCount = (await PDFDocument.load(bytes, { ignoreEncryption: true })).getPageCount();
        } catch {
          return NextResponse.json({ error: `${file.original_name} could not be opened as a PDF.` }, { status: 400 });
        }
      }
      verified.push({ id: file.id, pageCount });
    }
    const documentPages = verified.reduce((total, file) => total + file.pageCount, 0);
    if (documentPages > 1000) return NextResponse.json({ error: "An order can contain up to 1,000 pages." }, { status: 400 });
    const storedOptions = order.print_options as Record<string, unknown>;
    const pageRange = String(storedOptions.pageRange ?? "");
    const selectedPages = countSelectedPages(pageRange, documentPages);
    if (!selectedPages) return NextResponse.json({ error: "The selected page range no longer matches the uploaded documents." }, { status: 400 });
    const options: PrintOptions = {
      color: storedOptions.color as PrintOptions["color"],
      paperSize: storedOptions.paperSize as PrintOptions["paperSize"],
      sides: storedOptions.sides as PrintOptions["sides"],
      copies: Number(storedOptions.copies),
      pages: selectedPages,
      binding: storedOptions.binding === true,
      lamination: storedOptions.lamination === true
    };
    const [{ data: prices, error: pricesError }, { data: feeConfig, error: feeError }] = await Promise.all([
      admin.from("shop_prices").select("*").eq("shop_id", order.shop_id).single(),
      admin.from("platform_config").select("fee_type, fee_value").eq("singleton", true).single()
    ]);
    if (pricesError) throw pricesError;
    if (feeError) throw feeError;
    const breakdown = calculatePrice(options, prices, feeConfig.fee_type === "percentage" ? Number(feeConfig.fee_value) / 100 : 0);
    if (feeConfig.fee_type === "flat") {
      breakdown.platformFee = Number(feeConfig.fee_value);
      breakdown.total = Math.round((breakdown.printing + breakdown.finishing + breakdown.platformFee) * 100) / 100;
    }
    if (breakdown.total <= 0) return NextResponse.json({ error: "The shop's current prices do not produce a valid payment amount." }, { status: 409 });
    for (const file of verified) {
      const { error } = await admin.from("order_files").update({ page_count: file.pageCount, uploaded: true }).eq("id", file.id);
      if (error) throw error;
    }
    const { error: updateError } = await admin.from("orders").update({
      print_options: { ...options, pageRange, fileCount: files.length },
      price_breakdown: breakdown,
      total_amount: breakdown.total,
      updated_at: new Date().toISOString()
    }).eq("id", orderId).eq("customer_id", user.id).eq("status", "pending_payment");
    if (updateError) throw updateError;
    return NextResponse.json({ finalized: true, amount: breakdown.total });
  } catch (error) {
    console.error("POST /api/orders/finalize failed:", error);
    return NextResponse.json({ error: "Could not verify uploaded files. Please retry." }, { status: 500 });
  }
}
