/** @type {import('tailwindcss').Config} */
// Archon "dispatch board" system: warm paper, ink hairlines, one signal orange.
// Status colours are functional only: queued (graphite), running (signal),
// in review (caution), merged (go). Nothing glows.
module.exports = {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Archivo Variable"', "Archivo", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      colors: {
        paper: {
          DEFAULT: "#ECE9E1",
          50: "#F7F5F0",
          100: "#F1EEE7",
          200: "#E3DFD5",
          300: "#D4CFC3",
        },
        ink: {
          DEFAULT: "#151513",
          2: "#3B3A35",
          3: "#6A685F",
          4: "#9B988D",
        },
        line: {
          DEFAULT: "rgba(21,21,19,0.13)",
          strong: "rgba(21,21,19,0.32)",
        },
        sig: { DEFAULT: "#FF4F00", deep: "#D64200", tint: "#FFE4D6" },
        caution: { DEFAULT: "#E5A900", deep: "#8A6500", tint: "#F8EDC4" },
        go: { DEFAULT: "#1E7A4C", tint: "#D9ECDF" },
        stop: { DEFAULT: "#B3261E", tint: "#F4D9D5" },
      },
      fontSize: {
        "2xs": ["10px", "14px"],
      },
      keyframes: {
        "strip-in": { from: { opacity: 0, transform: "translateY(6px)" }, to: { opacity: 1, transform: "none" } },
        ticker: { from: { transform: "translateX(0)" }, to: { transform: "translateX(-50%)" } },
        blink: { "50%": { opacity: 0 } },
        scan: { from: { transform: "translateX(-100%)" }, to: { transform: "translateX(100%)" } },
        march: { to: { strokeDashoffset: "-20" } },
      },
      animation: {
        "strip-in": "strip-in .35s cubic-bezier(.2,.7,.2,1) both",
        ticker: "ticker 60s linear infinite",
        blink: "blink 1s step-end infinite",
        scan: "scan 1.6s cubic-bezier(.4,0,.2,1) infinite",
        march: "march 1s linear infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
