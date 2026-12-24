/** @type {import('tailwindcss').Config} */
// Meridian Engineering Control Plane design tokens:
// Warm alabaster porcelain, botanical forest obsidian, brushed champagne bronze, and forest emerald.
module.exports = {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Newsreader"', "Georgia", "Cambria", "serif"],
        sans: ['"Plus Jakarta Sans"', "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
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
        "card-hover": "0 4px 12px rgba(13, 25, 21, 0.06), 0 22px 48px -16px rgba(13, 25, 21, 0.15)",
        panel: "0 24px 64px -20px rgba(8, 17, 14, 0.28)",
        glow: "0 0 0 1px rgba(168, 131, 70, 0.28), 0 12px 36px -12px rgba(168, 131, 70, 0.22)",
      },
      fontSize: {
        "2xs": ["10px", "14px"],
      },
      keyframes: {
        "strip-in": { from: { opacity: 0, transform: "translateY(8px)" }, to: { opacity: 1, transform: "none" } },
        ticker: { from: { transform: "translateX(0)" }, to: { transform: "translateX(-50%)" } },
        blink: { "50%": { opacity: 0 } },
        scan: {
          "0%": { transform: "translateX(-110%)" },
          "100%": { transform: "translateX(210%)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        orbit: {
          from: { transform: "rotate(0deg)" },
          to: { transform: "rotate(360deg)" },
        },
        "orbit-reverse": {
          from: { transform: "rotate(360deg)" },
          to: { transform: "rotate(0deg)" },
        },
        march: { to: { strokeDashoffset: "-20" } },
        "slow-pan": {
          "0%": { transform: "scale(1.02)" },
          "50%": { transform: "scale(1.07)" },
          "100%": { transform: "scale(1.02)" },
        },
      },
      animation: {
        "strip-in": "strip-in .45s cubic-bezier(.22,1,.36,1) both",
        ticker: "ticker 48s linear infinite",
        blink: "blink 1s step-end infinite",
        scan: "scan 1.75s cubic-bezier(.4,0,.2,1) infinite",
        shimmer: "shimmer 2.1s cubic-bezier(.4,0,.2,1) infinite",
        orbit: "orbit 6s linear infinite",
        "orbit-reverse": "orbit-reverse 9s linear infinite",
        march: "march 1.2s linear infinite",
        "slow-pan": "slow-pan 18s ease-in-out infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
