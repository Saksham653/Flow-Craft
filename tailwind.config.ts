// tailwind.config.ts
import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ["Playfair Display", "serif"],
        mono: ["IBM Plex Mono", "monospace"],
        sans: ["Outfit", "sans-serif"],
      },
      colors: {
        bg: { DEFAULT: "rgb(var(--color-bg) / <alpha-value>)" },
        bg2: { DEFAULT: "rgb(var(--color-bg2) / <alpha-value>)" },
        bg3: { DEFAULT: "rgb(var(--color-bg3) / <alpha-value>)" },
        border: { DEFAULT: "rgb(var(--color-border) / <alpha-value>)" },
        amber: { DEFAULT: "rgb(var(--color-amber) / <alpha-value>)" },
        indigo: { DEFAULT: "rgb(var(--color-indigo) / <alpha-value>)" },
        text: { DEFAULT: "rgb(var(--color-text) / <alpha-value>)" },
        text2: { DEFAULT: "rgb(var(--color-text2) / <alpha-value>)" },
        text3: { DEFAULT: "rgb(var(--color-text3) / <alpha-value>)" },
      },
      animation: {
        "spin-slow": "spin 1.5s linear infinite",
      },
    },
  },
  plugins: [
    require("tailwindcss-animate"),
    require("@tailwindcss/typography"),
  ],
};

export default config;

