import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Grid, Lightformer } from "@react-three/drei";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";
import { CoreFallback } from "@/components/three/CoreFallback";

/*
 * "The Archon Core": a faceted core (the spec) with agents on orbits around it.
 * Beams carry packets of work from each agent back to the core. The panels of
 * the shell breathe open so the light inside leaks through the seams.
 */

const RINGS = [
  { r: 2.35, tilt: [1.18, 0.0, 0.32], speed: 0.34, nodes: 3, color: "#FF6A3D" },
  { r: 3.05, tilt: [1.78, 0.42, -0.5], speed: -0.21, nodes: 3, color: "#5EE6D0" },
  { r: 3.8, tilt: [0.86, -0.3, 1.02], speed: 0.15, nodes: 2, color: "#7AA2FF" },
];
const NODE_COUNT = RINGS.reduce((n, r) => n + r.nodes, 0);

const mouse = { x: 0, y: 0 };

function FacetedShell({ intensity }) {
  const mesh = useRef();
  const { geometry, base, centroids } = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1.25, 1); // already non-indexed
    const pos = g.attributes.position;
    const base = new Float32Array(pos.array);
    const centroids = new Float32Array(pos.array.length);
    for (let i = 0; i < pos.count; i += 3) {
      for (let axis = 0; axis < 3; axis++) {
        const c = (base[i * 3 + axis] + base[(i + 1) * 3 + axis] + base[(i + 2) * 3 + axis]) / 3;
        for (let k = 0; k < 3; k++) centroids[(i + k) * 3 + axis] = c;
      }
    }
    g.computeVertexNormals();
    return { geometry: g, base, centroids };
  }, []);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const open = 0.08 + (Math.sin(t * 0.9) * 0.5 + 0.5) * 0.16 * intensity.current;
    const arr = geometry.attributes.position.array;
    for (let i = 0; i < arr.length; i++) {
      const c = centroids[i];
      arr[i] = c * (1 + open) + (base[i] - c) * 0.72;
    }
    geometry.attributes.position.needsUpdate = true;
    mesh.current.rotation.y += dt * 0.16;
    mesh.current.rotation.x = Math.sin(t * 0.27) * 0.25;
  });

  return (
    <mesh ref={mesh} geometry={geometry}>
      <meshStandardMaterial color="#1A1F2B" metalness={0.92} roughness={0.22} flatShading side={THREE.DoubleSide} envMapIntensity={1.4} />
    </mesh>
  );
}

function Core({ intensity }) {
  const inner = useRef();
  const wire = useRef();
  const halo = useRef();
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.62, 1)), []);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    inner.current.scale.setScalar(1 + Math.sin(t * 2.1) * 0.07);
    wire.current.rotation.y -= dt * 0.09;
    wire.current.rotation.z += dt * 0.04;
    halo.current.rotation.z += dt * 0.25;
  });

  return (
    <group>
      <mesh ref={inner}>
        <icosahedronGeometry args={[0.62, 4]} />
        <meshBasicMaterial color={new THREE.Color(2.4, 1.15, 0.45)} toneMapped={false} />
      </mesh>
      <pointLight color="#FF7A45" intensity={38} distance={9} decay={2} />
      <FacetedShell intensity={intensity} />
      <lineSegments ref={wire} geometry={edges}>
        <lineBasicMaterial color="#FF8F66" transparent opacity={0.32} />
      </lineSegments>
      <mesh ref={halo} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.95, 0.006, 6, 160]} />
        <meshBasicMaterial color="#FFB547" transparent opacity={0.5} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Orbits() {
  const nodes = useRef([]);
  const beams = useRef();
  const packets = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const eulers = useMemo(() => RINGS.map((r) => new THREE.Euler(...r.tilt)), []);
  const beamGeometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NODE_COUNT * 6), 3));
    const colors = new Float32Array(NODE_COUNT * 6);
    let i = 0;
    RINGS.forEach((ring) => {
      const c = new THREE.Color(ring.color);
      for (let n = 0; n < ring.nodes; n++, i++) {
        colors.set([0.9, 0.5, 0.3, c.r, c.g, c.b], i * 6);
      }
    });
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return g;
  }, []);
  const packetColors = useMemo(() => {
    const out = [];
    RINGS.forEach((ring) => {
      for (let n = 0; n < ring.nodes; n++) out.push(new THREE.Color(ring.color).multiplyScalar(2.2));
    });
    return out;
  }, []);

  useEffect(() => {
    packetColors.forEach((c, i) => packets.current.setColorAt(i, c));
    packets.current.instanceColor.needsUpdate = true;
  }, [packetColors]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const pos = beamGeometry.attributes.position.array;
    let i = 0;
    RINGS.forEach((ring, ri) => {
      for (let n = 0; n < ring.nodes; n++, i++) {
        const a = t * ring.speed + (n * Math.PI * 2) / ring.nodes + ri;
        tmp.set(Math.cos(a) * ring.r, Math.sin(a) * ring.r, 0).applyEuler(eulers[ri]);
        const node = nodes.current[i];
        if (node) {
          node.position.copy(tmp);
          node.rotation.x = t * 1.3 + i;
          node.rotation.y = t * 0.9 + i;
        }
        pos.set([0, 0, 0, tmp.x, tmp.y, tmp.z], i * 6);
        const f = (t * 0.45 + i * 0.37) % 1;
        dummy.position.copy(tmp).multiplyScalar(1 - f);
        dummy.scale.setScalar(0.05 + Math.sin(f * Math.PI) * 0.05);
        dummy.updateMatrix();
        packets.current.setMatrixAt(i, dummy.matrix);
      }
    });
    beamGeometry.attributes.position.needsUpdate = true;
    packets.current.instanceMatrix.needsUpdate = true;
  });

  let idx = 0;
  return (
    <group>
      {RINGS.map((ring, ri) => (
        <mesh key={ri} rotation={ring.tilt}>
          <torusGeometry args={[ring.r, 0.005, 6, 240]} />
          <meshBasicMaterial color={ring.color} transparent opacity={0.28} />
        </mesh>
      ))}
      {RINGS.flatMap((ring) =>
        Array.from({ length: ring.nodes }, () => {
          const i = idx++;
          return (
            <mesh key={i} ref={(el) => (nodes.current[i] = el)}>
              <octahedronGeometry args={[0.13, 0]} />
              <meshBasicMaterial color={new THREE.Color(ring.color).multiplyScalar(1.8)} toneMapped={false} />
            </mesh>
          );
        }),
      )}
      <lineSegments ref={beams} geometry={beamGeometry}>
        <lineBasicMaterial vertexColors transparent opacity={0.22} blending={THREE.AdditiveBlending} depthWrite={false} />
      </lineSegments>
      <instancedMesh ref={packets} args={[undefined, undefined, NODE_COUNT]}>
        <sphereGeometry args={[1, 10, 10]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

function Starfield({ count = 1600 }) {
  const ref = useRef();
  const geometry = useMemo(() => {
    const p = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 7 + Math.random() * 12;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      p.set([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) * 0.6, r * Math.sin(ph) * Math.sin(th)], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    return g;
  }, [count]);
  useFrame((_, dt) => {
    ref.current.rotation.y += dt * 0.012;
  });
  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial size={0.035} color="#AEB6C8" transparent opacity={0.65} sizeAttenuation depthWrite={false} />
    </points>
  );
}

function Rig({ offsetX }) {
  const { camera } = useThree();
  useFrame((_, dt) => {
    const scroll = Math.min(window.scrollY / window.innerHeight, 1.2);
    camera.position.x = THREE.MathUtils.damp(camera.position.x, mouse.x * 0.9, 2.2, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, 0.7 + mouse.y * 0.55 + scroll * 1.4, 2.2, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, 9.5 + scroll * 3, 2.2, dt);
    camera.lookAt(offsetX * 0.35, 0, 0);
  });
  return null;
}

function Scene() {
  const { viewport } = useThree();
  const wide = viewport.aspect > 1.15;
  const offsetX = wide ? Math.min(3.6, viewport.width * 0.25) : 0;
  const group = useRef();
  const intensity = useRef(1);

  useFrame((state, dt) => {
    group.current.rotation.y += dt * 0.03;
    group.current.position.y = Math.sin(state.clock.elapsedTime * 0.6) * 0.12;
  });

  return (
    <>
      <color attach="background" args={["#05060A"]} />
      <fog attach="fog" args={["#05060A", 11, 26]} />
      <ambientLight intensity={0.25} />
      <directionalLight position={[-6, 4, -4]} intensity={1.1} color="#5EE6D0" />
      <directionalLight position={[5, 6, 6]} intensity={0.5} color="#FFB547" />
      <Environment resolution={64}>
        <Lightformer form="ring" intensity={2.5} color="#FF6A3D" position={[0, 3, -6]} scale={5} />
        <Lightformer intensity={1.5} color="#5EE6D0" position={[-6, 1, 2]} scale={[4, 8, 1]} />
        <Lightformer intensity={1} color="#ffffff" position={[6, 2, 3]} scale={[3, 6, 1]} />
      </Environment>
      <group position={[offsetX, wide ? 0.1 : 2.1, 0]} scale={wide ? 0.86 : 0.6}>
        <group ref={group}>
          <Core intensity={intensity} />
          <Orbits />
        </group>
      </group>
      <Starfield />
      <Grid
        position={[0, -3.4, 0]}
        args={[40, 40]}
        cellSize={0.6}
        cellThickness={0.5}
        cellColor="#1d2230"
        sectionSize={3}
        sectionThickness={1}
        sectionColor="#3a2a24"
        fadeDistance={22}
        fadeStrength={1.4}
        infiniteGrid
      />
      <Rig offsetX={offsetX} />
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur intensity={1.15} luminanceThreshold={0.55} luminanceSmoothing={0.2} radius={0.75} />
        <Vignette eskil={false} offset={0.22} darkness={0.72} />
      </EffectComposer>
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
  const [supported] = useState(webglAvailable);
  const reduced = useMemo(() => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches, []);

  useEffect(() => {
    const onMove = (e) => {
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0 });
    if (wrap.current) io.observe(wrap.current);
    return () => {
      window.removeEventListener("pointermove", onMove);
      io.disconnect();
    };
  }, []);

  if (!supported) return <CoreFallback />;

  return (
    <div ref={wrap} className={className} aria-hidden>
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 0.7, 9.5], fov: 42 }}
        gl={{ antialias: false, powerPreference: "high-performance", alpha: false }}
        frameloop={!visible ? "never" : reduced ? "demand" : "always"}
      >
        <Scene />
      </Canvas>
    </div>
  );
}
