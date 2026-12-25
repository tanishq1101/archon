/*
 * The hero animation as pure functions of time, so any moment can be drawn
 * directly: jumping to a stage, a paused frame and reduced motion all work.
 *
 * A spec (one slab) is cut into nine tiles in three waves. Three workers take a
 * wave at a time, a gate passes over each finished wave, one tile fails and is
 * redone, then the tiles close up into one finished slab.
 */
export const TILE = { w: 1.5, h: 0.34, d: 1 };
const PACKED = { x: TILE.w + 0.02, z: TILE.d + 0.02 };
const SPREAD = { x: 2.6, z: 1.55 };

export const TILES = [
  ["Schema", "API spec", "Roles"],
  ["Export", "Access", "Screens"],
  ["Wire up", "Logging", "Tests"],
].flatMap((column, wave) => column.map((label, row) => ({ label, wave, row, id: wave * 3 + row })));

// [from, to] tile ids: what each tile waits for.
export const LINKS = [[0, 3], [1, 3], [1, 4], [2, 4], [1, 5], [3, 6], [5, 6], [4, 7], [4, 8]];

const FAILS = 4;
const PLAN = 3;
const WAVE_START = [5.2, 8.6, 14];
const RUN = 1.9;
const SWEEP = 1.3;
const REDO = { start: WAVE_START[1] + RUN + SWEEP + 0.4, rework: 1, sweep: 0.9 };
const CLOSE = WAVE_START[2] + RUN + SWEEP + 0.4;
export const LENGTH = CLOSE + 4.2;

const GATE_STOPS = [-4, -1.3, 1.3, 4];

/** Where each stage begins, for jumping to it. */
export const STAGE_START = { spec: 1.4, plan: PLAN, run: WAVE_START[0] - 0.2, review: WAVE_START[1] + RUN - 0.1 };
/** A still that shows each stage well, for reduced motion. */
export const STAGE_STILL = { spec: 2.4, plan: 5, run: WAVE_START[1] + 1.1, review: WAVE_START[1] + RUN + SWEEP + 0.2 };

const clamp = (v) => Math.min(1, Math.max(0, v));
const ease = (v) => {
  const x = clamp(v);
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
};
const mix = (a, b, k) => a + (b - a) * k;

export function stageAt(t) {
  if (t < PLAN) return "spec";
  if (t < WAVE_START[0] - 0.2) return "plan";
  const running = WAVE_START.some((start, wave) => {
    const from = wave === 0 ? start - 0.2 : start - 0.6;
    return t >= from && t < start + RUN - 0.1;
  });
  return running ? "run" : "review";
}

export function gateX(t) {
  // Wipes the board clean for the next spec.
  if (t < 1.6) return mix(GATE_STOPS[3], GATE_STOPS[0], ease(t / 1.6));
  let x = GATE_STOPS[0];
  WAVE_START.forEach((start, k) => {
    const begin = start + RUN;
    if (t >= begin) x = mix(GATE_STOPS[k], GATE_STOPS[k + 1], ease((t - begin) / SWEEP));
  });
  if (t >= REDO.start && t < WAVE_START[2] + RUN) {
    const back = ease((t - REDO.start) / 0.7);
    const forth = ease((t - REDO.start - REDO.rework) / REDO.sweep);
    x = mix(mix(GATE_STOPS[2], GATE_STOPS[1], back), GATE_STOPS[2], forth);
  }
  return x;
}

/** Position, status (blank, queued, run, failed, done) and how full the tile is. */
export function tileAt({ wave, row, id }, t) {
  const lift = clamp((t - PLAN - id * 0.07) / 1.2);
  const close = ease((t - CLOSE - (2 - wave) * 0.08) / 1.1);
  const spread = ease(lift) * (1 - close);
  const x = (wave - 1) * mix(PACKED.x, SPREAD.x, spread);
  const z = (row - 1) * mix(PACKED.z, SPREAD.z, spread);
  const start = WAVE_START[wave];

  let status = "queued";
  let fill = 0;
  if (t < 1.6) status = gateX(t) < x ? "blank" : "done";
  else if (t < PLAN) status = "blank";
  else if (t >= start) {
    status = "run";
    fill = ease((t - start - row * 0.12) / (RUN - 0.4));
    const swept = start + RUN;
    if (t >= swept + SWEEP || (t >= swept && gateX(t) > x)) status = id === FAILS ? "failed" : "done";
    if (id === FAILS && t >= REDO.start + 0.5) {
      status = "run";
      fill = ease((t - REDO.start - 0.5) / (REDO.rework - 0.3));
      const again = REDO.start + REDO.rework;
      if (t >= again + REDO.sweep || (t >= again && gateX(t) > x)) status = "done";
    }
  }
  return { x, y: TILE.h / 2 + Math.sin(Math.PI * lift) * 0.55, z, status, fill, spread };
}

/** Workers wait in front of the board and hop from wave to wave. */
export function workerAt(row, t) {
  const home = { x: (row - 1) * 0.85, y: 0, z: 3.35 };
  const on = (wave) => ({ x: (wave - 1) * SPREAD.x + 0.42, y: TILE.h, z: (row - 1) * SPREAD.z - 0.18 });
  const hops = [
    [WAVE_START[0] - 0.55, home, on(0)],
    [WAVE_START[1] - 0.55, on(0), on(1)],
    [WAVE_START[2] - 0.55, on(1), on(2)],
    [CLOSE - 0.65, on(2), home],
  ];
  let at = home;
  let arc = 0;
  hops.forEach(([start, from, to]) => {
    const p = (t - start - row * 0.06) / 0.5;
    if (p < 0) return;
    const k = ease(p);
    at = { x: mix(from.x, to.x, k), y: mix(from.y, to.y, k), z: mix(from.z, to.z, k) };
    arc = Math.sin(Math.PI * clamp(p)) * 0.9;
  });
  return { x: at.x, y: at.y + arc, z: at.z, working: at.y === TILE.h && arc < 0.01, scale: ease((t - PLAN) / 0.6) * (1 - ease((t - CLOSE - 0.3) / 0.5)) };
}

/** 0 to 1: how much of the dependency lines is drawn. */
export const linksAt = (t) => ease((t - PLAN - 1.2) / 0.8) * (1 - ease((t - CLOSE + 0.4) / 0.4));
export const sheetAt = (t) => ease((t - 1.4) / 0.4) * (1 - ease((t - PLAN + 0.25) / 0.3));
/** The sun climbs from low morning light as the work gets done. */
export const sunAt = (t) => ease(t / CLOSE) * (1 - ease((t - LENGTH + 1.2) / 1.2));
