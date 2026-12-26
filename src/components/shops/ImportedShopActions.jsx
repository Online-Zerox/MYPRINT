"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const services = [
  "Xerox", "Photocopy", "Black & White Print", "Colour Print", "Binding",
  "Spiral Binding", "Lamination", "A3 Print", "Passport Photo", "Project Printing"
];

function normalizedPhone(value) {
  return value.replace(/\D/g, "");
}

function phoneForOtp(value) {
  const digits = normalizedPhone(value);
  if (value.trim().startsWith("+")) return `+${digits}`;
  return digits.length === 10 ? `+91${digits}` : `+${digits}`;
}

export default function ImportedShopActions({ shop }) {
  const [mode, setMode] = useState(null);
  const [step, setStep] = useState("phone");
  const [phone, setPhone] = useState(shop.phone ?? "");
  const [code, setCode] = useState("");
  const [profile, setProfile] = useState({
    bw: "", color: "", a3Multiplier: "2", binding: "", lamination: "",
    open: "", close: "", services: [], photoUrl: ""
  });
  const [request, setRequest] = useState({
    requestType: "correction", contactName: "", contactEmail: "", contactPhone: "", details: ""
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function start(modeName) {
    setMode(modeName);
    setError("");
    setMessage("");
  }

  async function sendOtp(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const supabase = createClient();
      const result = await supabase.auth.signInWithOtp({ phone: phoneForOtp(phone) });
      if (result.error) throw result.error;
      setStep("otp");
      setMessage("Enter the one-time code sent to the business phone.");
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "Could not send the verification code.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const supabase = createClient();
      const result = await supabase.auth.verifyOtp({ phone: phoneForOtp(phone), token: code, type: "sms" });
      if (result.error) throw result.error;
      setStep("profile");
      setMessage("Phone verified. Complete the shop profile for admin review.");
    } catch (verifyError) {
      setError(verifyError instanceof Error ? verifyError.message : "Could not verify this code.");
    } finally {
      setBusy(false);
    }
  }

  function toggleService(service) {
    setProfile((current) => ({
      ...current,
      services: current.services.includes(service)
        ? current.services.filter((item) => item !== service)
        : [...current.services, service]
    }));
  }

  async function submitClaim(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await fetch(`/api/shops/${encodeURIComponent(shop.id)}/claim`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bw: Number(profile.bw),
          color: Number(profile.color),
          a3Multiplier: Number(profile.a3Multiplier),
          binding: Number(profile.binding),
          lamination: Number(profile.lamination),
          openingHours: { open: profile.open, close: profile.close },
          services: profile.services,
          photoUrl: profile.photoUrl.trim() || null
        })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Could not submit the claim.");
      setMode(null);
      setMessage(payload.needsManualVerification
        ? "Claim submitted. An admin will verify ownership because this listing has no public business phone."
        : "Claim submitted for admin verification. The listing will be updated after approval.");
    } catch (claimError) {
      setError(claimError instanceof Error ? claimError.message : "Could not submit this claim.");
    } finally {
      setBusy(false);
    }
  }

  async function submitListingRequest(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await fetch(`/api/shops/${encodeURIComponent(shop.id)}/listing-requests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request)
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Could not submit this request.");
      setMode(null);
      setMessage("Request received. An admin will review it within a few days.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not submit this request.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {shop.phone && (
        <a
          href={`tel:${shop.phone.replace(/[^\d+]/g, "")}`}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#e2e5ed] px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Call
        </a>
      )}
      <a
        href={shop.mapUrl}
        target="_blank"
        rel="noreferrer"
        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#e2e5ed] px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
      >
        Directions
      </a>
      <button
        type="button"
        onClick={() => start("claim")}
        className="inline-flex min-h-9 items-center rounded-xl border border-brand-blue px-3 py-2 text-xs font-bold text-brand-blue hover:bg-brand-ice"
      >
        Own this shop? Claim it free
      </button>
      <button type="button" onClick={() => start("request")} className="text-xs font-medium text-slate-500 underline underline-offset-2">
        Remove or correct this listing
      </button>

      {message && <p role="status" className="mb-0 w-full text-xs text-emerald-700">{message}</p>}
      {error && <p role="alert" className="mb-0 w-full text-xs text-red-700">{error}</p>}

      {mode === "claim" && (
        <div className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="m-0 text-sm font-bold text-brand-navy">Claim {shop.name}</h3>
            <button type="button" onClick={() => setMode(null)} className="text-xs font-semibold text-slate-500">Close</button>
          </div>
          {step === "phone" && (
            <form onSubmit={sendOtp} className="space-y-2">
              <label className="block text-xs font-medium text-slate-600">
                {shop.phone ? "Business phone (OTP required)" : "Your phone number (OTP required)"}
                <input required type="tel" value={phone} readOnly={Boolean(shop.phone)} onChange={(event) => setPhone(event.target.value)} className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm" />
              </label>
              {!shop.phone && <p className="m-0 text-xs text-slate-500">No public business phone is listed, so an admin will manually verify this claim.</p>}
              <button disabled={busy} className="min-h-9 rounded-lg bg-brand-blue px-3 text-xs font-bold text-white disabled:opacity-60">{busy ? "Sending…" : "Send OTP"}</button>
            </form>
          )}
          {step === "otp" && (
            <form onSubmit={verifyOtp} className="space-y-2">
              <label className="block text-xs font-medium text-slate-600">
                One-time code
                <input required inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(event) => setCode(event.target.value)} className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm" />
              </label>
              <button disabled={busy} className="min-h-9 rounded-lg bg-brand-blue px-3 text-xs font-bold text-white disabled:opacity-60">{busy ? "Verifying…" : "Verify phone"}</button>
            </form>
          )}
          {step === "profile" && (
            <form onSubmit={submitClaim} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                {[
                  ["bw", "B&W ₹/page", "0.01"],
                  ["color", "Colour ₹/page", "0.01"],
                  ["a3Multiplier", "A3 multiplier", "1"],
                  ["binding", "Binding ₹", "0"],
                  ["lamination", "Lamination ₹", "0"]
                ].map(([field, label, min]) => (
                  <label key={field} className="text-xs font-medium text-slate-600">
                    {label}
                    <input required type="number" min={min} step="0.5" value={profile[field]} onChange={(event) => setProfile({ ...profile, [field]: event.target.value })} className="mt-1 min-h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm" />
                  </label>
                ))}
                <label className="text-xs font-medium text-slate-600">
                  Opens
                  <input required type="time" value={profile.open} onChange={(event) => setProfile({ ...profile, open: event.target.value })} className="mt-1 min-h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm" />
                </label>
                <label className="text-xs font-medium text-slate-600">
                  Closes
                  <input required type="time" value={profile.close} onChange={(event) => setProfile({ ...profile, close: event.target.value })} className="mt-1 min-h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm" />
                </label>
              </div>
              <fieldset>
                <legend className="mb-1 text-xs font-medium text-slate-600">Services</legend>
                <div className="flex flex-wrap gap-2">
                  {services.map((service) => (
                    <label key={service} className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-600">
                      <input type="checkbox" checked={profile.services.includes(service)} onChange={() => toggleService(service)} />
                      {service}
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="block text-xs font-medium text-slate-600">
                Shop photo URL (optional)
                <input type="url" value={profile.photoUrl} onChange={(event) => setProfile({ ...profile, photoUrl: event.target.value })} className="mt-1 min-h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm" />
              </label>
              <button disabled={busy || profile.services.length === 0} className="min-h-10 rounded-lg bg-brand-blue px-3 text-xs font-bold text-white disabled:opacity-60">{busy ? "Submitting…" : "Submit for admin verification"}</button>
            </form>
          )}
        </div>
      )}

      {mode === "request" && (
        <form onSubmit={submitListingRequest} className="w-full space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="m-0 text-sm font-bold text-brand-navy">Request a listing change</h3>
            <button type="button" onClick={() => setMode(null)} className="text-xs font-semibold text-slate-500">Close</button>
          </div>
          <label className="block text-xs font-medium text-slate-600">
            Request type
            <select value={request.requestType} onChange={(event) => setRequest({ ...request, requestType: event.target.value })} className="mt-1 min-h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm">
              <option value="correction">Correct listing details</option>
              <option value="removal">Remove this listing</option>
            </select>
          </label>
          <input required aria-label="Your name" placeholder="Your name" value={request.contactName} onChange={(event) => setRequest({ ...request, contactName: event.target.value })} className="min-h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm" />
          <div className="grid grid-cols-2 gap-2">
            <input type="email" aria-label="Email" placeholder="Email (optional)" value={request.contactEmail} onChange={(event) => setRequest({ ...request, contactEmail: event.target.value })} className="min-h-9 min-w-0 rounded-lg border border-slate-300 bg-white px-2 text-sm" />
            <input type="tel" aria-label="Phone" placeholder="Phone (optional)" value={request.contactPhone} onChange={(event) => setRequest({ ...request, contactPhone: event.target.value })} className="min-h-9 min-w-0 rounded-lg border border-slate-300 bg-white px-2 text-sm" />
          </div>
          <textarea required minLength={10} maxLength={2000} aria-label="Request details" placeholder="Describe the correction or removal request (at least 10 characters)." value={request.details} onChange={(event) => setRequest({ ...request, details: event.target.value })} className="min-h-20 w-full rounded-lg border border-slate-300 bg-white p-2 text-sm" />
          <button disabled={busy} className="min-h-9 rounded-lg bg-brand-blue px-3 text-xs font-bold text-white disabled:opacity-60">{busy ? "Submitting…" : "Send request"}</button>
        </form>
      )}
    </div>
  );
}
