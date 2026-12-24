import { motion } from "framer-motion";

const CHAPTER_HIGHLIGHT = {
  0: "all",
  1: "vault",
  2: "waves",
  3: "gate",
};

/** Animated architectural fallback for the 3D dispatch scene when WebGL is unavailable. */
export function CoreFallback({ chapter = 0 }) {
  const focus = CHAPTER_HIGHLIGHT[chapter] || "all";
  const cols = [
    {
      label: "WAVE 1",
      units: [
        { k: "U1", title: "DATA MODEL", status: "done" },
        { k: "U2", title: "API CONTRACT", status: "done" },
        { k: "U8", title: "AUTH ADR", status: "done" },
      ],
    },
    {
      label: "WAVE 2",
      units: [
        { k: "U9", title: "CI PIPELINE", status: "done" },
        { k: "U4", title: "CRUD ROUTES", status: "review" },
        { k: "U3", title: "AUTH GUARD", status: "run" },
        { k: "U5", title: "UI SCREENS", status: "run" },
      ],
    },
    {
      label: "WAVE 3",
      units: [
        { k: "U6", title: "WIRE UI + API", status: "queued" },
        { k: "U7", title: "TELEMETRY", status: "queued" },
      ],
    },
  ];
  const tone = { done: "#1F7A59", review: "#CCA96A", run: "#A88346", queued: "#5C6B64" };

  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6 lg:justify-end lg:pr-[6%]" aria-hidden>
      <motion.svg
        viewBox="0 0 760 360"
        className="w-full max-w-[720px] drop-shadow-2xl"
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6 }}
      >
        <defs>
          <linearGradient id="meridianBronze" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#CCA96A" />
            <stop offset="100%" stopColor="#83622B" />
          </linearGradient>
        </defs>

        {/* Vault monolith */}
        <g opacity={focus === "all" || focus === "vault" ? 1 : 0.35}>
          <rect x="18" y="64" width="94" height="232" rx="14" fill="#132620" stroke="#A88346" strokeOpacity="0.65" strokeWidth="1.5" />
          <text x="65" y="96" textAnchor="middle" fill="#CCA96A" fontFamily="JetBrains Mono, monospace" fontSize="9.5" letterSpacing="1.5">
            VAULT
          </text>
          {[120, 166, 212, 252].map((y, idx) => (
            <rect key={y} x="30" y={y} width="70" height="28" rx="6" fill="#0D1915" stroke="#CCA96A" strokeOpacity={idx === 0 ? 0.85 : 0.3} />
          ))}
        </g>

        {/* Wave columns */}
        <g opacity={focus === "all" || focus === "waves" ? 1 : 0.45}>
          {cols.map((col, ci) => {
            const x = 148 + ci * 164;
            return (
              <g key={col.label}>
                <text x={x} y="44" fill="#CCA96A" fontFamily="JetBrains Mono, monospace" fontSize="9.5" letterSpacing="1.5">
                  {col.label}
                </text>
                {col.units.map((u, ri) => {
                  const y = 62 + ri * 64 + (4 - col.units.length) * 26;
                  return (
                    <g key={u.k}>
                      <rect x={x} y={y} width="142" height="48" rx="10" fill="#132620" stroke="rgba(255,255,255,0.16)" />
                      <rect x={x} y={y} width="8" height="48" rx="4" fill={tone[u.status]} />
                      <text x={x + 18} y={y + 21} fill="#F8F7F3" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="600">
                        {u.k}
                      </text>
                      <text x={x + 18} y={y + 37} fill="#D5CEC0" fontFamily="JetBrains Mono, monospace" fontSize="8.5">
                        {u.title}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })}
        </g>

        {/* Review Gate */}
        <g opacity={focus === "all" || focus === "gate" ? 1 : 0.35}>
          <rect x="646" y="76" width="94" height="208" rx="16" fill="#132620" stroke="#1F7A59" strokeWidth="2" />
          <circle cx="693" cy="148" r="24" fill="#165B42" stroke="#CCA96A" strokeWidth="1.5" />
          <path d="M683 148 L690 155 L704 140" fill="none" stroke="#F8F7F3" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <text x="693" y="204" textAnchor="middle" fill="#F8F7F3" fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="600">
            GATE PASS
          </text>
          <text x="693" y="222" textAnchor="middle" fill="#CCA96A" fontFamily="JetBrains Mono, monospace" fontSize="8.5">
            VERIFIED
          </text>
        </g>
      </motion.svg>
    </div>
  );
}
