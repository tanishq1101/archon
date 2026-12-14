/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Geist"', "ui-sans-serif", "system-ui", "sans-serif"],
        display: ['"Instrument Serif"', "ui-serif", "Georgia", "serif"],
        mono: ['"Geist Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        ink: {
          950: "#05060A",
          900: "#090B11",
          850: "#0D1017",
          800: "#12161F",
          700: "#1A1F2B",
          600: "#252B3A",
        },
        ember: { DEFAULT: "#FF6A3D", soft: "#FF8F66", deep: "#E2481C" },
        amber: { DEFAULT: "#FFB547" },
        ion: { DEFAULT: "#5EE6D0", deep: "#2BB9A3" },
        signal: { DEFAULT: "#7AA2FF" },
        fog: { DEFAULT: "#ECEDEF", 2: "#B4B8C2", 3: "#7E8494", 4: "#565C6B" },
      },
      borderRadius: { xl2: "1.25rem" },
      boxShadow: {
        glow: "0 0 0 1px rgba(255,106,61,.35), 0 10px 40px -10px rgba(255,106,61,.45)",
        panel: "0 1px 0 0 rgba(255,255,255,.04) inset, 0 20px 60px -30px rgba(0,0,0,.8)",
      },
      keyframes: {
        "fade-up": { from: { opacity: 0, transform: "translateY(12px)" }, to: { opacity: 1, transform: "none" } },
        marquee: { from: { transform: "translateX(0)" }, to: { transform: "translateX(-50%)" } },
        "dash-flow": { to: { strokeDashoffset: "-24" } },
        "pulse-ring": { "0%": { transform: "scale(.8)", opacity: ".7" }, "100%": { transform: "scale(2.2)", opacity: "0" } },
        shimmer: { "0%": { backgroundPosition: "-200% 0" }, "100%": { backgroundPosition: "200% 0" } },
        blink: { "50%": { opacity: 0 } },
      },
      animation: {
        "fade-up": "fade-up .6s cubic-bezier(.2,.7,.2,1) both",
        marquee: "marquee 40s linear infinite",
        "dash-flow": "dash-flow 1.2s linear infinite",
        "pulse-ring": "pulse-ring 2s cubic-bezier(.2,.7,.2,1) infinite",
        shimmer: "shimmer 2.2s linear infinite",
        blink: "blink 1s step-end infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
