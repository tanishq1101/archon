/** @type {import('tailwindcss').Config} */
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
        sage: {
          DEFAULT: "#DCE5DE",
          soft: "#EDF2EE",
          deep: "#C6D3C9",
        },
      },
      boxShadow: {
        card: "0 1px 2px rgba(13, 25, 21, 0.04), 0 8px 28px -12px rgba(13, 25, 21, 0.09)",
        lift: "0 2px 6px rgba(13, 25, 21, 0.06), 0 18px 40px -16px rgba(13, 25, 21, 0.14)",
        panel: "0 24px 64px -20px rgba(8, 17, 14, 0.28)",
      },
      keyframes: {
        "strip-in": { from: { opacity: 0, transform: "translateY(8px)" }, to: { opacity: 1, transform: "none" } },
        "fade-up": { from: { opacity: 0, transform: "translateY(14px)" }, to: { opacity: 1, transform: "none" } },
        blink: { "50%": { opacity: 0 } },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "meridian-scan": {
          "0%": { transform: "translateX(-110%)" },
          "100%": { transform: "translateX(260%)" },
        },
        "meridian-orbit": {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
        "tile-pulse": {
          "0%, 100%": { opacity: 0.45, transform: "translateY(0px)" },
          "50%": { opacity: 0.95, transform: "translateY(-3px)" },
        },
      },
      animation: {
        "strip-in": "strip-in .45s cubic-bezier(.22,1,.36,1) both",
        "fade-up": "fade-up .55s cubic-bezier(.22,1,.36,1) both",
        blink: "blink 1s step-end infinite",
        shimmer: "shimmer 2.1s cubic-bezier(.4,0,.2,1) infinite",
        "meridian-scan": "meridian-scan 1.75s cubic-bezier(.4,0,.2,1) infinite",
        "meridian-orbit": "meridian-orbit 2.8s linear infinite",
        "tile-pulse": "tile-pulse 1.9s ease-in-out infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
