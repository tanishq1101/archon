/** Static stand-in for the 3D dispatch table when WebGL is unavailable. */
export function CoreFallback() {
  const cols = [
    ["U1", "U2", "U8"],
    ["U9", "U4", "U3", "U5"],
    ["U6", "U7"],
  ];
  const tone = { U1: "#1E7A4C", U2: "#1E7A4C", U8: "#1E7A4C", U4: "#E5A900", U3: "#FF4F00", U5: "#FF4F00" };
  return (
    <div className="pointer-events-none absolute inset-0 flex items-end justify-center pb-16 md:items-center md:justify-end md:pb-0 md:pr-[6%]" aria-hidden>
      <svg viewBox="0 0 520 300" className="w-[92%] max-w-[620px]">
        {cols.map((col, ci) =>
          col.map((k, ri) => {
            const x = 20 + ci * 170;
            const y = 40 + ri * 56 + (4 - col.length) * 28;
            return (
              <g key={k}>
                <rect x={x} y={y} width="140" height="40" fill="#F7F5F0" stroke="#151513" />
                <rect x={x} y={y} width="12" height="40" fill={tone[k] || "#B9B5AA"} />
                <text x={x + 22} y={y + 25} fontFamily="IBM Plex Mono, monospace" fontSize="13" fontWeight="600" fill="#151513">
                  {k}
                </text>
              </g>
            );
          }),
        )}
      </svg>
    </div>
  );
}
