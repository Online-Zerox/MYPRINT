"use client";

import {
  ArrowDownToLine,
  ArrowRight,
  Bell,
  Check,
  ChevronDown,
  Clock3,
  FileText,
  MapPin,
  Printer,
  ShieldCheck,
  UploadCloud,
  X
} from "lucide-react";
import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import FAQ from "@/components/FAQ";
import HowItWorks from "@/components/HowItWorks";
import Header from "@/components/landing/Header";
import Hero from "@/components/landing/Hero";
import Services from "@/components/landing/Services";
import ShopPreview from "@/components/landing/ShopPreview";
import Features from "@/components/landing/Features";
import ShopOwnerCTA from "@/components/landing/ShopOwnerCTA";
import Testimonials from "@/components/landing/Testimonials";
import Footer from "@/components/landing/Footer";
import TrustStrip from "@/components/landing/TrustStrip";
import DeferredNearbyShops from "@/components/shops/DeferredNearbyShops";
import dynamic from "next/dynamic";
import { useLocation } from "@/components/shops/LocationContext";
import { calculatePrice, countSelectedPages, type PrintOptions } from "@/lib/pricing";
import { demoShops, type Shop } from "@/lib/shops";
import { BRAND_COLORS, BRAND_NAME } from "@/config/brand.config";

type AppView = "customer" | "shop" | "admin";
type OrderStatus = "Received" | "Printing" | "Ready" | "Collected";
type DemoOrder = {
  id: string;
  sourceId?: string;
  customer: string;
  details: string;
  amount: number;
  code: string;
  status: OrderStatus;
  time: string;
};
type UploadedFile = { file: File; pages: number };
type AdminOrder = {
  id: string;
  status: string;
  total_amount: number;
  created_at: string;
  shops?: { name: string } | null;
  payments?: Array<{ id: string; status: string; amount: number }>;
};
type AdminComplaint = { id: string; order_id: string; category: string; description: string; status: string };

const initialOrders: DemoOrder[] = [
  { id: "PN-2418", customer: "Aarav Mehta", details: "Lecture-notes.pdf · 42 pages · 2 copies", amount: 176, code: "482913", status: "Printing", time: "2 min ago" },
  { id: "PN-2417", customer: "Diya Sharma", details: "Lab-report.pdf · 18 pages · 1 copy", amount: 42, code: "731605", status: "Ready", time: "8 min ago" },
  { id: "PN-2416", customer: "Ishaan Rao", details: "Project-final.pdf · 26 pages · 1 copy", amount: 98, code: "196274", status: "Received", time: "16 min ago" }
];

const allowedExtensions = [".pdf", ".doc", ".docx", ".ppt", ".pptx", ".jpg", ".jpeg", ".png", ".webp"];
const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";
const LocationPicker = dynamic(() => import("@/components/shops/LocationPicker"), { ssr: false });
const formatRupees = (value: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(value);

function getStatusClass(status: OrderStatus) {
  if (status === "Ready") return "status-pill status-ready";
  if (status === "Printing") return "status-pill status-printing";
  return "status-pill";
}

function previewFile(file: File) {
  const url = URL.createObjectURL(file);
  const preview = window.open(url, "_blank");
  if (!preview) {
    URL.revokeObjectURL(url);
    return false;
  }
  preview.opener = null;
  window.setTimeout(() => URL.revokeObjectURL(url), 120_000);
  return true;
}

export default function Home() {
  const [view, setView] = useState<AppView>("customer");
  const [files, setFiles] = useState<UploadedFile[]>([]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("view") !== "shop") return;
    setView("shop");
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${window.location.hash}`);
  }, []);
  const [processingFiles, setProcessingFiles] = useState(false);
  const [uploadingOrder, setUploadingOrder] = useState(false);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [shops, setShops] = useState<Shop[]>(demoMode ? demoShops : []);
  const [platformFee, setPlatformFee] = useState({ type: "percentage", value: 3 });
  const [fileError, setFileError] = useState("");
  const [shopId, setShopId] = useState(demoMode ? demoShops[0].id : "");
  const [options, setOptions] = useState<PrintOptions>({
    color: "bw",
    paperSize: "A4",
    sides: "single",
    copies: 1,
    pages: 1,
    binding: false,
    lamination: false
  });
  const [pageRange, setPageRange] = useState("");
  const [toast, setToast] = useState("");
  const [pickup, setPickup] = useState("");
  const [orders, setOrders] = useState(initialOrders);
  const [accepting, setAccepting] = useState(true);
  const [approved, setApproved] = useState<string[]>([]);
  const [pickupEntry, setPickupEntry] = useState("");
  const [pickupOrderId, setPickupOrderId] = useState("");
  const [authOpen, setAuthOpen] = useState(false);
  const [authMethod, setAuthMethod] = useState<"email" | "phone">("email");
  const [authValue, setAuthValue] = useState("");
  const [authCode, setAuthCode] = useState("");
  const [authSent, setAuthSent] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [shopAccount, setShopAccount] = useState<{ id: string; name: string; status: string; accepting_orders: boolean } | null>(null);
  const [shopPrices, setShopPrices] = useState({ bw_per_page: 2, color_per_page: 8, a3_multiplier: 2, double_sided_discount: 0.1, binding_price: 25, lamination_price: 20 });
  const [shopPriceSaving, setShopPriceSaving] = useState(false);
  const [shopStats, setShopStats] = useState<{ ordersToday: number; earningsToday: number; readyForPickup: number; averageRating: number; reviewCount: number } | null>(null);
  const [shopError, setShopError] = useState("");
  const [registration, setRegistration] = useState({
    name: "", address: "", city: "Bengaluru", phone: "", collegeName: "",
    latitude: 12.9345, longitude: 77.6051,
    services: ["Xerox", "Photocopy", "Black & White Print"], keywords: "", photoUrl: "",
    openingHours: { open: "09:00", close: "21:00" }
  });
  const [shopLocationPickerOpen, setShopLocationPickerOpen] = useState(false);
  const [adminShops, setAdminShops] = useState<Array<{ id: string; name: string; address: string; city: string; phone: string }>>([]);
  const [adminOrders, setAdminOrders] = useState<AdminOrder[]>([]);
  const [adminComplaints, setAdminComplaints] = useState<AdminComplaint[]>([]);
  const [adminFee, setAdminFee] = useState({ feeType: "percentage", feeValue: 3 });
  const [demoComplaintResolved, setDemoComplaintResolved] = useState(false);
  const [adminStats, setAdminStats] = useState<{ ordersToday: number; grossToday: number; activeShops: number; pendingShops: number } | null>(null);
  const [alertsEnabled, setAlertsEnabled] = useState(false);
  const [shopSearch, setShopSearch] = useState("");
  const [locationPickerRequest, setLocationPickerRequest] = useState(0);
  const knownOrderCount = useRef<number | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const { areaName: currentArea, status: currentLocationStatus, detectLocation } = useLocation();

  const shop = shops.find((item) => item.id === shopId) ?? shops[0] ?? demoShops[0];
  const totalPages = files.reduce((total, item) => total + item.pages, 0);
  const selectedPages = useMemo(
    () => files.length ? countSelectedPages(pageRange, totalPages) : 0,
    [files.length, pageRange, totalPages]
  );
  const pendingShopList = demoMode
    ? [
        { id: "Bright Pages Studio", name: "Bright Pages Studio", details: "12, 5th Cross, Koramangala · Ramesh Kumar", city: "Bengaluru" },
        { id: "The Copy Corner", name: "The Copy Corner", details: "Near Christ University, Hosur Road · Neha Joseph", city: "Bengaluru" },
        { id: "Campus Print Hub", name: "Campus Print Hub", details: "Jayanagar 4th Block · Arjun Nair", city: "Bengaluru" }
      ]
    : adminShops.map((item) => ({
        id: item.id,
        name: item.name,
        details: `${item.address} · ${item.phone}`,
        city: item.city
      }));
  const demoComplaints: AdminComplaint[] = [
      { id: "DEMO-C1", order_id: "PN-2416", category: "print_quality", description: "The print is lighter than expected. Please check the shop's printer calibration.", status: "open" }
  ];
  const visibleComplaints = demoMode ? (demoComplaintResolved ? [] : demoComplaints) : adminComplaints;
  const calculatedPrice = calculatePrice(
    { ...options, pages: selectedPages ?? 0 },
    {
      bw_per_page: shop.bw,
      color_per_page: shop.color,
      a3_multiplier: shop.bw ? shop.a3 / shop.bw : 2,
      double_sided_discount: shop.doubleDiscount,
      binding_price: shop.binding,
      lamination_price: shop.lamination
    },
    platformFee.type === "percentage" ? platformFee.value / 100 : 0
  );
  const price = platformFee.type === "flat"
    ? {
        ...calculatedPrice,
        platformFee: platformFee.value,
        total: calculatedPrice.printing + calculatedPrice.finishing + platformFee.value
      }
    : calculatedPrice;
  useEffect(() => {
    try {
      const selectedShop = JSON.parse(sessionStorage.getItem("marketplace-selected-shop") ?? "null");
      if (!selectedShop?.id) return;
      if (demoMode) sessionStorage.removeItem("marketplace-selected-shop");
      setShops((current) => [selectedShop, ...current.filter((item) => item.id !== selectedShop.id)]);
      setShopId(selectedShop.id);
      window.setTimeout(() => document.getElementById("upload")?.scrollIntoView({ behavior: "smooth" }), 300);
    } catch (error) {
      console.warn("Selected shop could not be restored:", error);
    }
  }, []);

  useEffect(() => {
    if (demoMode || view !== "shop") return;
    let active = true;
    const refresh = async () => {
      try {
        const response = await fetch("/api/shop/orders", { cache: "no-store" });
        const payload = await response.json();
        if (!response.ok) {
          if (response.status === 404) {
            setShopAccount(null);
            setShopError(payload.error ?? "Register your shop to continue.");
            return;
          }
          throw new Error(payload.error ?? "Could not load shop orders.");
        }
        if (!active) return;
        const previousCount = knownOrderCount.current;
        const loadedOrders = (payload.orders ?? []).map((order: {
          id: string; status: string; total_amount: number; print_options: { pages?: number; copies?: number };
          created_at: string; order_files?: Array<{ original_name: string; page_count: number }>;
        }): DemoOrder => ({
          id: order.id.slice(0, 8).toUpperCase(),
          sourceId: order.id,
          customer: "Customer",
          details: `${(order.order_files ?? []).map((file) => file.original_name).join(", ")} · ${order.print_options.pages ?? 1} pages · ${order.print_options.copies ?? 1} ${order.print_options.copies === 1 ? "copy" : "copies"}`,
          amount: Number(order.total_amount),
          code: "",
          status: (order.status === "received" ? "Received" : order.status === "printing" ? "Printing" : order.status === "ready" ? "Ready" : "Collected") as OrderStatus,
          time: new Date(order.created_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
        }));
        setOrders(loadedOrders);
        setShopAccount(payload.shop);
        setAccepting(payload.shop.accepting_orders);
        setShopStats(payload.stats);
        setShopError("");
        const priceResponse = await fetch("/api/shop/prices", { cache: "no-store" });
        const pricePayload = await priceResponse.json();
        if (priceResponse.ok) setShopPrices(pricePayload.prices);
        else if (priceResponse.status !== 404) throw new Error(pricePayload.error ?? "Could not load shop prices.");
        if (previousCount !== null && loadedOrders.length > previousCount && alertsEnabled) {
          if ("Notification" in window && Notification.permission === "granted") {
            new Notification(`New ${BRAND_NAME} order`, { body: "A new print order is waiting in your dashboard." });
          }
          try {
            const audio = new AudioContext();
            const oscillator = audio.createOscillator();
            const gain = audio.createGain();
            oscillator.connect(gain);
            gain.connect(audio.destination);
            oscillator.frequency.value = 740;
            gain.gain.value = 0.06;
            oscillator.start();
            oscillator.stop(audio.currentTime + 0.16);
            oscillator.onended = () => void audio.close();
          } catch (error) {
            console.warn("Order alert sound could not be played:", error);
          }
        }
        knownOrderCount.current = loadedOrders.length;
      } catch (error) {
        if (active) setShopError(error instanceof Error ? error.message : "Could not load shop orders.");
      }
    };
    void refresh();
    const interval = window.setInterval(() => void refresh(), 15000);
    return () => { active = false; window.clearInterval(interval); };
  }, [alertsEnabled, signedIn, view]);

  useEffect(() => {
    if (demoMode || view !== "admin") return;
    let active = true;
    void Promise.all([
      fetch("/api/admin/shops", { cache: "no-store" }).then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error ?? "Could not load applications.");
        if (active) setAdminShops(payload.shops ?? []);
      }),
      fetch("/api/admin/overview", { cache: "no-store" }).then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error ?? "Could not load marketplace overview.");
        if (active) {
          setAdminStats(payload);
          setAdminOrders(payload.orders ?? []);
        }
      }),
      fetch("/api/admin/fee", { cache: "no-store" }).then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error ?? "Could not load platform fee.");
        if (active) setAdminFee({ feeType: payload.feeType, feeValue: payload.feeValue });
      }),
      fetch("/api/admin/complaints", { cache: "no-store" }).then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error ?? "Could not load complaints.");
        if (active) setAdminComplaints(payload.complaints ?? []);
      })
    ]).catch((error: unknown) => { if (active) setToast(error instanceof Error ? error.message : "Could not load admin data."); });
    return () => { active = false; };
  }, [signedIn, view]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (demoMode) return;
    let active = true;
    let subscription: { unsubscribe: () => void } | undefined;
    void import("@/lib/supabase/client").then(({ createClient }) => {
      const supabase = createClient();
      void supabase.auth.getSession().then(({ data }) => {
        if (active) setSignedIn(Boolean(data.session));
      });
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        if (active) setSignedIn(Boolean(session));
      });
      subscription = data.subscription;
    }).catch((error: unknown) => setToast(error instanceof Error ? error.message : "Could not restore sign-in state."));
    return () => { active = false; subscription?.unsubscribe(); };
  }, []);

  async function addFiles(event: ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(event.target.files ?? []);
    event.target.value = "";
    setFileError("");
    setProcessingFiles(picked.length > 0);
    const accepted: UploadedFile[] = [];
    try {
      for (const file of picked) {
        const extension = `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`;
        if (!allowedExtensions.includes(extension)) {
          setFileError(`${file.name}: this file type is not supported.`);
          continue;
        }
        if (file.size > 20 * 1024 * 1024) {
          setFileError(`${file.name}: files must be 20 MB or smaller.`);
          continue;
        }
        let pages = 1;
        if (extension === ".pdf") {
          try {
            const { PDFDocument } = await import("pdf-lib");
            const pdf = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
            pages = pdf.getPageCount();
          } catch {
            setFileError(`${file.name}: could not read this PDF. Try exporting it again.`);
            continue;
          }
        }
        accepted.push({ file, pages });
      }
      if (accepted.length) {
        setFiles((current) => [...current, ...accepted]);
        setOptions((current) => ({ ...current, pages: totalPages + accepted.reduce((sum, item) => sum + item.pages, 0) }));
      }
    } finally {
      setProcessingFiles(false);
    }
  }

  function updateOption<K extends keyof PrintOptions>(key: K, value: PrintOptions[K]) {
    setOptions((current) => ({ ...current, [key]: value }));
  }

  async function placeOrder(event: FormEvent) {
    event.preventDefault();
    if (files.length === 0) {
      setFileError("Add at least one document to continue.");
      return;
    }
    if (!selectedPages) {
      setFileError(`Enter a valid page range between 1 and ${totalPages}, e.g. 1-4, 8.`);
      return;
    }
    if (!demoMode && !shops.some((item) => item.id === shopId)) {
      setFileError("Choose an available shop before continuing.");
      return;
    }
    if (demoMode) {
      const code = String(Math.floor(100000 + Math.random() * 900000));
      setPickup(code);
      setOrders((current) => [{
        id: `PN-${Math.floor(2500 + Math.random() * 700)}`,
        customer: "You",
        details: `${files.map((item) => item.file.name).join(", ")} · ${selectedPages} pages · ${options.copies} ${options.copies === 1 ? "copy" : "copies"}`,
        amount: price.total,
        code,
        status: "Received",
        time: "Just now"
      }, ...current]);
      return;
    }

    setUploadingOrder(true);
    try {
      const createResponse = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shopId: shop.id,
          options: { ...options, pages: selectedPages, pageRange },
          files: files.map(({ file, pages }) => ({ name: file.name, size: file.size, type: file.type, pages }))
        })
      });
      const created = await createResponse.json();
      if (!createResponse.ok) throw new Error(created.error ?? "Could not create your order.");
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      for (const [index, item] of files.entries()) {
        const target = created.uploads[index] as { path: string; token: string } | undefined;
        if (!target) throw new Error("A secure upload link is missing. Please try again.");
        const { error } = await supabase.storage.from("print-files")
          .uploadToSignedUrl(target.path, target.token, item.file, { contentType: item.file.type });
        if (error) throw new Error(`Could not upload ${item.file.name}: ${error.message}`);
      }
      const finalizeResponse = await fetch("/api/orders/finalize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: created.orderId })
      });
      const finalized = await finalizeResponse.json();
      if (!finalizeResponse.ok) throw new Error(finalized.error ?? "Could not verify uploaded files.");

      const paymentResponse = await fetch("/api/payments/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: created.orderId })
      });
      const payment = await paymentResponse.json();
      if (!paymentResponse.ok) throw new Error(payment.error ?? "Could not start payment.");
      const RazorpayConstructor = (window as Window & { Razorpay?: new (options: Record<string, unknown>) => { open: () => void } }).Razorpay;
      if (!RazorpayConstructor) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://checkout.razorpay.com/v1/checkout.js";
          script.onload = () => resolve();
          script.onerror = () => reject(new Error("Payment checkout could not be loaded."));
          document.body.appendChild(script);
        });
      }
      const Razorpay = (window as Window & { Razorpay?: new (options: Record<string, unknown>) => { open: () => void } }).Razorpay;
      if (!Razorpay) throw new Error("Payment checkout is not available.");
      new Razorpay({
        key: payment.keyId,
        amount: payment.amount,
        currency: "INR",
        name: BRAND_NAME,
        description: `Print order ${created.orderId}`,
        order_id: payment.razorpayOrderId,
        handler: async (result: Record<string, string>) => {
          const verifyResponse = await fetch("/api/payments/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...result, orderId: created.orderId })
          });
          const verified = await verifyResponse.json();
          if (!verifyResponse.ok) {
            setToast(verified.error ?? "Payment verification failed. Contact support before retrying.");
            return;
          }
          setPickup(created.pickupCode);
        },
        theme: { color: BRAND_COLORS.coral }
      }).open();
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Something went wrong while placing your order.");
    } finally {
      setUploadingOrder(false);
    }
  }

  async function sendOtp(event: FormEvent) {
    event.preventDefault();
    setAuthMessage("");
    if (demoMode) {
      setAuthSent(true);
      setAuthMessage("Demo sign-in: enter any 6-digit code.");
      return;
    }
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const result = authMethod === "email"
        ? await supabase.auth.signInWithOtp({ email: authValue })
        : await supabase.auth.signInWithOtp({ phone: authValue });
      if (result.error) throw result.error;
      setAuthSent(true);
      setAuthMessage(`A one-time code was sent to ${authValue}.`);
    } catch (error) {
      setAuthMessage(error instanceof Error ? error.message : "Could not send your sign-in code.");
    }
  }

  async function verifyOtp(event: FormEvent) {
    event.preventDefault();
    setAuthMessage("");
    if (demoMode) {
      if (!/^\d{6}$/.test(authCode)) {
        setAuthMessage("Enter a 6-digit code.");
        return;
      }
      setSignedIn(true);
      setAuthOpen(false);
      setToast("Signed in to your demo account.");
      return;
    }
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const result = authMethod === "email"
        ? await supabase.auth.verifyOtp({ email: authValue, token: authCode, type: "email" })
        : await supabase.auth.verifyOtp({ phone: authValue, token: authCode, type: "sms" });
      if (result.error) throw result.error;
      setSignedIn(true);
      setAuthOpen(false);
      setToast("You’re signed in.");
    } catch (error) {
      setAuthMessage(error instanceof Error ? error.message : "The code could not be verified.");
    }
  }

  function advanceStatus(id: string) {
    const order = orders.find((item) => item.id === id);
    if (!order) return;
    const next = order.status === "Received" ? "printing" : "ready";
    if (!demoMode) {
      if (!order.sourceId) {
        setToast("This order cannot be updated. Refresh the dashboard and try again.");
        return;
      }
      void fetch("/api/shop/orders/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.sourceId, status: next })
      }).then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error ?? "Could not update order.");
        setOrders((current) => current.map((item) => item.id === id ? { ...item, status: next === "printing" ? "Printing" : "Ready" } : item));
        setToast("Order status updated.");
      }).catch((error: unknown) => setToast(error instanceof Error ? error.message : "Could not update order."));
      return;
    }
    const sequence: OrderStatus[] = ["Received", "Printing", "Ready", "Collected"];
    setOrders((current) => current.map((order) => {
      if (order.id !== id) return order;
      const index = sequence.indexOf(order.status);
      return { ...order, status: sequence[Math.min(index + 1, sequence.length - 1)] };
    }));
    setToast("Order status updated.");
  }

  function verifyPickup(event: FormEvent) {
    event.preventDefault();
    if (!demoMode) {
      if (!pickupOrderId) {
        setToast("Choose the ready order you are collecting.");
        return;
      }
      void fetch("/api/shop/orders/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: pickupOrderId, status: "collected", pickupCode: pickupEntry })
      }).then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error ?? "Pickup verification failed.");
        setOrders((current) => current.map((order) => order.sourceId === pickupOrderId ? { ...order, status: "Collected" } : order));
        setPickupEntry("");
        setPickupOrderId("");
        setToast("Pickup verified. Order marked collected.");
      }).catch((error: unknown) => setToast(error instanceof Error ? error.message : "Pickup verification failed."));
      return;
    }
    const match = orders.find((order) => order.code === pickupEntry && order.status === "Ready");
    if (!match) {
      setToast("No ready order found for that pickup code.");
      return;
    }
    advanceStatus(match.id);
    setPickupEntry("");
    setToast(`Pickup verified for order ${match.id}.`);
  }

  async function registerShop(event: FormEvent) {
    event.preventDefault();
    try {
      const response = await fetch("/api/shop/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...registration,
          keywords: registration.keywords.split(",").map((keyword) => keyword.trim()).filter(Boolean)
        })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Could not register your shop.");
      setShopAccount({ id: payload.shopId, name: registration.name, status: "pending", accepting_orders: false });
      setShopError("");
      setToast("Shop application submitted for admin review.");
    } catch (error) {
      setShopError(error instanceof Error ? error.message : "Could not register your shop.");
    }
  }

  function selectShopForPrint(selectedShop: Shop) {
    setShops((current) => [selectedShop, ...current.filter((item) => item.id !== selectedShop.id)]);
    setShopId(selectedShop.id);
    setToast(`${selectedShop.name} selected.`);
  }

  function openCustomerLocationPicker() {
    setView("customer");
    setLocationPickerRequest((current) => current + 1);
    window.setTimeout(() => document.getElementById("shops")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
  }

  async function requestCurrentLocation() {
    const detected = await detectLocation();
    if (!detected) openCustomerLocationPicker();
  }

  function goToPrintForm() {
    setView("customer");
    window.setTimeout(() => document.getElementById("upload")?.scrollIntoView({ behavior: "smooth", block: "center" }), 80);
  }

  async function decideShop(shopId: string, decision: "approved" | "rejected") {
    if (demoMode) {
      setApproved((current) => [...current, shopId]);
      setToast(`${shopId} ${decision}.`);
      return;
    }
    try {
      const response = await fetch("/api/admin/shops", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shopId, decision })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Could not update shop application.");
      setAdminShops((current) => current.filter((shop) => shop.id !== shopId));
      setToast(`Shop application ${decision}.`);
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Could not update shop application.");
    }
  }

  async function downloadOrderFiles(order: DemoOrder) {
    if (demoMode || !order.sourceId) {
      setToast("Demo files are represented by sample order details.");
      return;
    }
    try {
      const response = await fetch(`/api/shop/orders/files?orderId=${encodeURIComponent(order.sourceId)}`);
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Could not create secure file links.");
      (payload.files as Array<{ name: string; url: string }>).forEach(({ url }) => window.open(url, "_blank", "noopener,noreferrer"));
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Could not download order files.");
    }
  }

  async function toggleAccepting() {
    const next = !accepting;
    if (!demoMode) {
      try {
        const response = await fetch("/api/shop/accepting", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ accepting: next })
        });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error ?? "Could not update availability.");
      } catch (error) {
        setToast(error instanceof Error ? error.message : "Could not update availability.");
        return;
      }
    }
    setAccepting(next);
    setToast(`Your shop is ${next ? "now accepting" : "not accepting"} orders.`);
  }

  async function saveAdminFee(event: FormEvent) {
    event.preventDefault();
    if (demoMode) {
      setPlatformFee({ type: adminFee.feeType, value: adminFee.feeValue });
      setToast("Demo platform fee saved.");
      return;
    }
    try {
      const response = await fetch("/api/admin/fee", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(adminFee)
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Could not save platform fee.");
      setPlatformFee({ type: adminFee.feeType, value: adminFee.feeValue });
      setToast("Platform fee updated.");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Could not save platform fee.");
    }
  }

  async function updateComplaint(complaintId: string, status: "in_review" | "resolved") {
    if (demoMode) {
      setDemoComplaintResolved(true);
      setToast("Demo complaint updated.");
      return;
    }
    try {
      const response = await fetch("/api/admin/complaints", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ complaintId, status })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Could not update complaint.");
      if (status === "resolved") setAdminComplaints((current) => current.filter((complaint) => complaint.id !== complaintId));
      else setAdminComplaints((current) => current.map((item) => item.id === complaintId ? { ...item, status } : item));
      setToast(status === "resolved" ? "Complaint resolved." : "Complaint moved to review.");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Could not update complaint.");
    }
  }

  async function refundPayment(paymentId: string) {
    if (!window.confirm("Issue a full refund for this payment?")) return;
    try {
      const response = await fetch("/api/admin/refund", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentId })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Could not refund payment.");
      setAdminOrders((current) => current.map((order) => ({
        ...order,
        payments: order.payments?.map((payment) => payment.id === paymentId ? { ...payment, status: "refunded" } : payment)
      })));
      setToast(`Refund of ${formatRupees(payload.amount)} issued.`);
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Could not refund payment.");
    }
  }

  function exportAdminReport() {
    const rows = demoMode
      ? orders.map((order) => [order.id, order.status, order.amount, order.time])
      : adminOrders.map((order) => [
          order.id,
          order.status,
          order.total_amount,
          new Date(order.created_at).toISOString()
        ]);
    const csv = [
      ["order_id", "status", "amount_inr", "created_at"].join(","),
      ...rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","))
    ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "print-orders.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  async function saveShopPrices(event: FormEvent) {
    event.preventDefault();
    if (!demoMode) {
      setShopPriceSaving(true);
      try {
        const response = await fetch("/api/shop/prices", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(shopPrices)
        });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error ?? "Could not save prices.");
        setShopPrices(payload.prices);
      } catch (error) {
        setToast(error instanceof Error ? error.message : "Could not save prices.");
        setShopPriceSaving(false);
        return;
      }
      setShopPriceSaving(false);
    }
    setShops((current) => current.map((item) => item.id === shopAccount?.id ? {
      ...item,
      bw: shopPrices.bw_per_page,
      color: shopPrices.color_per_page,
      a3: shopPrices.bw_per_page * shopPrices.a3_multiplier,
      doubleDiscount: shopPrices.double_sided_discount,
      binding: shopPrices.binding_price,
      lamination: shopPrices.lamination_price
    } : item));
    setToast("Shop prices saved.");
  }

  return (
    <>
      <Header
        view={view}
        setView={setView}
        signedIn={signedIn}
        onLogin={() => setAuthOpen(true)}
        onPrintNow={goToPrintForm}
        onOpenLocation={openCustomerLocationPicker}
      />

      {view === "customer" && (
        <main className="landing-page">
          <Hero
            searchValue={shopSearch}
            onSearchChange={setShopSearch}
            locationLabel={currentArea || "Choose location"}
            onOpenLocation={openCustomerLocationPicker}
            onUseCurrentLocation={() => void requestCurrentLocation()}
            locating={currentLocationStatus === "locating"}
            estimatedPrice={price.total}
            selectedShopName={shop.name}
            onSearch={() => document.getElementById("shops")?.scrollIntoView({ behavior: "smooth", block: "start" })}
          >
              <form id="upload" className="hero-card landing-order-card" onSubmit={placeOrder}>
                <div className="card-head">
                  <h2 className="font-display font-semibold text-brand-navy">Start a print order</h2>
                  <div className="step-track" aria-label="Upload, options, pay, pickup">
                    <span className="current">01 <span className="step-word">Upload</span></span><i className="step-dot current" />
                    <span>02 <span className="step-word">Options</span></span><i className="step-dot" />
                    <span>03 <span className="step-word">Pay</span></span><i className="step-dot" />
                    <span>04 <span className="step-word">Pickup</span></span>
                  </div>
                </div>
                <input ref={fileInput} className="file-input" type="file" multiple accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png,.webp" onChange={addFiles} />
                <div
                  className={`upload-zone ${isDraggingFiles ? "is-dragging" : ""}`}
                  onClick={() => fileInput.current?.click()}
                  onDragEnter={(event) => { event.preventDefault(); setIsDraggingFiles(true); }}
                  onDragOver={(event) => { event.preventDefault(); setIsDraggingFiles(true); }}
                  onDragLeave={() => setIsDraggingFiles(false)}
                  onDrop={(event) => { event.preventDefault(); setIsDraggingFiles(false); if (fileInput.current) { const transfer = new DataTransfer(); Array.from(event.dataTransfer.files).forEach((file) => transfer.items.add(file)); fileInput.current.files = transfer.files; void addFiles({ target: fileInput.current } as ChangeEvent<HTMLInputElement>); } }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); fileInput.current?.click(); } }}
                >
                  <span className="upload-icon"><UploadCloud size={21} /></span>
                  <strong>Drop your files here or <span style={{ color: "var(--blue)" }}>browse</span></strong>
                  <p>PDF, DOCX, PPT, JPG, PNG · up to 20 MB per file</p>
                  {(processingFiles || uploadingOrder) && (
                    <div className="upload-progress" role="progressbar" aria-label={uploadingOrder ? "Uploading print files securely" : "Preparing selected files"}>
                      <span />
                    </div>
                  )}
                  {files.length > 0 && (
                    <div className="file-list">
                      {files.map((item, index) => (
                        <div className="file-row" key={`${item.file.name}-${index}`} onClick={(event) => event.stopPropagation()}>
                          <span><FileText size={12} style={{ verticalAlign: "middle", marginRight: 5 }} />{item.file.name} · {item.file.name.toLowerCase().endsWith(".pdf") ? `${item.pages} ${item.pages === 1 ? "page" : "pages"}` : "page count estimated"}</span>
                          {(/\.(pdf|jpg|jpeg|png|webp)$/i).test(item.file.name) && <button className="file-remove" type="button" onClick={() => { if (!previewFile(item.file)) setToast("Allow pop-ups to preview this file."); }}>Preview</button>}
                          <button className="file-remove" type="button" aria-label={`Remove ${item.file.name}`} onClick={() => setFiles((current) => current.filter((_, fileIndex) => fileIndex !== index))}><X size={14} /></button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                {fileError && <p role="alert" style={{ color: "#b42318", fontSize: 11, margin: "8px 0 0" }}>{fileError}</p>}
                <div className="form-row">
                  <div className="field">
                    <label htmlFor="shop-select">Choose a shop</label>
                    <select id="shop-select" value={shopId} onChange={(event) => setShopId(event.target.value)}>
                      {!shops.length && <option value="">No shops accepting orders</option>}
                      {shops.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.distance}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="print-color">Print type</label>
                    <select id="print-color" value={options.color} onChange={(event) => updateOption("color", event.target.value as PrintOptions["color"])}>
                      <option value="bw">Black &amp; white</option><option value="color">Color</option>
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="paper-size">Paper size</label>
                    <select id="paper-size" value={options.paperSize} onChange={(event) => updateOption("paperSize", event.target.value as PrintOptions["paperSize"])}>
                      <option value="A4">A4</option><option value="A3">A3</option>
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="sides">Sides</label>
                    <select id="sides" value={options.sides} onChange={(event) => updateOption("sides", event.target.value as PrintOptions["sides"])}>
                      <option value="single">Single-sided</option><option value="double">Double-sided</option>
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="copies">Copies</label>
                    <input id="copies" type="number" min={1} max={100} value={options.copies} onChange={(event) => updateOption("copies", Math.max(1, Math.min(100, Number(event.target.value) || 1)))} />
                  </div>
                  <div className="field">
                    <label htmlFor="pages">Page range</label>
                    <input id="pages" value={pageRange} placeholder={files.length ? `All ${totalPages} pages` : "All pages"} onChange={(event) => setPageRange(event.target.value)} />
                  </div>
                </div>
                <div className="form-row" style={{ marginTop: 10 }}>
                  <label style={{ display: "flex", gap: 7, alignItems: "center", fontSize: 11, color: "#66758b" }}><input type="checkbox" checked={options.binding} onChange={(event) => updateOption("binding", event.target.checked)} /> Binding <span>+{formatRupees(shop.binding)}</span></label>
                  <label style={{ display: "flex", gap: 7, alignItems: "center", fontSize: 11, color: "#66758b" }}><input type="checkbox" checked={options.lamination} onChange={(event) => updateOption("lamination", event.target.checked)} /> Lamination <span>+{formatRupees(shop.lamination)}</span></label>
                </div>
                <div className="price-strip">
                  <div><small>{selectedPages ?? "Invalid range"} pages · {options.copies} {options.copies === 1 ? "copy" : "copies"}</small><div className="price-details">Print {formatRupees(price.printing)} · Finishing {formatRupees(price.finishing)} · Fee {formatRupees(price.platformFee)}</div></div>
                  <div className="price-total">{formatRupees(price.total)}</div>
                </div>
                <button className="btn btn-primary card-action" type="submit" disabled={uploadingOrder}>
                  {uploadingOrder ? "Uploading securely…" : "Continue to payment"} <ArrowRight size={15} />
                </button>
                <p className="privacy-note"><ShieldCheck size={11} style={{ verticalAlign: "middle", marginRight: 3 }} /> Files are private, securely stored, and automatically deleted after pickup or within 7 days.</p>
              </form>
          </Hero>

          <TrustStrip />
          <HowItWorks />
          <Services />
          <ShopPreview
            interactive={demoMode}
            onSelectShop={(selectedShop: Shop) => {
              selectShopForPrint(selectedShop);
              document.getElementById("upload")?.scrollIntoView({ behavior: "smooth", block: "center" });
            }}
          />

          <DeferredNearbyShops
            signedIn={signedIn}
            onSelectShop={selectShopForPrint}
            onRequireSignIn={() => setAuthOpen(true)}
            searchValue={shopSearch}
            onSearchValueChange={setShopSearch}
            locationPickerRequest={locationPickerRequest}
          />

          <Features />
          <ShopOwnerCTA onRegister={() => { setView("shop"); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
          <Testimonials />
          <FAQ />
          <Footer />
          <div className="mobile-print-bar">
            <a href="#upload" className="button-gradient inline-flex items-center justify-center gap-2 px-5 text-sm font-bold text-brand-navy">
              <Printer size={16} aria-hidden="true" /> Print now
            </a>
          </div>
        </main>
      )}

      {view === "shop" && (
        <main className="view-wrap"><div className="shell">
          {!demoMode && !shopAccount && (
            <div className="panel" style={{ maxWidth: 650, margin: "15px auto" }}>
              <div className="eyebrow">JOIN {BRAND_NAME.toUpperCase()}</div><h1 style={{ fontSize: 24, margin: "10px 0 7px" }}>Register your print shop</h1>
              <p style={{ color: "var(--muted)", fontSize: 12, lineHeight: 1.6 }}>Submit your details for admin approval. Sign in first using the account button at the top right.</p>
              {shopError && <p role="alert" style={{ color: "#b42318", fontSize: 12 }}>{shopError}</p>}
              <form onSubmit={registerShop}>
                <div className="form-row">
                  <div className="field"><label htmlFor="reg-name">Shop name</label><input id="reg-name" required value={registration.name} onChange={(event) => setRegistration({ ...registration, name: event.target.value })} /></div>
                  <div className="field"><label htmlFor="reg-phone">Shop phone</label><input id="reg-phone" required type="tel" value={registration.phone} onChange={(event) => setRegistration({ ...registration, phone: event.target.value })} /></div>
                  <div className="field"><label htmlFor="reg-address">Street address</label><input id="reg-address" required value={registration.address} onChange={(event) => setRegistration({ ...registration, address: event.target.value })} /></div>
                  <div className="field"><label htmlFor="reg-city">City</label><input id="reg-city" required value={registration.city} onChange={(event) => setRegistration({ ...registration, city: event.target.value })} /></div>
                  <div className="field"><label htmlFor="reg-college">Nearby college (optional)</label><input id="reg-college" value={registration.collegeName} onChange={(event) => setRegistration({ ...registration, collegeName: event.target.value })} /></div>
                  <div className="field"><label htmlFor="reg-open">Opens at</label><input id="reg-open" type="time" value={registration.openingHours.open} onChange={(event) => setRegistration((current) => ({ ...current, openingHours: { ...current.openingHours, open: event.target.value } }))} /></div>
                  <div className="field"><label htmlFor="reg-close">Closes at</label><input id="reg-close" type="time" value={registration.openingHours.close} onChange={(event) => setRegistration((current) => ({ ...current, openingHours: { ...current.openingHours, close: event.target.value } }))} /></div>
                </div>
                <div style={{ marginTop: 14 }}>
                  <label style={{ display: "block", fontSize: 11, color: "#66758b", fontWeight: 700, marginBottom: 7 }}>Shop location</label>
                  <p style={{ margin: "0 0 8px", fontSize: 11, color: "#667085" }}>
                    Pin: {registration.latitude.toFixed(4)}, {registration.longitude.toFixed(4)}
                  </p>
                  <button type="button" className="btn btn-outline" onClick={() => setShopLocationPickerOpen(true)}>
                    <MapPin size={14} /> Set map pin and address
                  </button>
                </div>
                <fieldset style={{ border: 0, padding: 0, margin: "15px 0 0" }}>
                  <legend style={{ fontSize: 11, color: "#66758b", fontWeight: 700, marginBottom: 7 }}>Services offered</legend>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
                    {["Xerox", "Photocopy", "Black & White Print", "Colour Print", "Binding", "Spiral Binding", "Lamination", "A3 Print", "Passport Photo", "Project Printing"].map((service) => (
                      <label key={service} style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11, color: "#66758b" }}>
                        <input
                          type="checkbox"
                          checked={registration.services.includes(service)}
                          onChange={(event) => setRegistration((current) => ({
                            ...current,
                            services: event.target.checked
                              ? [...current.services, service]
                              : current.services.filter((item) => item !== service)
                          }))}
                        />
                        {service}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <div className="field" style={{ marginTop: 13 }}>
                  <label htmlFor="reg-keywords">Search keywords (comma separated)</label>
                  <input id="reg-keywords" value={registration.keywords} onChange={(event) => setRegistration({ ...registration, keywords: event.target.value })} placeholder="xerox, photocopy, நகல், ஜெராக்ஸ்" />
                </div>
                <div className="field" style={{ marginTop: 13 }}>
                  <label htmlFor="reg-photo">Shop photo URL (optional)</label>
                  <input id="reg-photo" type="url" value={registration.photoUrl} onChange={(event) => setRegistration({ ...registration, photoUrl: event.target.value })} placeholder="https://example.com/shop-photo.jpg" />
                </div>
                <button className="btn btn-primary" style={{ width: "100%", marginTop: 16 }}>Submit for approval <ArrowRight size={15} /></button>
              </form>
              {shopLocationPickerOpen && <LocationPicker
                open
                value={{
                  lat: registration.latitude,
                  lng: registration.longitude,
                  areaName: registration.address || registration.city
                }}
                onClose={() => setShopLocationPickerOpen(false)}
                onConfirm={(nextLocation: { lat: number; lng: number; areaName: string }) => {
                  setRegistration((current) => ({
                    ...current,
                    latitude: nextLocation.lat,
                    longitude: nextLocation.lng,
                    address: current.address || nextLocation.areaName
                  }));
                  setShopLocationPickerOpen(false);
                }}
              />}
            </div>
          )}
          {!demoMode && shopAccount?.status === "pending" && <div className="notice"><Clock3 size={15} /> Your shop application is under review. We’ll enable orders after admin approval.</div>}
          {!demoMode && shopAccount?.status === "rejected" && <div className="notice" style={{ borderColor: "#f1c7c7", background: "#fff5f5", color: "#9b3434" }}>Your shop application was not approved. Contact {BRAND_NAME} support for next steps.</div>}
          {(demoMode || shopAccount?.status === "approved") && <>
          <div className="dashboard-title">
            <div><div className="eyebrow">SHOP OWNER PORTAL</div><h1>Good afternoon, {shopAccount?.name ?? "Campus Copy"}</h1><p>Here’s what’s happening at your shop today.</p></div>
            <button className={`btn ${accepting ? "btn-primary" : "btn-outline"}`} onClick={toggleAccepting}>{accepting ? <Check size={15} /> : <X size={15} />}{accepting ? "Accepting orders" : "Paused"} <ChevronDown size={14} /></button>
          </div>
          <div className="stats-grid">
            {[
              ["Orders today", shopStats ? String(shopStats.ordersToday) : "28", demoMode ? "+ 6 from yesterday" : "Paid and processing"],
              ["Today's earnings", shopStats ? formatRupees(shopStats.earningsToday) : "₹3,840", "Before payout"],
              ["Ready for pickup", shopStats ? String(shopStats.readyForPickup) : String(orders.filter((order) => order.status === "Ready").length), "Waiting at the counter"],
              ["Average rating", shopStats?.reviewCount ? `${shopStats.averageRating.toFixed(1)} ★` : "New", `${shopStats?.reviewCount ?? 284} customer reviews`]
            ].map(([label, value, note]) => <div className="stat-card" key={label}><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-note">{note}</div></div>)}
          </div>
          {shopError && !demoMode && <div className="notice" role="alert">{shopError}</div>}
          <div className="panel">
            <div className="panel-top"><div><h2>Incoming orders</h2><div className="order-sub" style={{ marginTop: 5 }}>New orders appear here every 15 seconds</div></div><button className="notice" style={{ margin: 0, padding: "7px 10px", cursor: "pointer", border: 0 }} onClick={async () => { if (!alertsEnabled && "Notification" in window && Notification.permission === "default") await Notification.requestPermission(); setAlertsEnabled((enabled) => !enabled); }}><Bell size={13} /> {alertsEnabled ? "Alerts on" : "Enable alerts"}</button></div>
            {orders.length ? <div className="order-list">{orders.map((order) => <div className="order-row" key={order.id}>
              <div><div className="order-name">{order.id} · {order.customer}</div><div className="order-sub">{order.details}</div></div>
              <div><span className={getStatusClass(order.status)}>{order.status}</span><div className="order-sub">{order.time}</div></div>
              <div><div className="order-name">{formatRupees(order.amount)}</div><div className="order-sub">{demoMode ? `Pickup code · ${order.code}` : "Pickup code verified at collection"}</div></div>
              <div style={{ display: "grid", gap: 5 }}>
                {order.status !== "Collected" && (order.status !== "Ready" || demoMode) && <button className="small-button" onClick={() => advanceStatus(order.id)}>{order.status === "Ready" ? "Mark collected" : order.status === "Received" ? "Start printing" : "Mark ready"}</button>}
                {order.status !== "Collected" && <button className="small-button" onClick={() => void downloadOrderFiles(order)}><ArrowDownToLine size={12} style={{ verticalAlign: "middle" }} /> Files</button>}
              </div>
            </div>)}</div> : <div className="empty">No orders yet.</div>}
          </div>
          <div className="panel" style={{ marginTop: 15 }}>
            <div className="panel-top"><div><h2>Verify a pickup</h2><div className="order-sub" style={{ marginTop: 5 }}>Enter the customer’s 6-digit code to mark their order collected.</div></div></div>
            <form onSubmit={verifyPickup} style={{ display: "flex", gap: 9, maxWidth: 420 }}>
              {!demoMode && <select aria-label="Ready order" value={pickupOrderId} onChange={(event) => setPickupOrderId(event.target.value)} style={{ flex: 1, minWidth: 0, border: "1px solid #e1e8f1", borderRadius: 8, padding: "10px 8px" }}><option value="">Select ready order</option>{orders.filter((order) => order.status === "Ready" && order.sourceId).map((order) => <option key={order.sourceId} value={order.sourceId}>{order.id}</option>)}</select>}
              <input aria-label="Pickup code" value={pickupEntry} onChange={(event) => setPickupEntry(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="6-digit pickup code" maxLength={6} style={{ flex: 1, border: "1px solid #e1e8f1", borderRadius: 8, padding: "10px 12px" }} />
              <button type="submit" className="btn btn-primary" style={{ padding: "9px 13px" }}>Verify code</button>
            </form>
          </div>
          <div className="panel" style={{ marginTop: 15 }}>
            <div className="panel-top"><div><h2>Print prices</h2><div className="order-sub" style={{ marginTop: 5 }}>Customers see these rates in their live quote.</div></div></div>
            <form onSubmit={saveShopPrices}>
              <div className="form-row">
                <div className="field"><label htmlFor="price-bw">B&amp;W per page (₹)</label><input id="price-bw" type="number" min="0" step="0.5" value={shopPrices.bw_per_page} onChange={(event) => setShopPrices({ ...shopPrices, bw_per_page: Number(event.target.value) })} /></div>
                <div className="field"><label htmlFor="price-color">Color per page (₹)</label><input id="price-color" type="number" min="0" step="0.5" value={shopPrices.color_per_page} onChange={(event) => setShopPrices({ ...shopPrices, color_per_page: Number(event.target.value) })} /></div>
                <div className="field"><label htmlFor="price-a3">A3 multiplier</label><input id="price-a3" type="number" min="1" step="0.1" value={shopPrices.a3_multiplier} onChange={(event) => setShopPrices({ ...shopPrices, a3_multiplier: Number(event.target.value) })} /></div>
                <div className="field"><label htmlFor="price-discount">Double-sided discount (%)</label><input id="price-discount" type="number" min="0" max="100" step="1" value={shopPrices.double_sided_discount * 100} onChange={(event) => setShopPrices({ ...shopPrices, double_sided_discount: Number(event.target.value) / 100 })} /></div>
                <div className="field"><label htmlFor="price-binding">Binding (₹)</label><input id="price-binding" type="number" min="0" step="1" value={shopPrices.binding_price} onChange={(event) => setShopPrices({ ...shopPrices, binding_price: Number(event.target.value) })} /></div>
                <div className="field"><label htmlFor="price-lamination">Lamination (₹)</label><input id="price-lamination" type="number" min="0" step="1" value={shopPrices.lamination_price} onChange={(event) => setShopPrices({ ...shopPrices, lamination_price: Number(event.target.value) })} /></div>
              </div>
              <button className="btn btn-primary" style={{ marginTop: 13 }} disabled={shopPriceSaving}>{shopPriceSaving ? "Saving…" : "Save prices"}</button>
            </form>
          </div>
          <p className="privacy-note" style={{ textAlign: "left", marginTop: 15 }}>Demo dashboard: order changes are stored only in this browser session. Production shops are scoped to their own orders by Supabase row-level security.</p>
          </>}
        </div></main>
      )}

      {view === "admin" && (
        <main className="view-wrap"><div className="shell">
          <div className="dashboard-title"><div><div className="eyebrow">PLATFORM ADMIN</div><h1>Marketplace overview</h1><p>Keep the marketplace running smoothly.</p></div><button className="btn btn-outline" onClick={exportAdminReport}><ArrowDownToLine size={15} />Export report</button></div>
          <div className="stats-grid">
            {[["Orders today", adminStats ? String(adminStats.ordersToday) : "142", "+ 12.8% this week"], ["Gross order value", adminStats ? formatRupees(adminStats.grossToday) : "₹24,680", "Paid orders today"], ["Active shops", adminStats ? String(adminStats.activeShops) : "36", `${adminStats?.pendingShops ?? 4} awaiting approval`], ["Open complaints", String(visibleComplaints.length), "Review needed"]].map(([label, value, note]) => <div className="stat-card" key={label}><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-note">{note}</div></div>)}
          </div>
          <div className="panel">
            <div className="panel-top"><div><h2>Platform fee</h2><div className="order-sub" style={{ marginTop: 5 }}>Applied by the server to each verified order quote.</div></div></div>
            <form onSubmit={saveAdminFee} style={{ display: "flex", gap: 10, maxWidth: 450, alignItems: "end" }}>
              <div className="field" style={{ flex: 1 }}><label htmlFor="fee-type">Fee type</label><select id="fee-type" value={adminFee.feeType} onChange={(event) => setAdminFee({ ...adminFee, feeType: event.target.value })}><option value="percentage">Percentage</option><option value="flat">Flat per order</option></select></div>
              <div className="field" style={{ flex: 1 }}><label htmlFor="fee-value">{adminFee.feeType === "percentage" ? "Percent" : "Amount (₹)"}</label><input id="fee-value" type="number" min="0" max={adminFee.feeType === "percentage" ? 100 : undefined} step="0.5" value={adminFee.feeValue} onChange={(event) => setAdminFee({ ...adminFee, feeValue: Number(event.target.value) })} /></div>
              <button className="btn btn-primary" style={{ padding: "10px 13px" }}>Save fee</button>
            </form>
          </div>
          <div className="panel">
            <div className="panel-top"><div><h2>Shop applications</h2><div className="order-sub" style={{ marginTop: 5 }}>Review shop details before they go live.</div></div><span className="status-pill">{pendingShopList.length} pending</span></div>
            <div className="approval-grid">
              {pendingShopList.filter((item) => demoMode ? !approved.includes(item.name) : true).map(({ id, name, details, city }) => <div className="approval-card" key={id}><div><h3>{name}</h3><p>{details}</p><p style={{ marginTop: 5 }}>{city} · Documents submitted</p></div><div className="approval-actions"><button className="small-button" onClick={() => void decideShop(id, "approved")}>Approve</button><button className="small-button" onClick={() => void decideShop(id, "rejected")}>Reject</button></div></div>)}
              {!pendingShopList.filter((item) => demoMode ? !approved.includes(item.name) : true).length && <div className="empty" style={{ gridColumn: "1 / -1" }}>All shop applications have been reviewed.</div>}
            </div>
          </div>
          <div className="panel" style={{ marginTop: 15 }}>
            <div className="panel-top"><div><h2>Customer complaints</h2><div className="order-sub" style={{ marginTop: 5 }}>Review reported order issues and record a resolution.</div></div><span className="status-pill">{visibleComplaints.length} open</span></div>
            {visibleComplaints.length ? <div className="order-list">{visibleComplaints.map((complaint) => <div className="approval-card" key={complaint.id}><div><h3>{complaint.category.replaceAll("_", " ")} · {complaint.order_id.slice(0, 8)}</h3><p style={{ maxWidth: 620, lineHeight: 1.5 }}>{complaint.description}</p><p style={{ marginTop: 5 }}>Status: {complaint.status.replaceAll("_", " ")}</p></div><div className="approval-actions"><button className="small-button" onClick={() => void updateComplaint(complaint.id, "in_review")}>Review</button><button className="small-button" onClick={() => void updateComplaint(complaint.id, "resolved")}>Resolve</button></div></div>)}</div> : <div className="empty">No open complaints.</div>}
          </div>
          <div className="panel" style={{ marginTop: 15 }}>
            <div className="panel-top"><div><h2>Recent orders and refunds</h2><div className="order-sub" style={{ marginTop: 5 }}>Full refunds are issued through Razorpay.</div></div><button className="link-btn" onClick={() => setView("shop")}>View shop dashboard <ArrowRight size={14} /></button></div>
            {demoMode ? <div className="order-list">{orders.slice(0, 3).map((order) => <div className="order-row" key={order.id}><div><div className="order-name">{order.id} · {order.customer}</div><div className="order-sub">{order.details}</div></div><div><span className={getStatusClass(order.status)}>{order.status}</span></div><div><div className="order-name">{formatRupees(order.amount)}</div><div className="order-sub">Customer payment</div></div><div><span className="order-sub">{order.time}</span></div></div>)}</div>
              : adminOrders.length ? <div className="order-list">{adminOrders.map((order) => {
                const payment = order.payments?.[0];
                const status = order.status === "received" ? "Received" : order.status === "printing" ? "Printing" : order.status === "ready" ? "Ready" : order.status === "collected" ? "Collected" : "Received";
                return <div className="order-row" key={order.id}><div><div className="order-name">{order.id.slice(0, 8).toUpperCase()} · {order.shops?.name ?? "Shop"}</div><div className="order-sub">{new Date(order.created_at).toLocaleString()}</div></div><div><span className={getStatusClass(status)}>{order.status}</span></div><div><div className="order-name">{formatRupees(Number(order.total_amount))}</div><div className="order-sub">Payment · {payment?.status ?? "pending"}</div></div><div>{payment?.status === "paid" && <button className="small-button" onClick={() => void refundPayment(payment.id)}>Full refund</button>}</div></div>;
              })}</div> : <div className="empty">No orders found.</div>}
          </div>
        </div></main>
      )}

      {pickup && <div className="modal-backdrop" role="presentation"><div className="modal" role="dialog" aria-modal="true" aria-labelledby="pickup-title">
        <span className="upload-icon"><Check size={22} /></span><h2 id="pickup-title" style={{ margin: "10px 0 4px" }}>{demoMode ? "Demo order received!" : "Order received!"}</h2><p>{demoMode ? "No payment was charged in demo mode. Show this pickup code at" : "Your payment is confirmed. Show this pickup code at"} <strong>{shop.name}</strong> when your prints are ready.</p>
        <div className="pickup-code">{pickup}</div><p style={{ fontSize: 11 }}>We’ll let you know when your order is ready for collection.</p>
        <button className="btn btn-primary" style={{ width: "100%", marginTop: 10 }} onClick={() => { setPickup(""); setFiles([]); setPageRange(""); setOptions((current) => ({ ...current, pages: 1 })); }}>Done</button>
      </div></div>}

      {authOpen && <div className="modal-backdrop" role="presentation"><div className="modal" role="dialog" aria-modal="true" aria-labelledby="auth-title" style={{ textAlign: "left" }}>
        <button aria-label="Close sign in" onClick={() => { setAuthOpen(false); setAuthMessage(""); }} style={{ float: "right", border: 0, background: "transparent", color: "#708198" }}><X size={18} /></button>
        <span className="eyebrow">WELCOME TO {BRAND_NAME.toUpperCase()}</span><h2 id="auth-title" style={{ margin: "10px 0 6px" }}>{authSent ? "Check your inbox" : "Sign in or create an account"}</h2>
        <p style={{ fontSize: 12, margin: "0 0 16px" }}>{authSent ? "Enter the one-time code to continue." : "Use your email or phone. No password needed."}</p>
        {!authSent ? <form onSubmit={sendOtp}>
          <div style={{ display: "flex", gap: 7, marginBottom: 12 }}><button type="button" className={`small-button ${authMethod === "email" ? "status-pill" : ""}`} onClick={() => setAuthMethod("email")}>Email</button><button type="button" className={`small-button ${authMethod === "phone" ? "status-pill" : ""}`} onClick={() => setAuthMethod("phone")}>Phone</button></div>
          <input required type={authMethod === "email" ? "email" : "tel"} value={authValue} onChange={(event) => setAuthValue(event.target.value)} placeholder={authMethod === "email" ? "you@example.com" : "+91 98765 43210"} style={{ width: "100%", border: "1px solid #e1e8f1", borderRadius: 8, padding: 12 }} />
          <button className="btn btn-primary" style={{ width: "100%", marginTop: 12 }}>Send one-time code</button>
        </form> : <form onSubmit={verifyOtp}>
          <input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={authCode} onChange={(event) => setAuthCode(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="6-digit code" style={{ width: "100%", border: "1px solid #e1e8f1", borderRadius: 8, padding: 12 }} />
          <button className="btn btn-primary" style={{ width: "100%", marginTop: 12 }}>Verify and sign in</button>
          <button className="link-btn" type="button" style={{ width: "100%" }} onClick={() => setAuthSent(false)}>Use a different email or phone</button>
        </form>}
        {authMessage && <p role="status" style={{ fontSize: 11, color: authMessage.includes("sent") || authMessage.includes("Demo") ? "var(--green)" : "#b42318", marginBottom: 0 }}>{authMessage}</p>}
        <p className="privacy-note" style={{ textAlign: "left", marginTop: 14 }}>By continuing, you agree to our Terms and Privacy Policy.</p>
      </div></div>}

      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
