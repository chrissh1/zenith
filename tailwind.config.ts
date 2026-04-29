import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
    "./store/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        background: "#F8FAF9",
        foreground: "#2C3333",
        sage: {
          50: "#F0F6F3",
          100: "#DDEAE5",
          200: "#BED6CD",
          300: "#99BCAE",
          400: "#739E90",
          500: "#557C73",
          600: "#43665E",
          700: "#36524D",
          800: "#2D433F",
          900: "#243633"
        },
        linen: "#FFFDF8",
        mist: "#EDF3F0"
      },
      boxShadow: {
        soft: "0 18px 45px rgba(44, 51, 51, 0.08)"
      },
      borderRadius: {
        xl: "0.5rem",
        "2xl": "0.75rem"
      }
    }
  },
  plugins: []
};

export default config;
