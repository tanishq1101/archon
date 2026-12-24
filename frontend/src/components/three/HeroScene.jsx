import { Component, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Billboard, Edges, Float, Line } from "@react-three/drei";
import * as THREE from "three";
import { CoreFallback } from "@/components/three/CoreFallback";

/*
 * Meridian 3D Architectural Dispatch Engine
 *
 * A scroll-choreographed isometric diorama illustrating what Meridian is and how it works:
 *   Chapter 0 (Overview):  Full architecture — Context Vault -> Parallel Work Graph -> Review Gate
 *   Chapter 1 (Charter):   Zoom on the Context Vault monolith & compiled Charter feeding Wave 1
 *   Chapter 2 (Dispatch):  Sweep across the 3 parallel execution waves, active agent strips & critical path
 *   Chapter 3 (Gate):      Focus on the mechanical Review Gate verifying diffs and lifting open on PASS
 */

const OBSIDIAN = "#0D1915";
const FOREST_MID = "#152B24";
const SLATE = "#1D382F";
const PAPER = "#F8F7F3";
const BRONZE = "#A88346";
const BRONZE_LIGHT = "#D4B377";
const EMERALD = "#1F7A59";
const AMBER = "#D99B2B";
const MUTED = "#6D7E77";

const C = {
  queued: new THREE.Color(MUTED),
  run: new THREE.Color(BRONZE_LIGHT),
  review: new THREE.Color(AMBER),
  done: new THREE.Color(EMERALD),
};

const VAULT_X = -8.4;
const WAVE_X = [-4.1, 0.2, 4.5];
const GATE_X = 8.4;
const STRIP = { len: 2.75, w: 0.88, h: 0.34 };

export const HERO_UNITS = [
  { key: "U1", title: "DATA MODEL", agent: "Claude Code", code: "CC", wave: 0, z: -1.3, deps: [], run: 2.0, files: "db/migrations/**" },
  { key: "U2", title: "API CONTRACT", agent: "Codex CLI", code: "CX", wave: 0, z: 0, deps: [], run: 1.5, files: "api/openapi.yaml" },
  { key: "U8", title: "AUTH ADR", agent: "Principal", code: "PR", wave: 0, z: 1.3, deps: [], run: 1.2, files: "docs/adr/001.md" },
  { key: "U9", title: "CI PIPELINE", agent: "Codex CLI", code: "CX", wave: 1, z: -1.95, deps: ["U1"], run: 1.4, files: ".github/workflows/**" },
  { key: "U4", title: "CRUD ROUTES", agent: "Claude Code", code: "CC", wave: 1, z: -0.65, deps: ["U1", "U2"], run: 2.2, files: "src/routes/**" },
  { key: "U3", title: "AUTH GUARD", agent: "Claude Code", code: "CC", wave: 1, z: 0.65, deps: ["U2", "U8"], run: 1.7, files: "src/middleware/**" },
  { key: "U5", title: "UI SCREENS", agent: "Cursor", code: "CU", wave: 1, z: 1.95, deps: ["U2"], run: 1.9, files: "web/src/pages/**" },
  { key: "U6", title: "WIRE UI+API", agent: "Cursor", code: "CU", wave: 2, z: -0.65, deps: ["U4", "U5"], run: 2.0, files: "web/src/lib/api.ts" },
  { key: "U7", title: "TELEMETRY", agent: "Codex CLI", code: "CX", wave: 2, z: 0.65, deps: ["U3"], run: 1.3, files: "src/logging.ts" },
];

const CRITICAL = new Set(["vault>U1", "U1>U4", "U4>U6", "U6>gate"]);
const REVIEW = 0.7;

const byKey = Object.fromEntries(HERO_UNITS.map((u) => [u.key, u]));
HERO_UNITS.forEach((u, i) => {
  u.x = WAVE_X[u.wave];
  u.start = u.deps.length ? Math.max(...u.deps.map((d) => byKey[d].end)) + 0.35 : 0.45 + i * 0.22;
  u.end = u.start + u.run + REVIEW;
});
const ALL_DONE = Math.max(...HERO_UNITS.map((u) => u.end)) + 0.3;
const PERIOD = ALL_DONE + 3.4;

function phaseAt(u, t) {
  if (t < u.start) return { s: "queued", p: 0 };
  if (t < u.start + u.run) return { s: "run", p: (t - u.start) / u.run };
  if (t < u.end) return { s: "review", p: (t - u.start - u.run) / REVIEW };
  return { s: "done", p: 1 };
}

const mouse = { x: 0, y: 0 };

class WebGLErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}

function stripTexture(key, title, code) {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 144;
  const g = c.getContext("2d");
  g.textBaseline = "middle";
  g.fillStyle = PAPER;
  g.font = '700 48px "JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace';
  g.fillText(key, 66, 62);

  g.font = '500 32px "JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace';
  g.fillStyle = "#D5CEC0";
  g.fillText(title.slice(0, 14), 178, 64);

  // Agent pill on right edge
  g.fillStyle = "rgba(168, 131, 70, 0.28)";
  g.fillRect(528, 30, 82, 54);
  g.strokeStyle = BRONZE_LIGHT;
  g.lineWidth = 3;
  g.strokeRect(528, 30, 82, 54);
  g.fillStyle = BRONZE_LIGHT;
  g.font = '700 30px "JetBrains Mono", ui-monospace, monospace';
  g.textAlign = "center";
  g.fillText(code, 569, 58);

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function plateLabelTexture(text) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 128;
  const g = c.getContext("2d");
  g.textBaseline = "middle";
  g.fillStyle = BRONZE_LIGHT;
  g.font = '600 62px "JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace';
  if ("letterSpacing" in g) g.letterSpacing = "5px";
  g.fillText(text.toUpperCase(), 12, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function badgeTexture(title, sub, accent = BRONZE_LIGHT) {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 148;
  const g = c.getContext("2d");
  g.fillStyle = "rgba(8, 17, 14, 0.92)";
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = accent;
  g.lineWidth = 5;
  g.strokeRect(4, 4, c.width - 8, c.height - 8);
  g.fillStyle = accent;
  g.textBaseline = "middle";
  g.textAlign = "center";
  g.font = '700 34px "JetBrains Mono", ui-monospace, monospace';
  if ("letterSpacing" in g) g.letterSpacing = "5px";
  g.fillText(title.toUpperCase(), c.width / 2, 52);
  g.fillStyle = "#E7E2D7";
  g.font = '500 28px "JetBrains Mono", ui-monospace, monospace';
  g.fillText(sub, c.width / 2, 102);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function FloatingTag({ title, sub, position, width = 2.9, accent = BRONZE_LIGHT }) {
  const tex = useMemo(() => badgeTexture(title, sub, accent), [title, sub, accent]);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <Billboard position={position}>
      <mesh>
        <planeGeometry args={[width, width * (148 / 640)]} />
        <meshBasicMaterial map={tex} transparent toneMapped={false} />
      </mesh>
    </Billboard>
  );
}

function PlateLabel({ text, z }) {
  const tex = useMemo(() => plateLabelTexture(text), [text]);
  useEffect(() => () => tex.dispose(), [tex]);
  const w = STRIP.len + 0.45;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.085, z]}>
      <planeGeometry args={[w, w * (128 / 1024)]} />
      <meshBasicMaterial map={tex} transparent toneMapped={false} />
    </mesh>
  );
}

function VaultMonolith({ scrollRef }) {
  const halo = useRef();
  const layers = useRef([]);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const progress = scrollRef.current;
    // Pulse strongest during Chapter 1 (Context Vault & Charter)
    const focusBoost = 1 - Math.min(1, Math.abs(progress - 0.33) * 3.5);
    if (halo.current) {
      halo.current.rotation.z += dt * (0.25 + focusBoost * 0.55);
      const s = 1 + Math.sin(t * 2.2) * 0.04 + focusBoost * 0.14;
      halo.current.scale.set(s, s, 1);
    }
    layers.current.forEach((mesh, i) => {
      if (!mesh) return;
      const base = 0.25 + i * 0.46;
      const lift = focusBoost * (i * 0.14) + Math.sin(t * 1.6 + i * 0.9) * 0.04;
      mesh.position.y = THREE.MathUtils.damp(mesh.position.y, base + lift, 6, dt);
    });
  });

  return (
    <group position={[VAULT_X, 0, 0]}>
      {/* Obsidian base plinth */}
      <mesh receiveShadow castShadow position={[0, 0.06, 0]}>
        <boxGeometry args={[2.5, 0.12, 4.2]} />
        <meshStandardMaterial color={FOREST_MID} roughness={0.6} metalness={0.25} />
        <Edges color={BRONZE} />
      </mesh>

      {/* Stacked ADR / Charter memory slabs */}
      {[0, 1, 2, 3].map((i) => (
        <mesh
          key={i}
          ref={(el) => (layers.current[i] = el)}
          castShadow
          receiveShadow
          position={[0, 0.25 + i * 0.46, 0]}
        >
          <boxGeometry args={[1.85 - i * 0.12, 0.24, 3.1 - i * 0.22]} />
          <meshStandardMaterial
            color={i === 3 ? "#1E4236" : SLATE}
            roughness={0.35}
            metalness={0.45}
            emissive={i === 3 ? BRONZE : OBSIDIAN}
            emissiveIntensity={i === 3 ? 0.22 : 0.04}
          />
          <Edges color={i === 3 ? BRONZE_LIGHT : "#4F6B60"} />
        </mesh>
      ))}

      {/* Illuminated bronze charter meridian ring */}
      <mesh ref={halo} rotation={[-Math.PI / 2, 0, 0]} position={[0, 2.25, 0]}>
        <ringGeometry args={[0.72, 0.84, 36]} />
        <meshBasicMaterial color={BRONZE_LIGHT} transparent opacity={0.85} side={THREE.DoubleSide} />
      </mesh>

      <PlateLabel text="Context Vault" z={2.48} />
      <FloatingTag title="Context Vault" sub="ADRs · AGENTS.md · Spec" position={[0, 3.1, 0]} width={3.1} />
    </group>
  );
}

function Strip({ u, clock, hoveredKey, onHover, onSelect }) {
  const lift = useRef();
  const stripe = useRef();
  const bar = useRef();
  const barMat = useRef();
  const bodyMat = useRef();
  const tex = useMemo(() => stripTexture(u.key, u.title, u.code), [u]);
  useEffect(() => () => tex.dispose(), [tex]);
  const col = useMemo(() => new THREE.Color(), []);
  const isHovered = hoveredKey === u.key;

  useFrame((_, dt) => {
    const { s, p } = phaseAt(u, clock.current);
    const hoverLift = isHovered ? 0.28 : 0;
    const targetY = (s === "run" ? 0.2 : s === "review" ? 0.11 : 0) + hoverLift;
    lift.current.position.y = THREE.MathUtils.damp(lift.current.position.y, targetY, 8, dt);

    col.copy(s === "queued" ? C.queued : s === "run" ? C.run : s === "review" ? C.review : C.done);
    const k = Math.min(1, dt * 10);
    stripe.current.color.lerp(col, k);
    barMat.current.color.lerp(col, k);
    if (bodyMat.current) {
      const targetEmissive = isHovered ? 0.32 : s === "run" ? 0.14 : 0.03;
      bodyMat.current.emissiveIntensity = THREE.MathUtils.damp(bodyMat.current.emissiveIntensity, targetEmissive, 8, dt);
    }

    const full = STRIP.len - 0.48;
    const w = s === "queued" ? 0.001 : s === "run" ? p * full : full;
    bar.current.scale.x = THREE.MathUtils.damp(bar.current.scale.x, Math.max(0.001, w), 10, dt);
    bar.current.position.x = -STRIP.len / 2 + 0.34 + bar.current.scale.x / 2;
  });

  return (
    <group
      position={[u.x, 0.08, u.z]}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
        onHover?.(u);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "auto";
        onHover?.(null);
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.(u);
      }}
    >
      <group ref={lift}>
        <mesh castShadow receiveShadow position={[0, STRIP.h / 2, 0]}>
          <boxGeometry args={[STRIP.len, STRIP.h, STRIP.w]} />
          <meshStandardMaterial
            ref={bodyMat}
            color={FOREST_MID}
            roughness={0.55}
            metalness={0.25}
            emissive={BRONZE}
            emissiveIntensity={0.04}
          />
          <Edges color={isHovered ? BRONZE_LIGHT : "#3D584E"} />
        </mesh>
        {/* Left status bar */}
        <mesh position={[-STRIP.len / 2 + 0.12, STRIP.h / 2 + 0.01, 0]}>
          <boxGeometry args={[0.2, STRIP.h + 0.025, STRIP.w + 0.01]} />
          <meshStandardMaterial ref={stripe} color={C.queued} roughness={0.4} metalness={0.2} />
        </mesh>
        {/* Crisp top text */}
        <mesh position={[0.08, STRIP.h + 0.004, -0.05]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[STRIP.len - 0.24, (STRIP.len - 0.24) * (144 / 640)]} />
          <meshBasicMaterial map={tex} transparent toneMapped={false} />
        </mesh>
        {/* Progress bar */}
        <mesh ref={bar} position={[0, STRIP.h + 0.006, 0.28]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1, 0.09]} />
          <meshBasicMaterial ref={barMat} color={C.queued} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

function wirePoints(a, b, lane) {
  const x1 = a.x + (a.halfLen ?? STRIP.len / 2);
  const x2 = b.x - (b.halfLen ?? STRIP.len / 2);
  const mid = (x1 + x2) / 2 + lane * 0.18;
  const y = 0.12;
  return [
    [x1, y, a.z],
    [mid, y, a.z],
    [mid, y, b.z],
    [x2, y, b.z],
  ].map((p) => new THREE.Vector3(...p));
}

function Wires({ clock }) {
  const wires = useMemo(() => {
    const out = [];
    // Vault feeds Wave 1 units
    const vaultNode = { x: VAULT_X, z: 0, halfLen: 1.25, end: 0.1 };
    HERO_UNITS.filter((u) => u.wave === 0).forEach((b, i) => {
      out.push({ id: `vault>${b.key}`, a: vaultNode, b, pts: wirePoints(vaultNode, b, i - 1), alwaysFlow: true });
    });

    // Inter-wave dependencies
    HERO_UNITS.forEach((b) =>
      b.deps.forEach((d, i) => {
        const a = byKey[d];
        out.push({ id: `${d}>${b.key}`, a, b, pts: wirePoints(a, b, i - (b.deps.length - 1) / 2) });
      }),
    );

    // Final wave feeds the review gate
    const gate = { x: GATE_X, z: 0, halfLen: 0.45, start: ALL_DONE };
    HERO_UNITS.filter((u) => u.wave === 2).forEach((a, i) => {
      out.push({ id: `${a.key}>gate`, a, b: gate, pts: wirePoints(a, gate, i ? 0.55 : -0.55) });
    });

    return out.map((w) => {
      const curve = new THREE.CurvePath();
      for (let i = 0; i < w.pts.length - 1; i++) curve.add(new THREE.LineCurve3(w.pts[i], w.pts[i + 1]));
      return { ...w, crit: CRITICAL.has(w.id), curve };
    });
  }, []);

  const packets = useRef([]);

  useFrame(() => {
    const t = clock.current;
    wires.forEach((w, i) => {
      const m = packets.current[i];
      if (!m) return;
      const flowing = w.alwaysFlow ? t < 3.6 || t > ALL_DONE : t >= w.a.end && t < w.b.start + 0.45;
      m.visible = flowing;
      if (flowing) {
        const speed = w.crit ? 1.25 : 0.95;
        m.position.copy(w.curve.getPointAt(((t * speed) + i * 0.19) % 1));
      }
    });
  });

  return (
    <group>
      {wires.map((w, i) => (
        <group key={w.id}>
          <Line
            points={w.pts}
            color={w.crit ? BRONZE_LIGHT : "#48695D"}
            lineWidth={w.crit ? 2.6 : 1.25}
            dashed={!w.crit}
            dashSize={0.14}
            gapSize={0.09}
          />
          <mesh ref={(m) => (packets.current[i] = m)} visible={false}>
            <octahedronGeometry args={[0.13, 0]} />
            <meshBasicMaterial color={w.crit ? BRONZE_LIGHT : EMERALD} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Plates() {
  const rows = [3, 4, 2];
  return WAVE_X.map((x, i) => {
    const depth = rows[i] * 1.3 + 0.65;
    return (
      <group key={x} position={[x, 0, 0]}>
        <mesh receiveShadow position={[0, 0.04, 0.16]}>
          <boxGeometry args={[STRIP.len + 0.58, 0.08, depth + 0.48]} />
          <meshStandardMaterial color="#10211B" roughness={0.78} metalness={0.18} />
          <Edges color="#2C4A3F" />
        </mesh>
        <PlateLabel text={`Wave ${i + 1} · ${rows[i]} parallel`} z={depth / 2 + 0.22} />
      </group>
    );
  });
}

function Gate({ clock, scrollRef }) {
  const arm = useRef();
  const lamp = useRef();
  const beacon = useRef();
  const off = useMemo(() => new THREE.Color("#6D7E77"), []);
  const on = useMemo(() => new THREE.Color(EMERALD), []);

  useFrame((state, dt) => {
    // Open either when the live simulation completes OR when the user scrolls into Chapter 4 (Gate)
    const open = clock.current >= ALL_DONE || scrollRef.current > 0.78;
    arm.current.rotation.x = THREE.MathUtils.damp(arm.current.rotation.x, open ? -1.32 : 0, 4.5, dt);
    lamp.current.color.lerp(open ? on : off, Math.min(1, dt * 8));
    if (beacon.current) {
      beacon.current.rotation.y += dt * (open ? 1.4 : 0.4);
      beacon.current.position.y = 2.05 + Math.sin(state.clock.elapsedTime * 2.4) * 0.08;
    }
  });

  return (
    <group position={[GATE_X, 0, 0]}>
      {/* Gate pad */}
      <mesh receiveShadow position={[0.2, 0.04, 0]}>
        <boxGeometry args={[2.1, 0.08, 4.6]} />
        <meshStandardMaterial color="#10211B" roughness={0.75} metalness={0.2} />
        <Edges color={EMERALD} />
      </mesh>
      {/* Tall gate pillar */}
      <mesh castShadow position={[0, 0.68, -1.95]}>
        <boxGeometry args={[0.42, 1.36, 0.42]} />
        <meshStandardMaterial color={SLATE} roughness={0.4} metalness={0.5} />
        <Edges color={BRONZE} />
      </mesh>
      {/* Receiver post */}
      <mesh castShadow position={[0, 0.36, 1.95]}>
        <boxGeometry args={[0.26, 0.72, 0.26]} />
        <meshStandardMaterial color={SLATE} roughness={0.4} metalness={0.5} />
        <Edges color={BRONZE} />
      </mesh>
      {/* Status lamp */}
      <mesh position={[0, 1.46, -1.95]}>
        <boxGeometry args={[0.36, 0.18, 0.36]} />
        <meshBasicMaterial ref={lamp} color={off} toneMapped={false} />
      </mesh>
      {/* Boom arm */}
      <group ref={arm} position={[0, 0.98, -1.95]}>
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i} castShadow position={[0, 0, 0.26 + i * 0.48]}>
            <boxGeometry args={[0.14, 0.14, 0.48]} />
            <meshStandardMaterial color={i % 2 ? PAPER : BRONZE} roughness={0.45} metalness={0.35} />
          </mesh>
        ))}
      </group>
      {/* Verified release crystal floating beyond the gate */}
      <Float speed={2} rotationIntensity={0.4} floatIntensity={0.35}>
        <mesh ref={beacon} position={[0.75, 2.05, 0]}>
          <octahedronGeometry args={[0.38, 0]} />
          <meshStandardMaterial color={EMERALD} emissive={EMERALD} emissiveIntensity={0.55} roughness={0.2} metalness={0.6} />
          <Edges color={BRONZE_LIGHT} />
        </mesh>
      </Float>
      <PlateLabel text="Review Gate" z={2.6} />
      <FloatingTag title="Review Gate" sub="Diff Audit · PASS" position={[0.2, 2.35, -1.95]} width={2.5} accent="#4AD69B" />
    </group>
  );
}

const UP = new THREE.Vector3(0, 1, 0);

// 4 scroll-choreographed camera keyframes (dir vector, target X/Z, zoom span, screen shift)
const CAMERA_STOPS = [
  // 0: Full architectural overview framed cleanly in the right half
  { dir: new THREE.Vector3(-0.72, 1.02, 1.28).normalize(), tx: -0.4, tz: 0.1, span: 15.8, shiftX: -0.24, shiftY: 0.08 },
  // 1: Context Vault & Charter close-up
  { dir: new THREE.Vector3(-0.42, 0.84, 1.38).normalize(), tx: -6.4, tz: 0.1, span: 10.6, shiftX: -0.22, shiftY: 0.06 },
  // 2: Parallel Work Graph & Agent Waves sweep
  { dir: new THREE.Vector3(-0.9, 1.12, 1.08).normalize(), tx: 0.1, tz: 0.15, span: 11.8, shiftX: -0.22, shiftY: 0.08 },
  // 3: Review Gate & Verified Merge focus
  { dir: new THREE.Vector3(-0.4, 0.8, 1.34).normalize(), tx: 6.2, tz: 0.1, span: 10.8, shiftX: -0.22, shiftY: 0.12 },
];

function lerpKeyframes(progress) {
  const p = THREE.MathUtils.clamp(progress, 0, 1) * (CAMERA_STOPS.length - 1);
  const i0 = Math.min(CAMERA_STOPS.length - 1, Math.floor(p));
  const i1 = Math.min(CAMERA_STOPS.length - 1, i0 + 1);
  const f = THREE.MathUtils.smoothstep(p - i0, 0, 1);
  const a = CAMERA_STOPS[i0];
  const b = CAMERA_STOPS[i1];
  return {
    dir: new THREE.Vector3().lerpVectors(a.dir, b.dir, f).normalize(),
    tx: THREE.MathUtils.lerp(a.tx, b.tx, f),
    tz: THREE.MathUtils.lerp(a.tz, b.tz, f),
    span: THREE.MathUtils.lerp(a.span, b.span, f),
    shiftX: THREE.MathUtils.lerp(a.shiftX, b.shiftX, f),
    shiftY: THREE.MathUtils.lerp(a.shiftY, b.shiftY, f),
  };
}

function Rig({ wide, scrollRef }) {
  const { camera, size } = useThree();
  const v = useMemo(
    () => ({ dir: new THREE.Vector3(), right: new THREE.Vector3(), up: new THREE.Vector3(), target: new THREE.Vector3() }),
    [],
  );
  const look = useRef({ x: 0, y: 0 });
  const smoothPos = useRef(new THREE.Vector3(0, 0, 0));

  useFrame((_, dt) => {
    const kf = lerpKeyframes(scrollRef.current);
    const zoom = wide ? Math.min(size.width * 0.64, size.height * 1.24) / kf.span : (size.width * 0.96) / (kf.span + 2.5);
    camera.zoom = THREE.MathUtils.damp(camera.zoom, zoom, 4.5, dt);
    camera.updateProjectionMatrix();

    look.current.x = THREE.MathUtils.damp(look.current.x, mouse.x, 2.5, dt);
    look.current.y = THREE.MathUtils.damp(look.current.y, mouse.y, 2.5, dt);

    v.dir.copy(kf.dir).applyAxisAngle(UP, look.current.x * 0.075);
    v.dir.y += look.current.y * 0.04;
    v.dir.normalize();
    v.right.crossVectors(UP, v.dir).normalize();
    v.up.crossVectors(v.dir, v.right).normalize();

    const halfW = size.width / 2 / camera.zoom;
    const halfH = size.height / 2 / camera.zoom;
    const sx = wide ? kf.shiftX * halfW : 0;
    const sy = wide ? kf.shiftY * halfH : 0.25 * halfH;

    v.target.set(kf.tx, 0.35, kf.tz).addScaledVector(v.right, sx).addScaledVector(v.up, sy);
    smoothPos.current.lerp(v.target, 1 - Math.exp(-5 * dt));

    camera.position.copy(smoothPos.current).addScaledVector(v.dir, 42);
    camera.up.copy(UP);
    camera.lookAt(smoothPos.current);
  });
  return null;
}

function Scene({ reduced, paused, scrollRef, hoveredKey, onHover, onSelect }) {
  const { viewport } = useThree();
  const wide = viewport.aspect > 1.05;
  const clock = useRef(reduced ? 7.6 : 2.2);

  useFrame((_, dt) => {
    if (!reduced && !paused) {
      clock.current = (clock.current + Math.min(dt, 0.05)) % PERIOD;
    }
  });

  return (
    <>
      <ambientLight intensity={1.7} color="#F2ECE0" />
      <directionalLight position={[-10, 18, 12]} intensity={2.1} color="#FFF6E5" />
      <pointLight position={[-8.4, 4.5, 1.8]} intensity={14} distance={20} color={BRONZE_LIGHT} />
      <pointLight position={[8.6, 4.2, 1.2]} intensity={13} distance={18} color={EMERALD} />

      {/* Lightweight architectural slate plinth without expensive real-time shadow maps */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <planeGeometry args={[28, 12]} />
        <meshBasicMaterial color="#0A1411" transparent opacity={0.45} />
      </mesh>

      {/* Main Architectural Dispatch Assembly */}
      <group position={[0, 0, 0]}>
        <VaultMonolith scrollRef={scrollRef} />
        <Plates />
        <Wires clock={clock} />
        {HERO_UNITS.map((u) => (
          <Strip
            key={u.key}
            u={u}
            clock={clock}
            hoveredKey={hoveredKey}
            onHover={onHover}
            onSelect={onSelect}
          />
        ))}
        <Gate clock={clock} scrollRef={scrollRef} />
      </group>

      <Rig wide={wide} scrollRef={scrollRef} />
    </>
  );
}

function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export default function HeroScene({
  className = "",
  scrollProgress = 0,
  chapter = 0,
  paused = false,
  hoveredKey = null,
  onHover,
  onSelect,
}) {
  const wrap = useRef();
  const scrollRef = useRef(scrollProgress);
  scrollRef.current = scrollProgress;
  const visibleRef = useRef(true);

  const [visible, setVisible] = useState(true);
  const [fontsReady, setFontsReady] = useState(false);
  const [supported] = useState(webglAvailable);
  const reduced = useMemo(() => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches, []);

  useEffect(() => {
    let alive = true;
    const load = document.fonts?.load ? document.fonts.load('600 36px "JetBrains Mono"') : Promise.resolve();
    Promise.race([load, new Promise((r) => setTimeout(r, 700))]).finally(() => alive && setFontsReady(true));

    let raf = 0;
    const onMove = (e) => {
      if (!visibleRef.current || raf) return;
      raf = requestAnimationFrame(() => {
        mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
        mouse.y = -((e.clientY / window.innerHeight) * 2 - 1);
        raf = 0;
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    const io = new IntersectionObserver(
      ([entry]) => {
        visibleRef.current = entry.isIntersecting;
        setVisible(entry.isIntersecting);
      },
      { threshold: 0.02 },
    );
    if (wrap.current) io.observe(wrap.current);
    return () => {
      alive = false;
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      io.disconnect();
    };
  }, []);

  if (!supported) return <CoreFallback chapter={chapter} />;

  return (
    <div ref={wrap} className={className}>
      {fontsReady && (
        <WebGLErrorBoundary fallback={<CoreFallback chapter={chapter} />}>
          <Canvas
            orthographic
            dpr={[1, 1.35]}
            camera={{ position: [-18, 22, 26], zoom: 42, near: 0.1, far: 220 }}
            gl={{ antialias: true, alpha: true, powerPreference: "high-performance", stencil: false }}
            frameloop={!visible || paused ? "never" : reduced ? "demand" : "always"}
          >
            <Scene
              reduced={reduced}
              paused={paused}
              scrollRef={scrollRef}
              hoveredKey={hoveredKey}
              onHover={onHover}
              onSelect={onSelect}
            />
          </Canvas>
        </WebGLErrorBoundary>
      )}
    </div>
  );
}
