/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["'Space Grotesk'", "Inter", "system-ui", "sans-serif"],
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["'JetBrains Mono'", "ui-monospace", "monospace"],
      },
      colors: {
        ink: {
          950: "#070810",
          900: "#0b0d12",
          800: "#101218",
          700: "#1a1d29",
          600: "#252938",
          500: "#3a3f55",
        },
        accent: {
          violet: "#7c5cff",
          cyan: "#22d3ee",
          pink: "#f472b6",
          mint: "#34d399",
          amber: "#fbbf24",
        },
      },
      boxShadow: {
        glow: "0 0 60px -15px rgba(124, 92, 255, 0.6)",
        soft: "0 20px 60px -25px rgba(0,0,0,0.6)",
      },
      backgroundImage: {
        "grid-faint":
          "linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)",
        "aurora":
          "radial-gradient(800px circle at 10% 0%, rgba(124,92,255,0.25), transparent 60%), radial-gradient(600px circle at 90% 20%, rgba(34,211,238,0.18), transparent 60%), radial-gradient(700px circle at 50% 110%, rgba(244,114,182,0.18), transparent 60%)",
      },
      keyframes: {
        float: {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        pulseRing: {
          "0%": { boxShadow: "0 0 0 0 rgba(124,92,255,0.4)" },
          "70%": { boxShadow: "0 0 0 16px rgba(124,92,255,0)" },
          "100%": { boxShadow: "0 0 0 0 rgba(124,92,255,0)" },
        },
      },
      animation: {
        float: "float 6s ease-in-out infinite",
        shimmer: "shimmer 2.6s linear infinite",
        pulseRing: "pulseRing 2.4s infinite",
      },
    },
  },
  plugins: [],
};
