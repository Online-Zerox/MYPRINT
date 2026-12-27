import { randomInt, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { countSelectedPages, calculatePrice, type PrintOptions } from "@/lib/pricing";
import { hashPickupCode } from "@/lib/pickup-code";
import { createAdminClient, createClient } from "@/lib/supabase/server";

const maxFileSize = 20 * 1024 * 1024;
const maxOrderSize = 50 * 1024 * 1024;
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

export async function POST(request: Request) {
  try {
    const authClient = await createClient();
    const { data: { user }, error: authError } = await authClient.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in before placing an order." }, { status: 401 });

    let body: {
      shopId?: string;
      options?: Record<string, unknown>;
      files?: Array<{ name?: string; size?: number; type?: string; pages?: number }>;
    };
    try {
      const payload = await request.json();
      if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
        return NextResponse.json({ error: "Order request is invalid." }, { status: 400 });
      }
      body = payload as typeof body;
    } catch {
      return NextResponse.json({ error: "Order request is invalid." }, { status: 400 });
    }
    const shopId = body.shopId ?? "";
    const files = Array.isArray(body.files) ? body.files : [];
    const rawOptions = body.options ?? {};
    if (!shopId || files.length < 1 || files.length > 10) {
      return NextResponse.json({ error: "Choose a shop and upload 1–10 files." }, { status: 400 });
    }
    if (files.some((file) => !file || typeof file !== "object" ||
      typeof file.name !== "string" || !file.name.trim() ||
      typeof file.type !== "string" || !Number.isInteger(file.size) || !Number.isInteger(file.pages))) {
      return NextResponse.json({ error: "File metadata is invalid." }, { status: 400 });
    }
    const totalBytes = files.reduce((total, file) => total + Number(file.size), 0);
    if (totalBytes > maxOrderSize) return NextResponse.json({ error: "An order can contain up to 50 MB of files." }, { status: 400 });
    const normalizedFiles = files.map((file) => {
      const extension = file.name!.split(".").pop()?.toLowerCase() ?? "";
      return { file, extension };
    });
    for (const { file, extension } of normalizedFiles) {
      if (!allowedTypes[extension] || file.type !== allowedTypes[extension]) {
        return NextResponse.json({ error: `${file.name} has an unsupported file type.` }, { status: 400 });
      }
      if (Number(file.size) < 1 || Number(file.size) > maxFileSize) {
        return NextResponse.json({ error: `${file.name} must be 20 MB or smaller.` }, { status: 400 });
      }
      if (extension !== "pdf" && Number(file.pages) !== 1) {
        return NextResponse.json({ error: `${file.name}: page counts for non-PDF files are not supported yet.` }, { status: 400 });
      }
      if (Number(file.pages) < 1 || Number(file.pages) > 1000) {
        return NextResponse.json({ error: `${file.name} has an invalid page count.` }, { status: 400 });
      }
    }

    const color = rawOptions.color;
    const paperSize = rawOptions.paperSize;
    const sides = rawOptions.sides;
    const copies = Number(rawOptions.copies);
    const pageRange = String(rawOptions.pageRange ?? "");
    if (!["bw", "color"].includes(String(color)) || !["A4", "A3"].includes(String(paperSize)) ||
        !["single", "double"].includes(String(sides)) || !Number.isInteger(copies) || copies < 1 || copies > 100) {
      return NextResponse.json({ error: "Print options are invalid." }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: profile } = await admin.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (!profile || profile.role === "admin") return NextResponse.json({ error: "A customer or shop-owner account is required." }, { status: 403 });

    const { data: shop, error: shopError } = await admin
      .from("shops")
      .select("id, status, accepting_orders")
      .eq("id", shopId)
      .maybeSingle();
    if (shopError) throw shopError;
    if (!shop || shop.status !== "approved" || !shop.accepting_orders) {
      return NextResponse.json({ error: "This shop is not accepting orders right now." }, { status: 409 });
    }

    const { data: prices, error: pricesError } = await admin.from("shop_prices").select("*").eq("shop_id", shopId).single();
    if (pricesError) throw pricesError;
    const { data: feeConfig, error: feeError } = await admin.from("platform_config").select("fee_type, fee_value").eq("singleton", true).single();
    if (feeError) throw feeError;

    const documentPages = normalizedFiles.reduce((sum, item) => sum + Number(item.file.pages), 0);
    if (documentPages > 1000) return NextResponse.json({ error: "An order can contain up to 1,000 pages." }, { status: 400 });
    const selectedPages = countSelectedPages(pageRange, documentPages);
    if (!selectedPages) return NextResponse.json({ error: `Enter a page range from 1 to ${documentPages}.` }, { status: 400 });
    const options: PrintOptions = {
      color: color as PrintOptions["color"],
      paperSize: paperSize as PrintOptions["paperSize"],
      sides: sides as PrintOptions["sides"],
      copies,
      pages: selectedPages,
      binding: rawOptions.binding === true,
      lamination: rawOptions.lamination === true
    };
    const breakdown = calculatePrice(options, prices, Number(feeConfig.fee_type === "percentage" ? feeConfig.fee_value / 100 : 0));
    if (feeConfig.fee_type === "flat") {
      breakdown.platformFee = Number(feeConfig.fee_value);
      breakdown.total = Math.round((breakdown.printing + breakdown.finishing + breakdown.platformFee) * 100) / 100;
    }
    if (breakdown.total <= 0) return NextResponse.json({ error: "The shop's current prices do not produce a valid payment amount." }, { status: 409 });

    const pickupCode = String(randomInt(100000, 1000000));
    const orderId = randomUUID();
    const { error: insertError } = await admin.from("orders").insert({
      id: orderId,
      customer_id: user.id,
      shop_id: shopId,
      status: "pending_payment",
      print_options: { ...options, pageRange, fileCount: files.length },
      price_breakdown: breakdown,
      total_amount: breakdown.total,
      pickup_code_hash: hashPickupCode(pickupCode)
    });
    if (insertError) throw insertError;

    const fileRows = normalizedFiles.map(({ file, extension }) => ({
      order_id: orderId,
      storage_path: `${user.id}/${orderId}/${randomUUID()}.${extension}`,
      original_name: file.name!.slice(0, 180),
      content_type: allowedTypes[extension],
      size_bytes: Number(file.size),
      page_count: Number(file.pages),
      uploaded: false
    }));
    const { error: filesError } = await admin.from("order_files").insert(fileRows);
    if (filesError) {
      await admin.from("orders").delete().eq("id", orderId);
      throw filesError;
    }
    const uploads = [];
    try {
      for (const row of fileRows) {
        const { data, error: signedError } = await admin.storage.from("print-files").createSignedUploadUrl(row.storage_path);
        if (signedError) throw signedError;
        uploads.push({ path: row.storage_path, token: data.token });
      }
    } catch (error) {
      await admin.from("order_files").delete().eq("order_id", orderId);
      await admin.from("orders").delete().eq("id", orderId);
      throw error;
    }

    return NextResponse.json({ orderId, pickupCode, amount: breakdown.total, uploads });
  } catch (error) {
    console.error("POST /api/orders failed:", error);
    return NextResponse.json({ error: "Could not create your order. Please try again." }, { status: 500 });
  }
}
