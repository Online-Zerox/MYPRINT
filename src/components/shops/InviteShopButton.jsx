"use client";

import { useState } from "react";

export default function InviteShopButton({ shop }) {
  const [error, setError] = useState("");

  async function invite() {
    setError("");
    try {
      const response = await fetch("/api/shops/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source: shop.source, externalId: shop.externalId })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not record this invitation.");

      const registrationUrl = new URL("/shop-owner/register", window.location.origin).toString();
      const message = `Hi! Zerox helps local customers find print shops. You can list your shop for free here: ${registrationUrl}`;
      const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
      if (navigator.share) {
        try {
          await navigator.share({ title: "List your print shop on Zerox", text: message, url: registrationUrl });
          return;
        } catch (shareError) {
          if (shareError?.name === "AbortError") return;
        }
      }
      window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    } catch (inviteError) {
      setError(inviteError instanceof Error ? inviteError.message : "Could not invite this shop.");
    }
  }

  return (
    <div>
      <button type="button" onClick={() => void invite()} className="inline-flex min-h-10 items-center justify-center rounded-xl border border-brand-blue px-3 py-2 text-xs font-bold text-brand-blue hover:bg-brand-ice">
        Invite this shop
      </button>
      {error && <p role="alert" className="mb-0 mt-1 text-xs text-red-700">{error}</p>}
    </div>
  );
}
