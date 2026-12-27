import type { Config } from "tailwindcss";
import { THEME_COLORS, THEME_FONTS } from "./src/config/theme.config";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: THEME_COLORS.navy,
          blue: THEME_COLORS.blue,
          violet: THEME_COLORS.violet,
          ice: THEME_COLORS.ice,
          coral: THEME_COLORS.coral,
          success: THEME_COLORS.success
        }
      },
      fontFamily: {
        sans: [...THEME_FONTS.body],
        display: [...THEME_FONTS.display],
        tamil: [...THEME_FONTS.tamil]
      },
      boxShadow: {
        soft: "0 24px 70px rgba(15, 21, 53, .12)",
        card: "0 10px 32px rgba(15, 21, 53, .08)"
      }
    }
  },
  plugins: []
};

export default config;
