import { BRAND_NAME } from "@/config/brand.config";

export default function BrandLockup({ dark = false }) {
  return (
    <span className="inline-flex items-baseline">
      <span
        className="font-display text-[1.6rem] font-extrabold leading-none text-brand-coral"
      >
        {BRAND_NAME.slice(0, 1)}
      </span>
      <span className={`font-display text-xl font-extrabold tracking-[-.04em] sm:text-2xl ${dark ? "text-white" : "text-[#111111]"}`}>
        {BRAND_NAME.slice(1)}
      </span>
    </span>
  );
}
