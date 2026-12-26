"use client";

import { useState } from "react";

export default function LocationDebugPanel({
  secureContext,
  permissionState,
  source,
  lat,
  lng,
  lastApiUrl,
  shopCount,
  error
}) {
  const [open, setOpen] = useState(false);
  if (process.env.NODE_ENV === "production") return null;

  return (
    <details className="mt-5 rounded-xl border border-dashed border-[#b8b8c5] bg-white/80 p-3 text-xs text-[#555b6d]" open={open}>
      <summary onClick={(event) => {
        event.preventDefault();
        setOpen((current) => !current);
      }} className="cursor-pointer font-bold">Location debug</summary>
      <dl className="mt-3 grid gap-2 sm:grid-cols-2">
        <div><dt className="font-semibold">Secure context</dt><dd className="m-0">{String(secureContext)}</dd></div>
        <div><dt className="font-semibold">Permission</dt><dd className="m-0">{permissionState}</dd></div>
        <div><dt className="font-semibold">Source</dt><dd className="m-0">{source ?? "none"}</dd></div>
        <div><dt className="font-semibold">Coordinates</dt><dd className="m-0">{lat ?? "—"}, {lng ?? "—"}</dd></div>
        <div className="sm:col-span-2"><dt className="font-semibold">Last API URL</dt><dd className="m-0 break-all">{lastApiUrl || "not requested"}</dd></div>
        <div><dt className="font-semibold">Shops returned</dt><dd className="m-0">{shopCount}</dd></div>
        <div className="sm:col-span-2"><dt className="font-semibold">Last error</dt><dd className="m-0 break-words">{error || "none"}</dd></div>
      </dl>
    </details>
  );
}
