import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#f5f8ff",
          100: "#e0e8ff",
          200: "#bcccff",
          300: "#94a9ff",
          400: "#6c80ff",
          500: "#4458f7",
          600: "#2c3fd4",
          700: "#1f32aa",
          800: "#17257f",
          900: "#111d5e"
        }
      }
    }
  },
  plugins: [],
};

export default config;
