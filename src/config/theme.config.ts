import { BRAND_COLORS } from "./brand.config";

export const THEME_COLORS = BRAND_COLORS;

export const THEME_FONTS = {
  display: ["var(--font-outfit)", "Outfit", "var(--font-inter)", "sans-serif"],
  body: ["var(--font-inter)", "Inter", "var(--font-tamil)", "system-ui", "sans-serif"],
  tamil: ["var(--font-tamil)", "Noto Sans Tamil", "Latha", "sans-serif"]
} as const;
