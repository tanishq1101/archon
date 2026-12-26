import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const pointer = { x: 0, y: 0 };

function useDisposable(make) {
  const value = useMemo(make, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => [value].flat().forEach((v) => v.dispose()), [value]);
  return value;
}

/**
 * Interactive 3D Meridian Review Gate & Vault Stack:
 * Three architectural vault slabs (Context, Rules, Diffs) beneath a brass-and-emerald
 * review arch where verified unit tiles glide through a soft verification beam.
 */
function Sculpture({ active }) {
  const root = useRef();
  const card = useRef();
  const cardMat = useRef();
  const beam = useRef();
  const ring = useRef();
  const drift = useRef({ x: 0, y: 0 });
  const tRef = useRef(0);

  const [baseGeo, slabGeo, tileGeo, postGeo, lintelGeo, railGeo] = useDisposable(() => [
    new RoundedBoxGeometry(4.4, 0.24, 2.9, 3, 0.05),
    new RoundedBoxGeometry(3.8, 0.16, 2.3, 3, 0.04),
    new RoundedBoxGeometry(1.15, 0.16, 0.78, 3, 0.04),
    new RoundedBoxGeometry(0.18, 1.55, 0.24, 3, 0.04),
    new RoundedBoxGeometry(0.22, 0.18, 2.15, 3, 0.04),
    new RoundedBoxGeometry(3.5, 0.05, 0.07, 2, 0.015),
  ]);

  const colorIdle = useMemo(() => new THREE.Color("#F4F1EA"), []);
  const colorPass = useMemo(() => new THREE.Color("#165B42"), []);
  const colorTarget = useMemo(() => new THREE.Color(), []);

  useFrame((_, dt) => {
    const step = Math.min(dt, 0.05);
    if (active) tRef.current += step;
    const t = tRef.current;

    const k = 1 - Math.exp(-3.5 * step);
    drift.current.x += (pointer.x - drift.current.x) * k;
    drift.current.y += (pointer.y - drift.current.y) * k;

    root.current.rotation.y = -0.45 + drift.current.x * 0.28 + Math.sin(t * 0.35) * 0.08;
    root.current.rotation.x = 0.28 + drift.current.y * 0.14;

    // Sliding unit tile glides along the brass track and turns emerald past the gate.
    const phase = (t * 0.22) % 1;
    const x = THREE.MathUtils.lerp(-1.45, 1.45, phase);
    const passed = THREE.MathUtils.smoothstep(x, -0.05, 0.25);
    card.current.position.x = x;
    card.current.position.y = 0.42 + Math.sin(phase * Math.PI) * 0.04;
    colorTarget.copy(colorIdle).lerp(colorPass, passed);
    cardMat.current.color.lerp(colorTarget, 1 - Math.exp(-10 * step));

    // Gate beam glows brighter as the tile passes directly underneath.
    const proximity = Math.max(0, 1 - Math.abs(x) * 1.4);
    beam.current.opacity = 0.16 + proximity * 0.34;
    ring.current.rotation.z = t * 0.18;
  });

  return (
    <group ref={root} position={[0, -0.35, 0]}>
      {/* Vault base plinths */}
      <mesh geometry={baseGeo} position={[0, -0.22, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#132620" roughness={0.62} metalness={0.12} />
      </mesh>
      <mesh geometry={slabGeo} position={[0, -0.02, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#1B352C" roughness={0.55} metalness={0.14} />
      </mesh>
      <mesh geometry={slabGeo} position={[0, 0.16, 0]} scale={[0.92, 0.85, 0.92]} castShadow receiveShadow>
        <meshStandardMaterial color="#E7E2D7" roughness={0.5} metalness={0.04} />
      </mesh>

      {/* Brass rails guiding units through the gate */}
      {[-0.46, 0.46].map((z) => (
        <mesh key={z} geometry={railGeo} position={[0, 0.27, z]} castShadow>
          <meshStandardMaterial color="#B58E4E" roughness={0.28} metalness={0.82} />
        </mesh>
      ))}

      {/* Gliding unit tile */}
      <mesh ref={card} geometry={tileGeo} position={[-1.4, 0.42, 0]} castShadow receiveShadow>
        <meshStandardMaterial ref={cardMat} color="#F4F1EA" roughness={0.42} metalness={0.05} />
      </mesh>

      {/* Emerald glass & brass Meridian review gate */}
      <group position={[0.05, 0.24, 0]}>
        {[-0.95, 0.95].map((z) => (
          <mesh key={z} geometry={postGeo} position={[0, 0.78, z]} castShadow>
            <meshStandardMaterial color="#B58E4E" roughness={0.28} metalness={0.82} />
          </mesh>
        ))}
        <mesh geometry={lintelGeo} position={[0, 1.58, 0]} castShadow>
          <meshStandardMaterial color="#B58E4E" roughness={0.28} metalness={0.82} />
        </mesh>
        {/* Emerald verification beam */}
        <mesh rotation-y={Math.PI / 2} position={[0, 0.78, 0]}>
          <planeGeometry args={[1.72, 1.46]} />
          <meshBasicMaterial ref={beam} color="#2FA077" transparent opacity={0.22} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        {/* Brass keystone orbit crest */}
        <mesh ref={ring} position={[0, 1.58, 0]} rotation-y={Math.PI / 2}>
          <torusGeometry args={[0.24, 0.025, 16, 48]} />
          <meshStandardMaterial color="#CCA96A" roughness={0.25} metalness={0.85} />
        </mesh>
      </group>
    </group>
  );
}

function EnvironmentSetup() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const gen = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const target = gen.fromScene(room, 0.04);
    scene.environment = target.texture;
    scene.environmentIntensity = 0.65;
    room.dispose();
    gen.dispose();
    return () => {
      scene.environment = null;
      target.dispose();
    };
  }, [gl, scene]);

  return (
    <>
      <hemisphereLight args={["#F8F7F3", "#0D1915", 0.65]} />
      <directionalLight position={[6, 9, 6]} intensity={2.2} color="#FFF7E8" castShadow shadow-mapSize={[1024, 1024]} />
      <pointLight position={[-4, 3, -3]} intensity={1.1} color="#2FA077" />
    </>
  );
}

export default function VaultGateScene({ visible = true, still = false, onReady }) {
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
      shadows
      dpr={[1, 1.75]}
      camera={{ position: [0, 2.35, 5.8], fov: 36, near: 0.1, far: 40 }}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.08 }}
      frameloop={!visible ? "never" : still ? "demand" : "always"}
      onCreated={() => onReady?.()}
    >
      <EnvironmentSetup />
      <Sculpture active={!still} />
    </Canvas>
  );
}
