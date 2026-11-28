import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // High-contrast Palette from User Reference (Hospital Beds Color Codes)
        // Stripe 1: Dark Navy #01224F
        // Stripe 2: Sky Blue #99DAF8
        // Stripe 3: Soft White / Mist #F0F5F8
        skyBlue: {
          DEFAULT: "#99DAF8",
          hover: "#84CEF5",
          light: "#EAF6FD",
          subtle: "#F2F9FD",
          border: "#78C8F0",
          deep: "#01224F",
        },
        navy: {
          50: "#F0F5FA",
          100: "#E2EBF5",
          200: "#C5D8EB",
          300: "#9DBEDD",
          400: "#6B9CCB",
          500: "#3B62AB",
          600: "#1A4F8B",
          700: "#0B2545",
          800: "#01224F", // Stripe 1 Dark Navy
          900: "#011838",
          950: "#000E24",
        },
        coral: {
          DEFAULT: "#FF6B4A", // Vibrant Action Orange
          hover: "#FA5530",
          light: "#FFF0EC",
          border: "#FFBDB0",
        },
        dawnGreen: {
          DEFAULT: "#DAE9C6",
          dark: "#1B4320",
          light: "#F2F8ED",
          border: "#B8D49E",
        },
        softDawn: {
          DEFAULT: "#F0F5F8", // Stripe 3 Soft Light Mist
          surface: "#FFFFFF",
          border: "#CBD5E1",
        },
      },
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};
export default config;
