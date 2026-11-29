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
        // Exact palette from GoldenHour patient app reference (goldenhour-patient.loca.lt):
        // Deep Dark Teal #004856 / #003846 / #002B36
        // Soft Ice Sky Blue #E5F5FA / #D8EEF8
        // Warm Golden Amber #F7A81B
        // Clean White Surface #FFFFFF
        brand: {
          teal: {
            DEFAULT: "#004856",
            dark: "#00323C",
            deep: "#002B36",
            surface: "#003846",
            card: "#004856",
            light: "#E5F5FA",
            subtle: "#F0F9FC",
            border: "#C2E5F0",
          },
          amber: {
            DEFAULT: "#F7A81B",
            hover: "#E59508",
            light: "#FFF6E5",
            border: "#FCD88A",
            text: "#002B36",
          },
          ice: {
            DEFAULT: "#D8EEF8",
            light: "#E5F5FA",
            soft: "#F4FAFD",
            border: "#C2E5F0",
          },
        },
        skyBlue: {
          DEFAULT: "#D8EEF8",
          hover: "#C2E5F0",
          light: "#E5F5FA",
          subtle: "#F4FAFD",
          border: "#C2E5F0",
          deep: "#004856",
        },
        navy: {
          50: "#F0F9FC",
          100: "#E5F5FA",
          200: "#C2E5F0",
          300: "#99D3E6",
          400: "#5DB3CF",
          500: "#2B8EA8",
          600: "#006B7F",
          700: "#004856",
          800: "#003846",
          900: "#002B36",
          950: "#001D24",
        },
        coral: {
          DEFAULT: "#F7A81B", // Mapped to the signature golden amber CTA in screenshots
          hover: "#E59508",
          light: "#FFF6E5",
          border: "#FCD88A",
        },
        dawnGreen: {
          DEFAULT: "#DAE9C6",
          dark: "#1B4320",
          light: "#F2F8ED",
          border: "#B8D49E",
        },
        softDawn: {
          DEFAULT: "#F4FAFD", // Soft Ice Light Background
          surface: "#FFFFFF",
          border: "#C2E5F0",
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
