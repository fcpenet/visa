import type { Config } from "tailwindcss";

// visa terminal theme — see DESIGN SYSTEM in visa.md
const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: "#0a0a0a",
          secondary: "#1a1a1a",
          tertiary: "#1e1e1e",
        },
        line: "#2a2a2a",
        accent: {
          DEFAULT: "#00d4aa",
          dim: "rgba(0, 212, 170, 0.2)",
        },
        fg: {
          primary: "#ffffff",
          secondary: "#888888",
          tertiary: "#555555",
        },
        state: {
          success: "#22c55e",
          warning: "#f59e0b",
          danger: "#ef4444",
        },
      },
      fontFamily: {
        mono: ["JetBrains Mono", "Fira Code", "ui-monospace", "monospace"],
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      keyframes: {
        blink: {
          "0%, 49%": { opacity: "1" },
          "50%, 100%": { opacity: "0" },
        },
      },
      animation: {
        blink: "blink 1.1s step-end infinite",
      },
    },
  },
  plugins: [require("@tailwindcss/forms")],
};

export default config;
