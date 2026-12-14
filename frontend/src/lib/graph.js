export const NODE_W = 204;
export const NODE_H = 90;
const COL_GAP = 56;
const ROW_GAP = 18;
const PAD = 24;

/** Column-per-wave layout with a barycenter pass to reduce edge crossings. */
export function layoutGraph(units) {
  const byWave = new Map();
  units.forEach((u) => {
    const w = u.wave || 1;
    if (!byWave.has(w)) byWave.set(w, []);
    byWave.get(w).push(u);
  });
  const waves = [...byWave.keys()].sort((a, b) => a - b);
  const row = {};
  const pos = {};
  waves.forEach((w, ci) => {
    const col = byWave.get(w);
    col.sort((a, b) => {
      const bary = (u) => {
        const rows = (u.depends_on || []).map((d) => row[d]).filter((r) => r !== undefined);
        return rows.length ? rows.reduce((s, r) => s + r, 0) / rows.length : Number.MAX_SAFE_INTEGER;
      };
      return bary(a) - bary(b) || String(a.key).localeCompare(String(b.key), undefined, { numeric: true });
    });
    col.forEach((u, ri) => {
      row[u.key] = ri;
      pos[u.key] = { x: PAD + ci * (NODE_W + COL_GAP), y: PAD + 28 + ri * (NODE_H + ROW_GAP) };
    });
  });
  const maxRows = Math.max(1, ...[...byWave.values()].map((c) => c.length));
  const edges = [];
  units.forEach((u) =>
    (u.depends_on || []).forEach((d) => {
      if (pos[d] && pos[u.key]) edges.push({ from: d, to: u.key });
    }),
  );
  return {
    pos,
    edges,
    waves: waves.map((w, ci) => ({ wave: w, x: PAD + ci * (NODE_W + COL_GAP) })),
    width: PAD * 2 + waves.length * NODE_W + Math.max(0, waves.length - 1) * COL_GAP,
    height: PAD * 2 + 28 + maxRows * NODE_H + (maxRows - 1) * ROW_GAP,
  };
}

export function unitPrompt(unit, mission) {
  const lines = [
    `You are an AI coding agent working on the mission "${mission.title}".`,
    `Your task is unit ${unit.key} (wave ${unit.wave}): ${unit.title}.`,
    "",
    unit.brief || "",
    "",
  ];
  if (unit.files?.length) lines.push("Files you may change:", ...unit.files.map((f) => `- ${f}`), "");
  if (unit.acceptance?.length) lines.push("Acceptance criteria:", ...unit.acceptance.map((a) => `- [ ] ${a}`), "");
  if (unit.verify?.length) lines.push("Before you finish, run and report the output of:", "```bash", ...unit.verify, "```", "");
  lines.push("Do not change files outside this scope. If a criterion cannot be met, stop and explain why instead of guessing.");
  return lines.join("\n");
}
