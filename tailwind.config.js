/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        base: "#09090b",
        surface: {
          1: "#131316",
          2: "#1c1c20",
          3: "#232327",
        },
        line: "#2a2a2f",
        safety: {
          DEFAULT: "#fbbf24",
          dim: "#92700a",
        },
        hazard: "#d97706",
        compliance: "#10b981",
        critical: "#f43f5e",
        ink: {
          1: "#f4f4f5",
          2: "#a1a1aa",
          3: "#6b6b72",
        },
      },
      fontFamily: {
        display: ["Rajdhani", "sans-serif"],
        body: ["Inter", "sans-serif"],
        mono: ["'JetBrains Mono'", "monospace"],
      },
      boxShadow: {
        elevate: "0 1px 0 0 rgba(255,255,255,0.04) inset, 0 8px 24px -12px rgba(0,0,0,0.6)",
      },
      keyframes: {
        sweep: {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
        pulseRing: {
          "0%": { transform: "scale(0.6)", opacity: "0.8" },
          "100%": { transform: "scale(2.2)", opacity: "0" },
        },
      },
      animation: {
        sweep: "sweep 4s linear infinite",
        pulseRing: "pulseRing 2.2s ease-out infinite",
      },
    },
  },
  plugins: [],
};
