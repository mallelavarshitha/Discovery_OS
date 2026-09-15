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
        navy: {
          950: "#060913",
          900: "#0a0e1a",
          850: "#0e1424",
          800: "#131b2e",
          750: "#18223a",
          700: "#1e293b",
          600: "#334155",
        },
        electric: {
          50: "#eff6ff",
          100: "#dbeafe",
          200: "#bfdbfe",
          300: "#93c5fd",
          400: "#60a5fa",
          500: "#3b82f6",
          600: "#2563eb",
          700: "#1d4ed8",
          800: "#1e40af",
          900: "#1e3a8a",
          950: "#172554",
        },
      },
      boxShadow: {
        glow: "0 0 20px -5px rgba(37, 99, 235, 0.3)",
        "glow-lg": "0 0 35px -5px rgba(37, 99, 235, 0.45)",
        "glow-sm": "0 0 12px -2px rgba(59, 130, 246, 0.25)",
      },
      backgroundImage: {
        "radial-navy": "radial-gradient(ellipse 80% 60% at 50% -20%, rgba(37,99,235,0.18), rgba(10,14,26,0))",
        "grid-pattern": "linear-gradient(to right, rgba(59, 130, 246, 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(59, 130, 246, 0.05) 1px, transparent 1px)",
      },
    },
  },
  plugins: [],
};
export default config;
