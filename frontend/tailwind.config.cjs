/** @type {import('tailwindcss').Config} */
// Archon Institutional Collective design tokens:
// Warm alabaster porcelain, botanical forest obsidian, brushed champagne bronze, and forest emerald.
module.exports = {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Newsreader"', "Georgia", "Cambria", "serif"],
        sans: ['"Plus Jakarta Sans"', "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', '"IBM Plex Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        paper: {
          DEFAULT: "#F8F7F3",
          50: "#FFFFFF",
          100: "#F2EFE8",
          200: "#E7E2D7",
          300: "#D5CEC0",
        },
        ink: {
          DEFAULT: "#0D1915",
          2: "#2B3A34",
          3: "#5C6B64",
          4: "#8A9791",
        },
        forest: {
          DEFAULT: "#0D1915",
          deep: "#08110E",
          mid: "#132620",
          soft: "#1B352C",
        },
        line: {
          DEFAULT: "rgba(13, 25, 21, 0.09)",
          strong: "rgba(13, 25, 21, 0.18)",
        },
        sig: {
          DEFAULT: "#A88346",
          light: "#CCA96A",
          deep: "#83622B",
          tint: "#F6EFE1",
        },
        caution: {
          DEFAULT: "#B9801F",
          deep: "#8A5C0F",
          tint: "#FAF0DC",
        },
        go: {
          DEFAULT: "#165B42",
          light: "#1F7A59",
          tint: "#E3F1EB",
        },
        stop: {
          DEFAULT: "#9E2A2B",
          tint: "#F9E6E6",
        },
      },
      boxShadow: {
        card: "0 1px 2px rgba(13, 25, 21, 0.04), 0 8px 28px -12px rgba(13, 25, 21, 0.09)",
        "card-hover": "0 4px 12px rgba(13, 25, 21, 0.06), 0 20px 44px -16px rgba(13, 25, 21, 0.14)",
        panel: "0 20px 60px -20px rgba(8, 17, 14, 0.25)",
      },
      fontSize: {
        "2xs": ["10px", "14px"],
      },
      keyframes: {
        "strip-in": { from: { opacity: 0, transform: "translateY(8px)" }, to: { opacity: 1, transform: "none" } },
        ticker: { from: { transform: "translateX(0)" }, to: { transform: "translateX(-50%)" } },
        blink: { "50%": { opacity: 0 } },
        scan: { from: { transform: "translateX(-100%)" }, to: { transform: "translateX(100%)" } },
        march: { to: { strokeDashoffset: "-20" } },
        "slow-pan": { "0%": { transform: "scale(1.02)" }, "50%": { transform: "scale(1.07)" }, "100%": { transform: "scale(1.02)" } },
      },
      animation: {
        "strip-in": "strip-in .45s cubic-bezier(.22,1,.36,1) both",
        ticker: "ticker 48s linear infinite",
        blink: "blink 1s step-end infinite",
        scan: "scan 1.8s cubic-bezier(.4,0,.2,1) infinite",
        march: "march 1.2s linear infinite",
        "slow-pan": "slow-pan 18s ease-in-out infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
