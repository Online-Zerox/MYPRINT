"use client";

import { ArrowRight, Clock3, Globe2, MapPin, Navigation, Phone, Printer, Star } from "lucide-react";
import Image from "next/image";
import InviteShopButton from "@/components/shops/InviteShopButton";
import ImportedShopActions from "@/components/shops/ImportedShopActions";

function isOptimizableShopPhoto(photoUrl) {
  try {
    const url = new URL(photoUrl);
    if (url.protocol !== "https:") return false;
    if (url.hostname === "images.unsplash.com") return true;

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    return Boolean(
      supabaseUrl &&
      url.hostname === new URL(supabaseUrl).hostname &&
      url.pathname.startsWith("/storage/v1/object/public/")
    );
  } catch {
    return false;
  }
}

export default function ShopCard({ shop, onSelect, localResult = false }) {
  const optimizedPhoto = shop.photoUrl && isOptimizableShopPhoto(shop.photoUrl);

  if (localResult) {
    const registered = shop.source === "zerox";
    const imported = shop.listingStatus === "unclaimed" || shop.source === "imported";
    return (
      <article className="overflow-hidden rounded-2xl border border-[#e5e8f0] bg-white shadow-sm transition hover:border-[#d2ccff] hover:shadow-md">
        <div className="flex gap-3 p-3 sm:gap-4 sm:p-4">
          {shop.photoUrl ? (
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-28 sm:w-32">
              <img src={shop.photoUrl} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
            </div>
          ) : (
            <div className="grid h-24 w-24 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#e7eaff] to-[#fff0e9] text-brand-blue sm:h-28 sm:w-32">
              <Printer size={28} strokeWidth={1.5} aria-hidden="true" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="m-0 truncate text-base font-bold text-brand-navy">{shop.name}</h2>
                <p className="mb-0 mt-1 flex items-start gap-1 text-xs leading-5 text-slate-500">
                  <MapPin size={13} className="mt-0.5 shrink-0" aria-hidden="true" />{shop.address}
                </p>
              </div>
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${registered ? "bg-[#e9f8ef] text-[#167345]" : "bg-slate-100 text-slate-600"}`}>
                {registered ? "Order on Xeroz" : "Not on Xeroz yet"}
              </span>
            </div>

            <div className="my-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1"><MapPin size={12} aria-hidden="true" />{shop.distance}</span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#8e5d00]">
                {shop.rating > 0
                  ? <><Star size={13} fill="currentColor" aria-hidden="true" />{shop.rating.toFixed(1)} <span className="font-normal text-slate-500">({shop.reviewCount ?? shop.reviews ?? 0})</span></>
                  : shop.source === "google" || registered ? "No reviews yet" : "Rating not provided"}
              </span>
              <span className="text-slate-500">{shop.shopType || (registered ? "Print shop" : "Shop type not provided")}</span>
              {!imported && <span className={`inline-flex items-center gap-1 ${shop.isOpen === true ? "text-[#138957]" : shop.isOpen === false ? "text-[#a74848]" : "text-slate-500"}`}>
                <Clock3 size={12} aria-hidden="true" />{shop.openingText ?? shop.hours ?? "Hours not provided"}
              </span>}
            </div>

            {registered && (
              <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                <span className={shop.acceptingOrders ? "font-semibold text-[#138957]" : "font-semibold text-slate-500"}>
                  {shop.acceptingOrders ? "Accepting orders" : "Not accepting orders"}
                </span>
                <span className="text-slate-600">{shop.bw > 0 ? <>B&amp;W from <strong className="text-brand-navy">₹{shop.bw}</strong>/page</> : "Price not listed"}</span>
                <span className="text-slate-600">Ready in about {shop.readyIn ?? `${shop.readyInMinutes ?? 30} min`}</span>
              </div>
            )}

            <p className="mb-2 mt-1 text-xs text-slate-600">
              Services: {(shop.services ?? []).length ? shop.services.slice(0, 5).join(", ") : "not listed"}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(shop.services ?? []).slice(0, 5).map((service) => (
                <span key={service} className="rounded-full bg-brand-ice px-2 py-1 text-[10px] font-medium capitalize text-slate-600">{service}</span>
              ))}
            </div>

            {shop.photoAttributions?.length > 0 && (
              <p className="mb-0 mt-1 text-[9px] text-slate-400">
                Photo: {shop.photoAttributions.map((credit, index) => (
                  <span key={`${credit.name}-${index}`}>
                    {index > 0 ? ", " : ""}
                    {credit.uri ? <a href={credit.uri} target="_blank" rel="noreferrer" className="underline">{credit.name || "Contributor"}</a> : credit.name || "Google"}
                  </span>
                ))}
              </p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-[#eef0f8] px-3 py-3 sm:px-4">
          {!imported && shop.phone && (
            <a href={`tel:${shop.phone}`} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#e2e5ed] px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              <Phone size={13} aria-hidden="true" />Call
            </a>
          )}
          {!imported && <a href={shop.mapUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#e2e5ed] px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
            <Navigation size={13} aria-hidden="true" />Directions
          </a>}
          {!imported && shop.website && (
            <a href={shop.website} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#e2e5ed] px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              <Globe2 size={13} aria-hidden="true" />Website
            </a>
          )}
          <div className="ml-auto">
            {registered ? (
              <button
                type="button"
                disabled={!shop.acceptingOrders}
                onClick={() => onSelect?.(shop)}
                className="inline-flex min-h-9 items-center gap-1 rounded-xl bg-brand-coral px-3 py-2 text-xs font-bold text-brand-navy transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Print here <ArrowRight size={14} aria-hidden="true" />
              </button>
            ) : imported ? (
              <ImportedShopActions shop={shop} />
            ) : <InviteShopButton shop={shop} />}
          </div>
        </div>
        {imported && <p className="mb-0 border-t border-[#eef0f8] px-3 py-2 text-[10px] text-slate-500 sm:px-4">Business details are listed from public sources.</p>}
      </article>
    );
  }

  return (
    <article className="group relative overflow-hidden rounded-[24px] border border-[#e5e8f0] bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:border-[#d2ccff] hover:shadow-soft">
      {shop.photoUrl ? (
        <div className="relative h-36 w-full">
          {optimizedPhoto ? (
            <Image
              src={shop.photoUrl}
              alt=""
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
              quality={70}
              className="object-cover"
            />
          ) : (
            <img src={shop.photoUrl} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
          )}
        </div>
      ) : (
        <div className="relative grid h-36 place-items-center overflow-hidden bg-gradient-to-br from-[#e7eaff] via-[#f2efff] to-[#fff0e9] text-brand-blue">
          <span aria-hidden="true" className="absolute -left-5 -top-8 h-28 w-28 rounded-full bg-white/70 blur-xl" />
          <span aria-hidden="true" className="absolute -bottom-12 right-4 h-32 w-32 rounded-full bg-brand-violet/15 blur-xl" />
          <Printer size={34} strokeWidth={1.5} aria-hidden="true" className="relative drop-shadow-sm" />
        </div>
      )}
      <div className="relative z-[1] p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="m-0 truncate font-display text-base font-semibold text-brand-navy">{shop.name}</h3>
            <p className="mb-0 mt-1 flex items-start gap-1 text-xs leading-5 text-slate-500">
              <MapPin size={13} className="mt-0.5 shrink-0" aria-hidden="true" />{shop.area}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1 rounded-lg bg-[#fff7e8] px-2 py-1 text-xs font-bold text-[#8e5d00]">
            <Star size={13} fill="currentColor" aria-hidden="true" /> {shop.rating ? shop.rating.toFixed(1) : "New"}
            <span className="font-normal text-[#9b721d]">({shop.reviews})</span>
          </div>
        </div>

        <div className="my-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1"><MapPin size={12} aria-hidden="true" />{shop.distance}</span>
          <span className={`inline-flex items-center gap-1 font-semibold ${shop.isOpen === false ? "text-[#a74848]" : "text-[#138957]"}`}>
            <Clock3 size={12} aria-hidden="true" />{shop.isOpen === false ? "Closed" : shop.hours}
          </span>
          <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${shop.acceptingOrders === false ? "bg-slate-100 text-slate-500" : "bg-[#e8fbf2] text-[#138957]"}`}>
            {shop.acceptingOrders === false ? "Not accepting" : "Accepting orders"}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(shop.services ?? []).slice(0, 4).map((service) => (
            <span key={service} className="rounded-full bg-brand-ice px-2.5 py-1 text-[10px] font-medium text-slate-600">{service}</span>
          ))}
          {(shop.services?.length ?? 0) > 4 && <span className="rounded-full bg-brand-ice px-2.5 py-1 text-[10px] text-slate-600">+{shop.services.length - 4}</span>}
        </div>

        <div className="mt-5 flex items-end justify-between border-t border-[#eef0f8] pt-4">
          <div>
            <p className="m-0 text-[11px] text-slate-500">B&amp;W from <strong className="text-sm text-brand-navy">₹{shop.bw}</strong>/page</p>
            <p className="mb-0 mt-1 text-[11px] text-slate-500">Ready in about {shop.readyIn}</p>
          </div>
          {onSelect ? (
            <button type="button" onClick={() => onSelect(shop)} className="inline-flex min-h-10 items-center gap-1 rounded-xl bg-brand-coral px-3 py-2 text-xs font-bold text-brand-navy transition hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue">
              Print here <ArrowRight size={14} aria-hidden="true" />
            </button>
          ) : (
            <a href="#shops" className="inline-flex min-h-10 items-center gap-1 rounded-xl bg-brand-coral px-3 py-2 text-xs font-bold text-brand-navy transition hover:brightness-95">
              Find shops <ArrowRight size={14} aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
