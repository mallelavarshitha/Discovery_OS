import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        // Primary brand & Mitchell Adam tokens
        accent: {
          DEFAULT: "#4C1D95",
          yellow: "#4C1D95",
          light: "#581C87",
          gold: "#3B0764", // WCAG AA text-accessible amber
          subtle: "#F5F3FF",
        },
        surface: {
          DEFAULT: "#FFFFFF",
          page: "#F8FAFC",
          card: "#FFFFFF",
          hover: "#F1F5F9",
          border: "#EDE9FE",
        },
        navy: {
          950: "#F8FAFC", // Primary page background (Cool Frost Slate)
          900: "#FFFFFF", // Secondary surface (Cards, panels, sidebar)
          850: "#FFFFFF", // Secondary surface elevated
          800: "#F1F5F9", // Subtle hover / pill surface
          750: "#EDE9FE", // Card hover
          700: "#EDE9FE", // Light gray border
          600: "#DDD6FE", // Hover border
          500: "#6B7280", // Dark gray secondary text
          400: "#6B7280", // Dark gray secondary text
          300: "#1E1B4B", // Primary text (Black/midnight violet)
          200: "#1E1B4B", // Primary text
          100: "#1E1B4B", // Primary text
          50: "#1E1B4B",
        },
        latte: {
          50: "#FFFFFF",
          100: "#F5F3FF",
          200: "#EDE9FE",
          300: "#EDE9FE",
          400: "#6B7280",
          500: "#1E1B4B",
          600: "#1E1B4B",
          700: "#1E1B4B",
          800: "#1E1B4B",
          900: "#1E1B4B",
        },
        chocolate: {
          50: "#FFFFFF",
          100: "#F5F3FF",
          200: "#EDE9FE",
          300: "#EDE9FE",
          400: "#6B7280",
          500: "#1E1B4B",
          600: "#1E1B4B",
          700: "#1E1B4B",
          800: "#1E1B4B",
          900: "#1E1B4B",
        },
        electric: {
          50: "#F5F3FF",
          100: "#F5F3FF",
          200: "#DDD6FE",
          300: "#C4B5FD",
          400: "#581C87", // Bright yellow accent
          500: "#4C1D95", // Core Mitchell Adam yellow
          600: "#1E1B4B", // Primary button black fill
          700: "#1E1B4B",
          800: "#000000",
          900: "#000000",
          950: "#1E1B4B",
        },
        walnut: {
          50: "#FFFFFF",
          100: "#F5F3FF",
          200: "#EDE9FE",
          300: "#EDE9FE",
          400: "#6B7280",
          500: "#1E1B4B",
          600: "#1E1B4B",
          700: "#1E1B4B",
          800: "#1E1B4B",
          900: "#1E1B4B",
        },
        amber: {
          50: "#F5F3FF",
          100: "#F5F3FF",
          200: "#DDD6FE",
          300: "#C4B5FD",
          400: "#581C87",
          500: "#4C1D95", // Yellow accent
          600: "#3B0764", // Accessible gold text
          700: "#6B4900",
          800: "#1E1B4B",
          900: "#1E1B4B",
        },
        slate: {
          50: "#1E1B4B",
          100: "#1E1B4B", // Primary text (Black #1E1B4B)
          200: "#1A1A1A",
          300: "#2E2E2E",
          400: "#6B7280", // Secondary/muted text (Dark gray #6B7280)
          500: "#6B7280",
          600: "#5A5A5A",
          700: "#EDE9FE", // Light gray border (#EDE9FE)
          800: "#EDE9FE", // Card border
          850: "#EDE9FE",
          900: "#FFFFFF", // Secondary surface (#FFFFFF)
          950: "#F8FAFC", // Primary page background (Frost Slate #F8FAFC)
        },
      },
      boxShadow: {
        glow: "0 4px 20px -2px rgba(76, 29, 149, 0.25)",
        "glow-lg": "0 8px 30px -4px rgba(76, 29, 149, 0.35)",
        "glow-sm": "0 2px 10px -1px rgba(76, 29, 149, 0.20)",
        card: "0 1px 3px 0 rgba(0, 0, 0, 0.05), 0 1px 2px -1px rgba(0, 0, 0, 0.05)",
      },
      backgroundImage: {
        "radial-navy": "radial-gradient(ellipse 80% 60% at 50% -20%, rgba(76,29,149,0.06), rgba(255,255,255,0))",
        "grid-pattern": "linear-gradient(to right, rgba(237, 233, 254, 0.6) 1px, transparent 1px), linear-gradient(to bottom, rgba(237, 233, 254, 0.6) 1px, transparent 1px)",
      },
    },
  },
  plugins: [],
};
export default config;
