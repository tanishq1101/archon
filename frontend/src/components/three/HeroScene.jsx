import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  LENGTH, LINKS, STAGE_START, STAGE_STILL, TILE, TILES,
  gateX, linksAt, sheetAt, stageAt, sunAt, tileAt, workerAt,
} from "./timeline";

const INK = "#0D1915";
const COLORS = {
  blank: new THREE.Color("#FFFFFF"),
  queued: new THREE.Color("#F1EFE8"),
  run: new THREE.Color("#F1EFE8"),
  failed: new THREE.Color("#B3312F"),
  done: new THREE.Color("#165B42"),
};
const LABEL_DARK = new THREE.Color(INK);
const LABEL_LIGHT = new THREE.Color("#FFFFFF");
const WORKERS = ["#0D1915", "#A88346", "#3E6C8F"];
const VIEW = new THREE.Vector3(0.52, 0.86, 1).normalize();
const SHEET_LINES = ["CSV totals match the ledger", "Signed-out requests get a 401", "Export finishes in 2 seconds"];
const pointer = { x: 0, y: 0 };

function canvasTexture(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d"));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const labelTexture = (text) =>
  canvasTexture(512, 340, (g) => {
    g.fillStyle = "#fff";
    g.font = '600 88px "Plus Jakarta Sans", system-ui, sans-serif';
    g.fillText(text, 40, 292);
  });

const waveTexture = (text) =>
  canvasTexture(512, 128, (g) => {
    g.fillStyle = "#fff";
    g.font = '500 68px "Plus Jakarta Sans", system-ui, sans-serif';
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, 256, 64);
  });

const sheetTexture = () =>
  canvasTexture(1380, 920, (g) => {
    g.fillStyle = INK;
    g.font = '400 128px "Newsreader", Georgia, serif';
    g.fillText("Invoice export", 90, 210);
    g.font = '500 62px "Plus Jakarta Sans", system-ui, sans-serif';
    SHEET_LINES.forEach((line, i) => {
      const y = 400 + i * 150;
      g.strokeStyle = "#A88346";
      g.lineWidth = 7;
      g.strokeRect(94, y - 50, 56, 56);
      g.fillText(line, 200, y);
    });
  });

/** Builds geometry or textures once and frees them on unmount. */
function useDisposable(make) {
  const value = useMemo(make, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => [value].flat().forEach((v) => v.dispose()), [value]);
  return value;
}

function Tile({ tile, time }) {
  const group = useRef();
  const body = useRef();
  const fill = useRef();
  const label = useRef();
  const texture = useDisposable(() => labelTexture(tile.label));
  const geometry = useDisposable(() => new RoundedBoxGeometry(TILE.w, TILE.h, TILE.d, 3, 0.05));

  useFrame((_, dt) => {
    const s = tileAt(tile, time.current);
    const k = 1 - Math.exp(-12 * dt);
    group.current.position.set(s.x, s.y, s.z);
    body.current.color.lerp(COLORS[s.status], k);
    const filled = s.status === "run" ? s.fill : 0;
    fill.current.visible = filled > 0.001;
    fill.current.scale.x = Math.max(filled, 0.001);
    fill.current.position.x = (-(1 - filled) * (TILE.w - 0.1)) / 2;
    label.current.color.lerp(s.status === "done" || s.status === "failed" ? LABEL_LIGHT : LABEL_DARK, k);
    label.current.opacity = Math.min(1, s.spread * 2);
  });

  return (
    <group ref={group}>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial ref={body} color="#F1EFE8" roughness={0.62} metalness={0} />
      </mesh>
      <mesh ref={fill} rotation-x={-Math.PI / 2} position-y={TILE.h / 2 + 0.002} receiveShadow>
        <planeGeometry args={[TILE.w - 0.1, TILE.d - 0.1]} />
        <meshStandardMaterial color="#D9BE8A" roughness={0.7} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={TILE.h / 2 + 0.006}>
        <planeGeometry args={[TILE.w, TILE.d]} />
        <meshBasicMaterial ref={label} map={texture} color={INK} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Worker({ row, time }) {
  const group = useRef();
  const profile = useDisposable(() => {
    const points = [[0, 0], [0.2, 0], [0.2, 0.05], [0.13, 0.12], [0.085, 0.36], [0.13, 0.4], [0.06, 0.43], [0, 0.43]];
    return new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 32);
  });
  useFrame(() => {
    const t = time.current;
    const w = workerAt(row, t);
    const bob = w.working ? Math.abs(Math.sin(t * 5 + row)) * 0.05 : 0;
    group.current.position.set(w.x, w.y + bob, w.z);
    group.current.scale.setScalar(Math.max(w.scale, 0.001));
    group.current.visible = w.scale > 0.01;
  });
  const material = <meshStandardMaterial color={WORKERS[row]} roughness={0.35} metalness={0.15} />;
  return (
    <group ref={group}>
      <mesh geometry={profile} castShadow>{material}</mesh>
      <mesh position-y={0.55} castShadow>
        <sphereGeometry args={[0.15, 32, 24]} />
        {material}
      </mesh>
    </group>
  );
}

function Links({ time }) {
  const group = useRef();
  const tubes = useDisposable(() =>
    LINKS.map(([from, to]) => {
      const a = tileAt(TILES[from], STAGE_STILL.plan);
      const b = tileAt(TILES[to], STAGE_STILL.plan);
      const start = new THREE.Vector3(a.x + TILE.w / 2 - 0.05, 0.09, a.z);
      const end = new THREE.Vector3(b.x - TILE.w / 2 + 0.05, 0.09, b.z);
      const bend = new THREE.Vector3(0.55, 0, 0);
      const curve = new THREE.CubicBezierCurve3(start, start.clone().add(bend), end.clone().sub(bend), end);
      return new THREE.TubeGeometry(curve, 40, 0.028, 8);
    }),
  );
  useFrame(() => {
    const k = linksAt(time.current);
    group.current.visible = k > 0.01;
    tubes.forEach((g) => g.setDrawRange(0, Math.floor((g.index.count * k) / 3) * 3));
  });
  return (
    <group ref={group}>
      {tubes.map((geometry) => (
        <mesh key={geometry.uuid} geometry={geometry} castShadow>
          <meshStandardMaterial color="#A88346" roughness={0.45} />
        </mesh>
      ))}
    </group>
  );
}

function Gate({ time }) {
  const group = useRef();
  const beam = useRef();
  const last = useRef(0);
  const [post, lintel] = useDisposable(() => [
    new RoundedBoxGeometry(0.2, 1.75, 0.2, 3, 0.05),
    new RoundedBoxGeometry(0.24, 0.2, 5.5, 3, 0.05),
  ]);
  useFrame((_, dt) => {
    const x = gateX(time.current);
    const moving = Math.min(1, Math.abs(x - last.current) / Math.max(dt, 0.001) / 1.5);
    last.current = x;
    group.current.position.x = x;
    beam.current.opacity += (0.1 + moving * 0.28 - beam.current.opacity) * (1 - Math.exp(-8 * dt));
  });
  const metal = <meshStandardMaterial color="#B08A4C" roughness={0.32} metalness={0.75} />;
  return (
    <group ref={group}>
      {[-2.6, 2.6].map((z) => (
        <mesh key={z} geometry={post} position={[0, 0.875, z]} castShadow>{metal}</mesh>
      ))}
      <mesh geometry={lintel} position={[0, 1.8, 0]} castShadow>{metal}</mesh>
      <mesh rotation-y={Math.PI / 2} position-y={0.86}>
        <planeGeometry args={[5, 1.7]} />
        <meshBasicMaterial ref={beam} color="#2FA077" transparent opacity={0.1} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Lettering({ time }) {
  const sheet = useRef();
  const waves = useRef([]);
  const texture = useDisposable(sheetTexture);
  const labels = useDisposable(() => ["Wave 1", "Wave 2", "Wave 3"].map(waveTexture));
  useFrame(() => {
    sheet.current.opacity = sheetAt(time.current);
    waves.current.forEach((m) => {
      if (m) m.opacity = linksAt(time.current) * 0.75;
    });
  });
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position-y={TILE.h + 0.012}>
        <planeGeometry args={[4.5, 3]} />
        <meshBasicMaterial ref={sheet} map={texture} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      {labels.map((map, i) => (
        <mesh key={map.uuid} rotation-x={-Math.PI / 2} position={[(i - 1) * 2.6, 0.01, 2.42]}>
          <planeGeometry args={[1.5, 0.375]} />
          <meshBasicMaterial
            ref={(m) => { waves.current[i] = m; }}
            map={map}
            color={INK}
            transparent
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
    </>
  );
}

function Lights({ time }) {
  const { gl, scene } = useThree();
  const sun = useRef();
  useEffect(() => {
    const generator = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const target = generator.fromScene(room, 0.04);
    scene.environment = target.texture;
    scene.environmentIntensity = 0.55;
    room.dispose();
    generator.dispose();
    return () => {
      scene.environment = null;
      target.dispose();
    };
  }, [gl, scene]);
  useFrame(() => {
    const k = sunAt(time.current);
    const angle = THREE.MathUtils.lerp(2.75, 1.75, k);
    sun.current.position.set(Math.cos(angle) * 9, THREE.MathUtils.lerp(6, 11, k), -Math.sin(angle) * 4.5 + 3);
    sun.current.color.setRGB(1, THREE.MathUtils.lerp(0.86, 0.97, k), THREE.MathUtils.lerp(0.68, 0.92, k));
  });
  return (
    <>
      <hemisphereLight args={["#FFFFFF", "#B9C8BD", 0.7]} />
      <directionalLight
        ref={sun}
        castShadow
        intensity={2.5}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-radius={5}
      >
        <orthographicCamera attach="shadow-camera" args={[-7, 7, 7, -7, 0.5, 30]} />
      </directionalLight>
    </>
  );
}

/** Fits the whole board in any shape of box, and leans a little with the pointer. */
function Rig({ still }) {
  const { camera, size } = useThree();
  const drift = useRef({ x: 0, y: 0 });
  const dir = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, dt) => {
    const zoom = Math.min(size.width / 9.7, size.height / 7.4);
    if (Math.abs(camera.zoom - zoom) > 0.01) {
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
    }
    const k = still ? 0 : 1 - Math.exp(-3 * dt);
    drift.current.x += (pointer.x - drift.current.x) * k;
    drift.current.y += (pointer.y - drift.current.y) * k;
    dir.copy(VIEW).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -drift.current.x * 0.12);
    dir.y += drift.current.y * 0.06;
    camera.position.copy(dir).multiplyScalar(30);
    camera.lookAt(0, 0.35, 0.35);
  });
  return null;
}

function Clock({ time, playing, onStage }) {
  const last = useRef("");
  useFrame((_, dt) => {
    if (playing) time.current = (time.current + Math.min(dt, 0.05)) % LENGTH;
    const stage = stageAt(time.current);
    if (stage !== last.current) {
      last.current = stage;
      onStage(stage);
    }
  }, -1);
  return null;
}

/** Colours ease towards their target, so a paused scene needs a few frames after a jump. */
function Settle({ seek }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let frames = 0;
    const id = setInterval(() => {
      invalidate();
      frames += 1;
      if (frames > 40) clearInterval(id);
    }, 16);
    return () => clearInterval(id);
  }, [seek, invalidate]);
  return null;
}

export default function HeroScene({ playing, visible, still, seek, onStage, onReady }) {
  const time = useRef(still ? STAGE_STILL.run : STAGE_START.spec);

  useEffect(() => {
    if (seek) time.current = (still ? STAGE_STILL : STAGE_START)[seek.id];
  }, [seek, still]);

  useEffect(() => {
    const onMove = (e) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = 1 - (e.clientY / window.innerHeight) * 2;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return (
    <Canvas
      orthographic
      shadows
      dpr={[1, 1.75]}
      camera={{ position: [15, 25, 30], zoom: 60, near: 0.1, far: 80 }}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.05 }}
      frameloop={!visible ? "never" : playing ? "always" : "demand"}
      onCreated={() => onReady?.()}
    >
      <Clock time={time} playing={playing} onStage={onStage} />
      <Settle seek={seek} />
      <Rig still={still} />
      <Lights time={time} />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <shadowMaterial color={INK} opacity={0.2} />
      </mesh>
      {TILES.map((tile) => <Tile key={tile.id} tile={tile} time={time} />)}
      {WORKERS.map((_, row) => <Worker key={row} row={row} time={time} />)}
      <Links time={time} />
      <Gate time={time} />
      <Lettering time={time} />
    </Canvas>
  );
}
