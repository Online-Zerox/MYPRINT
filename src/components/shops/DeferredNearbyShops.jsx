"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

function LoadingShops() {
  return (
    <div aria-busy="true" className="grid min-h-[500px] place-items-center bg-[#f7f8fc] py-10 sm:min-h-[460px]">
      <span className="sr-only">Loading nearby print shops</span>
    </div>
  );
}

const NearbyShops = dynamic(() => import("@/components/shops/NearbyShops"), {
  ssr: false,
  loading: LoadingShops
});

export default function DeferredNearbyShops(props) {
  const sectionRef = useRef(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    if (!("IntersectionObserver" in window)) {
      setShouldLoad(true);
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setShouldLoad(true);
      observer.disconnect();
    }, { rootMargin: "700px 0px" });

    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <div id="shops" ref={sectionRef}>
      {shouldLoad ? <NearbyShops {...props} sectionId={null} /> : <LoadingShops />}
    </div>
  );
}
