import type { Config } from "tailwindcss"

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        core: {
          black: "#08090b",
          panel: "#101113",
          line: "rgba(255,255,255,0.10)",
          blue: "#c7cbd2",
          cyan: "#d8d4cb",
          green: "#75d39b",
          orange: "#d8b66a",
          gold: "#c9c3b8",
          pink: "#c7cbd2"
        }
      },
      boxShadow: {
        glow: "none",
        gold: "none",
        card: "0 18px 60px rgba(0,0,0,0.28)"
      },
      borderRadius: {
        app: "2rem"
      },
      animation: {
        scan: "scan 2.6s ease-in-out infinite",
        float: "float 6s ease-in-out infinite",
        pulseGlow: "pulseGlow 2.6s ease-in-out infinite"
      },
      keyframes: {
        scan: {
          "0%, 100%": { transform: "translateY(0)", opacity: "0.35" },
          "50%": { transform: "translateY(270px)", opacity: "1" }
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" }
        },
        pulseGlow: { "0%, 100%": { opacity: "0.6" }, "50%": { opacity: "1" } }
      }
    }
  },
  plugins: []
}
export default config
