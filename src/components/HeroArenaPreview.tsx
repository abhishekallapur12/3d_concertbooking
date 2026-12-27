"use client";

import dynamic from "next/dynamic";
import { Suspense } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useRef } from "react";

const Canvas = dynamic(
  () => import("@react-three/fiber").then((m) => m.Canvas),
  { ssr: false }
);

function MiniArenaModel() {
  const groupRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.25) * 0.35;
    }
  });

  return (
    <group ref={groupRef} position={[0, -1, 0]}>
      {/* Bowl tiers */}
      {[
        { r: 5.5, y: 0.4, c: "#f59e0b" },
        { r: 7.4, y: 1.1, c: "#38bdf8" },
        { r: 9.4, y: 2.0, c: "#818cf8" },
        { r: 11.4, y: 3.1, c: "#c084fc" },
      ].map((tier, idx) => (
        <mesh
          key={idx}
          position={[0, tier.y, 1.5]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <torusGeometry args={[tier.r, 0.22, 8, 42, Math.PI * 1.15]} />
          <meshStandardMaterial
            color={tier.c}
            emissive={tier.c}
            emissiveIntensity={0.35}
            roughness={0.3}
          />
        </mesh>
      ))}

      {/* Main Stage */}
      <mesh position={[0, 0.35, -5.5]}>
        <boxGeometry args={[7, 0.6, 3.2]} />
        <meshStandardMaterial color="#1e2230" metalness={0.6} roughness={0.35} />
      </mesh>
      {/* Catwalk */}
      <mesh position={[0, 0.32, -2.1]}>
        <boxGeometry args={[1.2, 0.55, 3.6]} />
        <meshStandardMaterial color="#252b3d" metalness={0.6} roughness={0.3} />
      </mesh>
      {/* Stage LED Backdrop */}
      <mesh position={[0, 2.2, -6.9]}>
        <boxGeometry args={[5.8, 2.8, 0.2]} />
        <meshStandardMaterial
          color="#0b1120"
          emissive="#f59e0b"
          emissiveIntensity={0.45}
        />
      </mesh>
      {/* Light cones */}
      {[-1.6, 0, 1.6].map((x, i) => (
        <mesh key={i} position={[x, 2.6, -5.2]} rotation={[0.25, 0, 0]}>
          <coneGeometry args={[0.9, 4.2, 16, 1, true]} />
          <meshBasicMaterial
            color={i === 1 ? "#f59e0b" : "#38bdf8"}
            transparent
            opacity={0.14}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}

export function HeroArenaPreview() {
  return (
    <div className="relative h-[320px] w-full overflow-hidden rounded-3xl border border-white/10 bg-[#080a10] shadow-2xl sm:h-[380px]">
      <Suspense
        fallback={
          <div className="flex h-full items-center justify-center text-xs text-zinc-500">
            Loading 3D Preview...
          </div>
        }
      >
        <Canvas
          camera={{ position: [0, 8.5, 16], fov: 42 }}
          dpr={[1, 1.5]}
          className="h-full w-full"
        >
          <color attach="background" args={["#07090f"]} />
          <ambientLight intensity={0.6} />
          <pointLight position={[0, 8, -4]} intensity={40} color="#f59e0b" />
          <pointLight position={[6, 6, 8]} intensity={25} color="#38bdf8" />
          <MiniArenaModel />
        </Canvas>
      </Suspense>

      {/* Glass HUD Tag */}
      <div className="pointer-events-none absolute top-4 left-4 flex items-center gap-2 rounded-full border border-white/12 bg-black/60 px-3 py-1.5 text-[11px] text-zinc-200 backdrop-blur-md">
        <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
        <span>LIVE 3D SPATIAL ENGINE</span>
      </div>
      <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-2xl border border-white/10 bg-black/65 px-4 py-2.5 text-xs backdrop-blur-md">
        <div>
          <p className="font-semibold text-white">IMMERSIVE ARENA · LA</p>
          <p className="text-[11px] text-zinc-400">
            5 Interactive Tiers · 1,000+ Addressable 3D Seats
          </p>
        </div>
        <span className="rounded-lg bg-amber-400/15 px-2.5 py-1 font-mono text-[11px] font-semibold text-amber-300">
          60 FPS WebGL
        </span>
      </div>
    </div>
  );
}
