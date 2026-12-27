"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface StagePyrotechnicsProps {
  active: boolean;
}

// Symmetrical pyro projector nozzles flanking the main stage front & B-stage catwalk
const PYRO_COLUMNS: {
  pos: [number, number, number];
  heightScale: number;
  widthScale: number;
  seed: number;
}[] = [
  // Main stage front pyro pairs
  { pos: [-5.2, 2.04, 6.1], heightScale: 1.12, widthScale: 1.05, seed: 1.3 },
  { pos: [5.2, 2.04, 6.1], heightScale: 1.12, widthScale: 1.05, seed: 4.7 },
  { pos: [-2.8, 2.04, 6.1], heightScale: 0.96, widthScale: 0.92, seed: 8.2 },
  { pos: [2.8, 2.04, 6.1], heightScale: 0.96, widthScale: 0.92, seed: 11.9 },
  // Catwalk flanking pyro pairs
  { pos: [-2.7, 1.88, 12.2], heightScale: 0.88, widthScale: 0.86, seed: 15.4 },
  { pos: [2.7, 1.88, 12.2], heightScale: 0.88, widthScale: 0.86, seed: 19.1 },
  { pos: [-3.9, 1.88, 17.2], heightScale: 1.02, widthScale: 0.96, seed: 23.6 },
  { pos: [3.9, 1.88, 17.2], heightScale: 1.02, widthScale: 0.96, seed: 27.8 },
];

const CROSSED_ANGLES = [0, Math.PI / 3, (2 * Math.PI) / 3];

function createFlameRibbonMaterial(seed: number) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uBurst: { value: 1 },
      uSeed: { value: seed },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uBurst;
      uniform float uSeed;
      varying vec2 vUv;

      void main() {
        vUv = uv;
        vec3 pos = position;
        float h = clamp(uv.y, 0.0, 1.0);
        // Keep base anchored at nozzle while upper tongues sway organically
        float sway = h * h * 0.24;
        pos.x += sin(uTime * 5.4 + h * 4.2 + uSeed) * sway;
        pos.z += cos(uTime * 4.7 + h * 3.8 + uSeed * 1.7) * sway * 0.65;
        pos.y *= mix(0.62, 1.05, uBurst);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uBurst;
      uniform float uSeed;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float value = 0.0;
        float amp = 0.52;
        for (int i = 0; i < 4; i++) {
          value += amp * noise(p);
          p = p * 2.08 + vec2(13.1, 7.7);
          amp *= 0.5;
        }
        return value;
      }

      void main() {
        float y = vUv.y;
        float x = (vUv.x - 0.5) * 2.0; // -1..1 across flame width

        // Multi-scale upward turbulence for jagged flame tongues
        vec2 q1 = vec2(vUv.x * 4.6 + uSeed, y * 3.8 - uTime * 3.6);
        vec2 q2 = vec2(vUv.x * 8.4 - uSeed * 0.5, y * 6.2 - uTime * 5.2);
        float turb = fbm(q1) * 0.65 + fbm(q2) * 0.35;

        // Taper from nozzle plume into separated flickering tongues near the top
        float halfWidth = mix(0.36, 0.68, smoothstep(0.0, 0.24, y)) *
                          pow(max(1.0 - y, 0.0), 0.72);
        float distortedDist = abs(x) + (turb - 0.5) * mix(0.18, 0.58, y);

        float shapeMask = 1.0 - smoothstep(halfWidth * 0.42, halfWidth + 0.06, distortedDist);
        float baseRamp = smoothstep(0.0, 0.07, y);
        float topFade = 1.0 - smoothstep(0.55, 0.98, y + (turb - 0.5) * 0.28);

        // Split upper flame into licking sub-tongues
        float tongueCarve = smoothstep(0.26, 0.72, turb + (1.0 - y) * 0.42);
        float density = shapeMask * baseRamp * topFade * tongueCarve;
        if (density < 0.035) discard;

        // Heat field: hottest at inner bottom nozzle, cooler orange/crimson at outer tips
        float centerBias = 1.0 - smoothstep(0.0, max(halfWidth, 0.05), abs(x));
        float heat = clamp(
          density * 0.58 +
          centerBias * (1.0 - y) * 0.46 +
          (turb - 0.45) * 0.24,
          0.0,
          1.0
        );

        // Realistic blackbody flame ramp capped below white-out threshold
        vec3 sootEdge = vec3(0.14, 0.02, 0.0);
        vec3 deepRed = vec3(0.84, 0.14, 0.02);
        vec3 brightOrange = vec3(0.97, 0.44, 0.04);
        vec3 hotGold = vec3(1.0, 0.80, 0.26);

        vec3 col = mix(sootEdge, deepRed, smoothstep(0.05, 0.34, heat));
        col = mix(col, brightOrange, smoothstep(0.32, 0.68, heat));
        col = mix(col, hotGold, smoothstep(0.68, 0.96, heat));

        // Subtle pulse with stage beat
        col *= mix(0.82, 1.02, uBurst);
        float alpha = clamp(density * mix(0.82, 0.98, uBurst), 0.0, 0.94);

        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
  });
}

function createSparkTexture() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, "rgba(255, 224, 130, 1)");
  grad.addColorStop(0.4, "rgba(255, 132, 36, 0.85)");
  grad.addColorStop(1, "rgba(255, 70, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const SPARK_COUNT = 200;

export function StagePyrotechnics({ active }: StagePyrotechnicsProps) {
  const flameRefs = useRef<(THREE.Group | null)[]>([]);
  const fireLightRef = useRef<THREE.PointLight>(null);
  const sparksRef = useRef<THREE.Points>(null);

  const flameGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(2.35, 6.8, 12, 24);
    geo.translate(0, 3.4, 0);
    return geo;
  }, []);

  const nozzleGeo = useMemo(() => new THREE.CylinderGeometry(0.18, 0.24, 0.28, 12), []);
  const nozzleMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#1b1d22",
        roughness: 0.4,
        metalness: 0.85,
      }),
    []
  );

  const columnMaterials = useMemo(
    () => PYRO_COLUMNS.map((c) => createFlameRibbonMaterial(c.seed)),
    []
  );

  const sparkTexture = useMemo(() => createSparkTexture(), []);

  const sparkData = useMemo(() => {
    const positions = new Float32Array(SPARK_COUNT * 3);
    const speeds = new Float32Array(SPARK_COUNT);
    const offsets = new Float32Array(SPARK_COUNT);
    const colIndices = new Uint8Array(SPARK_COUNT);

    for (let i = 0; i < SPARK_COUNT; i++) {
      const ci = i % PYRO_COLUMNS.length;
      const col = PYRO_COLUMNS[ci];
      colIndices[i] = ci;
      speeds[i] = 2.6 + ((i * 73) % 100) * 0.032;
      offsets[i] = ((i * 37) % 100) * 0.06;
      const jitterX = Math.sin(i * 12.9) * 0.45;
      const jitterZ = Math.cos(i * 7.3) * 0.45;
      positions[i * 3] = col.pos[0] + jitterX;
      positions[i * 3 + 1] = col.pos[1] + offsets[i];
      positions[i * 3 + 2] = col.pos[2] + jitterZ;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return { geo, speeds, offsets, colIndices };
  }, []);

  useEffect(() => {
    return () => {
      flameGeo.dispose();
      nozzleGeo.dispose();
      nozzleMat.dispose();
      columnMaterials.forEach((m) => m.dispose());
      sparkData.geo.dispose();
      sparkTexture?.dispose();
    };
  }, [flameGeo, nozzleGeo, nozzleMat, columnMaterials, sparkData, sparkTexture]);

  useFrame(({ clock }) => {
    if (!active) return;
    const t = clock.getElapsedTime();

    // Smooth cyclical pyro wave matching live 124 BPM chorus energy
    const cycle = (t * 0.72) % 3.2;
    const burst =
      cycle < 2.2
        ? 0.78 + 0.22 * Math.sin(t * 7.5)
        : 0.48 + 0.16 * Math.sin(t * 5.0);

    for (let i = 0; i < PYRO_COLUMNS.length; i++) {
      const mat = columnMaterials[i];
      mat.uniforms.uTime.value = t;
      mat.uniforms.uBurst.value = burst;

      const grp = flameRefs.current[i];
      if (grp) {
        const col = PYRO_COLUMNS[i];
        const flicker = 0.94 + Math.sin(t * 14.0 + col.seed) * 0.06;
        grp.scale.set(
          col.widthScale,
          col.heightScale * flicker,
          col.widthScale
        );
      }
    }

    if (fireLightRef.current) {
      fireLightRef.current.intensity = 22 + burst * 42 + Math.sin(t * 18.0) * 6;
    }

    if (sparksRef.current) {
      const posAttr = sparksRef.current.geometry.getAttribute(
        "position"
      ) as THREE.BufferAttribute;
      for (let i = 0; i < SPARK_COUNT; i++) {
        const col = PYRO_COLUMNS[sparkData.colIndices[i]];
        const life = ((t * sparkData.speeds[i] + sparkData.offsets[i]) % 7.5) / 7.5;
        const height = life * (6.2 * col.heightScale);
        const swirl = life * 0.75;
        posAttr.setXYZ(
          i,
          col.pos[0] + Math.sin(t * 3.1 + i) * (0.28 + swirl * 0.55),
          col.pos[1] + 0.4 + height,
          col.pos[2] + Math.cos(t * 2.7 + i * 1.3) * (0.28 + swirl * 0.55)
        );
      }
      posAttr.needsUpdate = true;
    }
  });

  if (!active) return null;

  return (
    <group>
      {/* Restrained warm orange fire bounce light */}
      <pointLight
        ref={fireLightRef}
        position={[0, 7.5, 11.5]}
        color="#ff7a29"
        intensity={46}
        distance={32}
        decay={1.5}
      />

      {PYRO_COLUMNS.map((col, idx) => (
        <group key={idx} position={col.pos}>
          {/* Steel flame projector nozzle */}
          <mesh geometry={nozzleGeo} material={nozzleMat} position={[0, 0.14, 0]} />

          {/* 3 crossed vertical flame planes at 0°, 60°, 120° using NormalBlending */}
          <group
            ref={(el) => {
              flameRefs.current[idx] = el;
            }}
          >
            {CROSSED_ANGLES.map((angle, pIdx) => (
              <mesh
                key={pIdx}
                geometry={flameGeo}
                material={columnMaterials[idx]}
                rotation={[0, angle, 0]}
                renderOrder={12}
              />
            ))}
          </group>
        </group>
      ))}

      {/* Rising orange-gold ember sparks */}
      <points ref={sparksRef} geometry={sparkData.geo}>
        <pointsMaterial
          size={0.14}
          map={sparkTexture ?? undefined}
          transparent
          opacity={0.85}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          color="#ffb347"
          sizeAttenuation
        />
      </points>
    </group>
  );
}
