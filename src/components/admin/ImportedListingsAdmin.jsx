"use client";

import { useCallback, useEffect, useState } from "react";
import ShopPinEditor from "@/components/admin/ShopPinEditor";

async function readJson(response) {
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || `Request failed (${response.status}).`);
  return payload;
}

export default function ImportedListingsAdmin() {
  const [shops, setShops] = useState([]);
  const [claims, setClaims] = useState([]);
  const [requests, setRequests] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [pinShopId, setPinShopId] = useState(null);
  const [adminNote, setAdminNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const payload = await readJson(await fetch("/api/admin/listings", { cache: "no-store" }));
      setShops(payload.shops ?? []);
      setClaims(payload.claims ?? []);
      setRequests(payload.requests ?? []);
      setDrafts(Object.fromEntries((payload.shops ?? []).map((shop) => [shop.id, {
        name: shop.name,
        address: shop.address,
        city: shop.city,
        pincode: shop.pincode,
        phone: shop.phone ?? "",
        latitude: shop.latitude,
        longitude: shop.longitude
      }])));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load imported listings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  async function performAction(key, body, successMessage) {
    setBusy(key);
    setError("");
    setNotice("");
    try {
      await readJson(await fetch("/api/admin/listings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      }));
      setNotice(successMessage);
      await refresh();
      return true;
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "The action could not be completed.");
      return false;
    } finally {
      setBusy("");
    }
  }

  async function saveListing(shopId) {
    const draft = drafts[shopId];
    await performAction(`save-${shopId}`, { action: "update", listingId: shopId, ...draft }, "Listing saved.");
  }

  async function savePin(shop, pin) {
    const draft = drafts[shop.id];
    const saved = await performAction(`pin-${shop.id}`, {
      action: "update",
      listingId: shop.id,
      ...draft,
      latitude: pin.lat,
      longitude: pin.lng
    }, "Map pin saved.");
    if (!saved) throw new Error("Could not save this map pin.");
  }

  async function toggleHidden(shop) {
    await performAction(`hide-${shop.id}`, {
      action: "hide",
      listingId: shop.id,
      isHidden: !shop.is_hidden
    }, shop.is_hidden ? "Listing is visible again." : "Listing hidden from public search.");
  }

  async function deleteListing(shop) {
    if (!window.confirm(`Permanently delete ${shop.name} and its listing requests?`)) return;
    await performAction(`delete-${shop.id}`, { action: "delete", listingId: shop.id }, "Listing deleted.");
  }

  async function reviewClaim(claim, decision) {
    await performAction(`claim-${claim.id}`, {
      action: "review-claim",
      claimRequestId: claim.id,
      decision,
      adminNote
    }, decision === "approve" ? "Claim approved; the listing is now verified." : "Claim rejected; listing returned to unclaimed.");
    setAdminNote("");
  }

  async function reviewRequest(request, decision) {
    await performAction(`request-${request.id}`, {
      action: "review-request",
      listingRequestId: request.id,
      decision,
      adminNote
    }, "Listing request updated.");
    setAdminNote("");
  }

  function updateDraft(shopId, field, value) {
    setDrafts((current) => ({ ...current, [shopId]: { ...current[shopId], [field]: value } }));
  }

  if (loading && !shops.length && !error) {
    return <p role="status" className="text-sm text-slate-500">Loading imported listings…</p>;
  }

  return (
    <div className="space-y-8">
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}

      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="m-0 text-xl font-bold text-brand-navy">Imported shops</h2>
            <p className="mb-0 mt-1 text-sm text-slate-500">{shops.filter((shop) => shop.needs_manual_pin || shop.latitude === null || shop.longitude === null).length} need a manual map pin.</p>
          </div>
          <button type="button" onClick={() => void refresh()} className="min-h-9 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-600">Refresh</button>
        </div>
        <div className="space-y-4">
          {shops.map((shop) => {
            const draft = drafts[shop.id] ?? {};
            const needsPin = shop.needs_manual_pin || shop.latitude === null || shop.longitude === null;
            return (
              <article key={shop.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="m-0 text-base font-bold text-brand-navy">{shop.name}</h3>
                    <p className="mb-0 mt-1 text-xs text-slate-500">
                      {shop.listing_status} · {shop.pincode} · {shop.is_hidden ? "Hidden" : "Public"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {needsPin && <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">Needs manual pin</span>}
                    <button type="button" onClick={() => setPinShopId(pinShopId === shop.id ? null : shop.id)} className="min-h-9 rounded-lg border border-brand-blue px-3 text-xs font-bold text-brand-blue">
                      {pinShopId === shop.id ? "Close map" : needsPin ? "Drop map pin" : "Adjust map pin"}
                    </button>
                  </div>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {[
                    ["name", "Business name"],
                    ["address", "Address"],
                    ["city", "City / area"],
                    ["pincode", "Pincode"],
                    ["phone", "Business phone (blank if unlisted)"]
                  ].map(([field, label]) => (
                    <label key={field} className="text-xs font-medium text-slate-600">
                      {label}
                      <input value={draft[field] ?? ""} onChange={(event) => updateDraft(shop.id, field, event.target.value)} className="mt-1 min-h-9 w-full rounded-lg border border-slate-300 px-2 text-sm" />
                    </label>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button disabled={busy === `save-${shop.id}`} type="button" onClick={() => void saveListing(shop.id)} className="min-h-9 rounded-lg bg-brand-blue px-3 text-xs font-bold text-white disabled:opacity-60">
                    {busy === `save-${shop.id}` ? "Saving…" : "Save changes"}
                  </button>
                  <button disabled={busy === `hide-${shop.id}`} type="button" onClick={() => void toggleHidden(shop)} className="min-h-9 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-600">
                    {shop.is_hidden ? "Unhide" : "Hide"}
                  </button>
                  <button disabled={busy === `delete-${shop.id}`} type="button" onClick={() => void deleteListing(shop)} className="min-h-9 rounded-lg border border-red-200 px-3 text-xs font-semibold text-red-700">
                    Delete
                  </button>
                </div>
                {pinShopId === shop.id && (
                  <ShopPinEditor shop={{ ...shop, ...draft }} onSavePin={(pin) => savePin(shop, pin)} onClose={() => setPinShopId(null)} />
                )}
              </article>
            );
          })}
          {!shops.length && <p className="rounded-xl bg-white p-5 text-sm text-slate-500">No imported listings found.</p>}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold text-brand-navy">Shop claims awaiting verification ({claims.length})</h2>
        <label className="mb-3 block max-w-xl text-xs font-medium text-slate-600">
          Admin note (optional)
          <input value={adminNote} onChange={(event) => setAdminNote(event.target.value)} className="mt-1 min-h-9 w-full rounded-lg border border-slate-300 px-2 text-sm" />
        </label>
        <div className="space-y-3">
          {claims.map((claim) => (
            <article key={claim.id} className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="m-0 font-bold text-brand-navy">{claim.shops?.name ?? "Shop"} · {claim.shops?.city}</h3>
              <p className="mb-2 mt-1 text-sm text-slate-600">{claim.shops?.address}</p>
              <p className="mb-2 text-xs text-slate-500">OTP-verified claimant phone: {claim.verified_phone}</p>
              <p className="mb-3 text-xs text-slate-600">
                B&amp;W ₹{claim.profile?.bw}/page · Colour ₹{claim.profile?.color}/page · Hours {claim.profile?.openingHours?.open}–{claim.profile?.openingHours?.close} · Services: {(claim.profile?.services ?? []).join(", ")}
              </p>
              <div className="flex gap-2">
                <button disabled={busy === `claim-${claim.id}`} type="button" onClick={() => void reviewClaim(claim, "approve")} className="min-h-9 rounded-lg bg-emerald-700 px-3 text-xs font-bold text-white">Verify and approve</button>
                <button disabled={busy === `claim-${claim.id}`} type="button" onClick={() => void reviewClaim(claim, "reject")} className="min-h-9 rounded-lg border border-red-200 px-3 text-xs font-semibold text-red-700">Reject claim</button>
              </div>
            </article>
          ))}
          {!claims.length && <p className="rounded-xl bg-white p-5 text-sm text-slate-500">No claims are awaiting review.</p>}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold text-brand-navy">Correction and removal requests ({requests.length})</h2>
        <label className="mb-3 block max-w-xl text-xs font-medium text-slate-600">
          Admin note (optional)
          <input value={adminNote} onChange={(event) => setAdminNote(event.target.value)} className="mt-1 min-h-9 w-full rounded-lg border border-slate-300 px-2 text-sm" />
        </label>
        <div className="space-y-3">
          {requests.map((item) => (
            <article key={item.id} className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="m-0 font-bold text-brand-navy">{item.request_type === "removal" ? "Removal" : "Correction"} · {item.shops?.name ?? "Shop"}</h3>
              <p className="mb-1 mt-1 text-xs text-slate-500">{item.contact_name}{item.contact_email ? ` · ${item.contact_email}` : ""}{item.contact_phone ? ` · ${item.contact_phone}` : ""}</p>
              <p className="mb-3 text-sm text-slate-600">{item.details}</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => void reviewRequest(item, "in_review")} className="min-h-9 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-600">Mark in review</button>
                <button type="button" onClick={() => void reviewRequest(item, "resolved")} className="min-h-9 rounded-lg bg-emerald-700 px-3 text-xs font-bold text-white">Mark resolved</button>
                <button type="button" onClick={() => void reviewRequest(item, "rejected")} className="min-h-9 rounded-lg border border-red-200 px-3 text-xs font-semibold text-red-700">Reject request</button>
              </div>
            </article>
          ))}
          {!requests.length && <p className="rounded-xl bg-white p-5 text-sm text-slate-500">No correction or removal requests are awaiting review.</p>}
        </div>
      </section>
    </div>
  );
}
