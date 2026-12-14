import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Billboard, Edges, Line } from "@react-three/drei";
import * as THREE from "three";
import { CoreFallback } from "@/components/three/CoreFallback";

/*
 * "Dispatch table": a scale model of a mission executing.
 * Units are flight strips on wave plates. Each one queues, runs, goes to review
 * and merges once its dependencies have merged; packets run along the wires;
 * the boom gate at the end lifts when every unit is merged. Then it resets.
 */

const INK = "#151513";
const PAPER = "#F7F5F0";
const PLATE = "#E3DFD5";
const C = { queued: new THREE.Color("#B9B5AA"), run: new THREE.Color("#FF4F00"), review: new THREE.Color("#E5A900"), done: new THREE.Color("#1E7A4C") };

const WAVE_X = [-4.3, 0, 4.3];
const STRIP = { len: 2.7, w: 0.86, h: 0.3 };
const GATE_X = 8.1;

const UNITS = [
  { key: "U1", title: "DATA MODEL", wave: 0, z: -1.25, deps: [], run: 2.2 },
  { key: "U2", title: "API CONTRACT", wave: 0, z: 0, deps: [], run: 1.6 },
  { key: "U8", title: "AUTH ADR", wave: 0, z: 1.25, deps: [], run: 1.2 },
  { key: "U9", title: "CI PIPELINE", wave: 1, z: -1.875, deps: ["U1"], run: 1.4 },
  { key: "U4", title: "CRUD ROUTES", wave: 1, z: -0.625, deps: ["U1", "U2"], run: 2.4 },
  { key: "U3", title: "AUTH MIDDLEWARE", wave: 1, z: 0.625, deps: ["U2", "U8"], run: 1.8 },
  { key: "U5", title: "CORE SCREENS", wave: 1, z: 1.875, deps: ["U2"], run: 2.0 },
  { key: "U6", title: "WIRE UI TO API", wave: 2, z: -0.625, deps: ["U4", "U5"], run: 2.2 },
  { key: "U7", title: "LOGGING", wave: 2, z: 0.625, deps: ["U3"], run: 1.2 },
];
const CRITICAL = new Set(["U1>U4", "U4>U6", "U6>gate"]);
const REVIEW = 0.7;

// Schedule: a unit starts once every dependency has merged.
const byKey = Object.fromEntries(UNITS.map((u) => [u.key, u]));
UNITS.forEach((u, i) => {
  u.x = WAVE_X[u.wave];
  u.start = u.deps.length ? Math.max(...u.deps.map((d) => byKey[d].end)) + 0.35 : 0.5 + i * 0.25;
  u.end = u.start + u.run + REVIEW;
});
const ALL_DONE = Math.max(...UNITS.map((u) => u.end)) + 0.3;
const PERIOD = ALL_DONE + 3.2;

function phaseAt(u, t) {
  if (t < u.start) return { s: "queued", p: 0 };
  if (t < u.start + u.run) return { s: "run", p: (t - u.start) / u.run };
  if (t < u.end) return { s: "review", p: (t - u.start - u.run) / REVIEW };
  return { s: "done", p: 1 };
}

const mouse = { x: 0, y: 0 };

function labelTexture(key, title) {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 128;
  const g = c.getContext("2d");
  g.textBaseline = "middle";
  g.fillStyle = INK;
  g.font = '600 54px "IBM Plex Mono", ui-monospace, monospace';
  g.fillText(key, 96, 66);
  g.font = '500 36px "IBM Plex Mono", ui-monospace, monospace';
  g.fillStyle = "#3B3A35";
  g.fillText(title.slice(0, 15), 214, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function Strip({ u, clock }) {
  const lift = useRef();
  const stripe = useRef();
  const bar = useRef();
  const barMat = useRef();
  const tex = useMemo(() => labelTexture(u.key, u.title), [u]);
  const col = useMemo(() => new THREE.Color(), []);

  useFrame((_, dt) => {
    const { s, p } = phaseAt(u, clock.current);
    const targetY = s === "run" ? 0.16 : s === "review" ? 0.08 : 0;
    lift.current.position.y = THREE.MathUtils.damp(lift.current.position.y, targetY, 8, dt);
    col.copy(s === "queued" ? C.queued : s === "run" ? C.run : s === "review" ? C.review : C.done);
    const k = Math.min(1, dt * 10);
    stripe.current.color.lerp(col, k);
    barMat.current.color.lerp(col, k);
    const full = STRIP.len - 0.5;
    const w = s === "queued" ? 0.001 : s === "run" ? p * full : full;
    bar.current.scale.x = THREE.MathUtils.damp(bar.current.scale.x, Math.max(0.001, w), 10, dt);
    bar.current.position.x = -STRIP.len / 2 + 0.36 + bar.current.scale.x / 2;
  });

  return (
    <group position={[u.x, 0.06, u.z]}>
      <group ref={lift}>
        <mesh castShadow receiveShadow position={[0, STRIP.h / 2, 0]}>
          <boxGeometry args={[STRIP.len, STRIP.h, STRIP.w]} />
          <meshStandardMaterial color={PAPER} roughness={1} />
          <Edges color={INK} />
        </mesh>
        <mesh position={[-STRIP.len / 2 + 0.13, STRIP.h / 2 + 0.01, 0]}>
          <boxGeometry args={[0.22, STRIP.h + 0.02, STRIP.w + 0.004]} />
          <meshStandardMaterial ref={stripe} color={C.queued} roughness={1} />
        </mesh>
        <mesh position={[0.06, STRIP.h + 0.002, -0.08]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[STRIP.len - 0.3, (STRIP.len - 0.3) / 5]} />
          <meshBasicMaterial map={tex} transparent toneMapped={false} />
        </mesh>
        <mesh ref={bar} position={[0, STRIP.h + 0.004, 0.26]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1, 0.09]} />
          <meshBasicMaterial ref={barMat} color={C.queued} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

function wirePoints(a, b, lane) {
  const x1 = a.x + STRIP.len / 2;
  const x2 = b.x - STRIP.len / 2;
  const mid = (x1 + x2) / 2 + lane * 0.18;
  const y = 0.1;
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
    UNITS.forEach((b) =>
      b.deps.forEach((d, i) => {
        const a = byKey[d];
        out.push({ id: `${d}>${b.key}`, a, b, pts: wirePoints(a, b, i - (b.deps.length - 1) / 2) });
      }),
    );
    // The final wave feeds the gate.
    const gate = { x: GATE_X + STRIP.len / 2 - 0.35, z: 0, start: ALL_DONE };
    UNITS.filter((u) => u.wave === 2).forEach((a, i) => {
      out.push({ id: `${a.key}>gate`, a, b: gate, pts: wirePoints(a, gate, i ? 0.6 : -0.6) });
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
      const flowing = t >= w.a.end && t < w.b.start + 0.25;
      m.visible = flowing;
      if (flowing) m.position.copy(w.curve.getPointAt(((t - w.a.end) * 1.1 + i * 0.17) % 1));
    });
  });

  return (
    <group>
      {wires.map((w, i) => (
        <group key={w.id}>
          <Line points={w.pts} color={w.crit ? "#FF4F00" : INK} lineWidth={w.crit ? 2.6 : 1.1} dashed={!w.crit} dashSize={0.12} gapSize={0.08} />
          <mesh ref={(m) => (packets.current[i] = m)} visible={false}>
            <boxGeometry args={[0.15, 0.15, 0.15]} />
            <meshBasicMaterial color={w.crit ? "#FF4F00" : INK} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function plateLabelTexture(text) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 128;
  const g = c.getContext("2d");
  g.textBaseline = "middle";
  g.fillStyle = "#3B3A35";
  g.font = '600 70px "IBM Plex Mono", ui-monospace, monospace';
  if ("letterSpacing" in g) g.letterSpacing = "4px";
  g.fillText(text.toUpperCase(), 8, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// A boxed tag, like the label on a piece of equipment.
function tagTexture(text) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 96;
  const g = c.getContext("2d");
  g.fillStyle = "#F7F5F0";
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = INK;
  g.lineWidth = 6;
  g.strokeRect(3, 3, c.width - 6, c.height - 6);
  g.fillStyle = INK;
  g.textBaseline = "middle";
  g.textAlign = "center";
  g.font = '700 50px "IBM Plex Mono", ui-monospace, monospace';
  if ("letterSpacing" in g) g.letterSpacing = "5px";
  g.fillText(text.toUpperCase(), c.width / 2 + 3, c.height / 2 + 3);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function Tag({ text, position, width = 2.4 }) {
  const tex = useMemo(() => tagTexture(text), [text]);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <Billboard position={position}>
      <mesh>
        <planeGeometry args={[width, width * (96 / 512)]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
    </Billboard>
  );
}

// Printed on the table in front of each wave. Canvas textures instead of drei <Html>,
// whose first portal root rendered empty under React 19.
function PlateLabel({ text, z }) {
  const tex = useMemo(() => plateLabelTexture(text), [text]);
  useEffect(() => () => tex.dispose(), [tex]);
  const w = STRIP.len + 0.2;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.062, z]}>
      <planeGeometry args={[w, w * (128 / 1024)]} />
      <meshBasicMaterial map={tex} transparent toneMapped={false} />
    </mesh>
  );
}

function Plates() {
  const rows = [3, 4, 2];
  return WAVE_X.map((x, i) => {
    const depth = rows[i] * 1.25 + 0.55;
    return (
      <group key={x} position={[x, 0, 0]}>
        <mesh receiveShadow position={[0, 0.03, 0.22]}>
          <boxGeometry args={[STRIP.len + 0.5, 0.06, depth + 0.44]} />
          <meshStandardMaterial color={PLATE} roughness={1} />
          <Edges color="#8E8A80" />
        </mesh>
        <PlateLabel text={`Wave ${i + 1} · ${rows[i]} parallel`} z={depth / 2 + 0.2} />
      </group>
    );
  });
}

function Gate({ clock }) {
  const arm = useRef();
  const lamp = useRef();
  const off = useMemo(() => new THREE.Color("#B9B5AA"), []);
  useFrame((_, dt) => {
    const open = clock.current >= ALL_DONE;
    arm.current.rotation.x = THREE.MathUtils.damp(arm.current.rotation.x, open ? -1.3 : 0, 4, dt);
    lamp.current.color.lerp(open ? C.done : off, Math.min(1, dt * 8));
  });
  return (
    <group position={[GATE_X, 0, 0]}>
      <mesh castShadow position={[0, 0.55, -1.9]}>
        <boxGeometry args={[0.34, 1.1, 0.34]} />
        <meshStandardMaterial color={INK} roughness={1} />
      </mesh>
      <mesh castShadow position={[0, 0.3, 1.9]}>
        <boxGeometry args={[0.2, 0.6, 0.2]} />
        <meshStandardMaterial color={INK} roughness={1} />
      </mesh>
      <mesh position={[0, 1.18, -1.9]}>
        <boxGeometry args={[0.3, 0.16, 0.3]} />
        <meshBasicMaterial ref={lamp} color={off} toneMapped={false} />
      </mesh>
      {/* Boom arm pivots on the tall post. */}
      <group ref={arm} position={[0, 0.85, -1.9]}>
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i} castShadow position={[0, 0, 0.25 + i * 0.47]}>
            <boxGeometry args={[0.12, 0.12, 0.47]} />
            <meshStandardMaterial color={i % 2 ? PAPER : "#FF4F00"} roughness={1} />
          </mesh>
        ))}
      </group>
      <Tag text="Review gate" position={[0.3, 1.75, -1.9]} />
    </group>
  );
}

const UP = new THREE.Vector3(0, 1, 0);

function Rig({ wide }) {
  const { camera, size } = useThree();
  const base = useMemo(() => new THREE.Vector3(-1, 1.1, 1.25).normalize(), []);
  const v = useMemo(() => ({ dir: new THREE.Vector3(), right: new THREE.Vector3(), up: new THREE.Vector3(), target: new THREE.Vector3() }), []);
  const look = useRef({ x: 0, y: 0 });
  useFrame((_, dt) => {
    // Fit the model, then slide it right (desktop) or down (mobile) in screen space.
    const span = 15.5;
    const zoom = wide ? Math.min(size.width * 0.58, size.height * 1.3) / span : (size.width * 1.04) / span;
    camera.zoom = THREE.MathUtils.damp(camera.zoom, zoom, 6, dt);
    camera.updateProjectionMatrix();
    look.current.x = THREE.MathUtils.damp(look.current.x, mouse.x, 2.5, dt);
    look.current.y = THREE.MathUtils.damp(look.current.y, mouse.y, 2.5, dt);
    v.dir.copy(base).applyAxisAngle(UP, look.current.x * 0.08);
    v.dir.y += look.current.y * 0.05;
    v.dir.normalize();
    v.right.crossVectors(UP, v.dir).normalize();
    v.up.crossVectors(v.dir, v.right).normalize();
    const halfW = size.width / 2 / camera.zoom;
    const halfH = size.height / 2 / camera.zoom;
    // Moving the target left shows the model on the right, and vice versa.
    const sx = wide ? -0.44 * halfW : 0;
    const sy = wide ? 0.16 * halfH : 0.42 * halfH;
    v.target.set(0, 0, 0).addScaledVector(v.right, sx).addScaledVector(v.up, sy);
    camera.position.copy(v.target).addScaledVector(v.dir, 40);
    camera.up.copy(UP);
    camera.lookAt(v.target);
  });
  return null;
}

function Scene({ reduced }) {
  const { viewport } = useThree();
  const wide = viewport.aspect > 1.1;
  const clock = useRef(reduced ? 7.6 : 0);
  useFrame((_, dt) => {
    if (!reduced) clock.current = (clock.current + Math.min(dt, 0.05)) % PERIOD;
  });
  return (
    <>
      <ambientLight intensity={1.7} />
      <directionalLight
        position={[-6, 14, 8]}
        intensity={1.4}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-bias={-0.0005}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <shadowMaterial opacity={0.12} />
      </mesh>
      <group position={[-1.9, 0, 0]}>
        <Plates />
        <Wires clock={clock} />
        {UNITS.map((u) => (
          <Strip key={u.key} u={u} clock={clock} />
        ))}
        <Gate clock={clock} />
      </group>
      <Rig wide={wide} />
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

export default function HeroScene({ className = "" }) {
  const wrap = useRef();
  const [visible, setVisible] = useState(true);
  const [fontsReady, setFontsReady] = useState(false);
  const [supported] = useState(webglAvailable);
  const reduced = useMemo(() => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches, []);

  useEffect(() => {
    let alive = true;
    // Label textures are drawn once, so wait for the mono face before drawing them.
    const load = document.fonts?.load ? document.fonts.load('600 40px "IBM Plex Mono"') : Promise.resolve();
    Promise.race([load, new Promise((r) => setTimeout(r, 1500))]).finally(() => alive && setFontsReady(true));
    const onMove = (e) => {
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0 });
    if (wrap.current) io.observe(wrap.current);
    return () => {
      alive = false;
      window.removeEventListener("pointermove", onMove);
      io.disconnect();
    };
  }, []);

  if (!supported) return <CoreFallback />;

  return (
    <div ref={wrap} className={className} aria-hidden>
      {fontsReady && (
        <Canvas
          orthographic
          shadows
          dpr={[1, 2]}
          camera={{ position: [20, 20, 20], zoom: 50, near: 0.1, far: 200 }}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          frameloop={!visible ? "never" : reduced ? "demand" : "always"}
        >
          <Scene reduced={reduced} />
        </Canvas>
      )}
    </div>
  );
}
