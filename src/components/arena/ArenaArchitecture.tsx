"use client";

import { useEffect, useMemo, useRef } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { CameraMode } from "@/types";
import {
  getArenaFloorTextures,
  getConcreteBowlTextures,
  getRoofPanelTextures,
} from "@/lib/proceduralTextures";

interface ArenaArchitectureProps {
  accentColor: string;
  cameraMode: CameraMode;
  liveShowActive?: boolean;
}

function SteppedBowlTier({
  startRadius,
  rowStepRadius,
  startY,
  rowStepY,
  rowCount,
  yBase,
  thetaLength,
  zScale = 1.015,
  concreteTex,
}: {
  startRadius: number;
  rowStepRadius: number;
  startY: number;
  rowStepY: number;
  rowCount: number;
  yBase: number;
  thetaLength: number;
  zScale?: number;
  concreteTex: ReturnType<typeof getConcreteBowlTextures>;
}) {
  const { latheGeo, cheekWallGeo, cheekRadius, cheekHeight, cheekY } = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    const innerR = startRadius - 0.75;
    pts.push(new THREE.Vector2(innerR, yBase));

    for (let i = 0; i < rowCount; i++) {
      const rFront = startRadius - 0.6 + i * rowStepRadius;
      const rBack = rFront + rowStepRadius;
      const y = startY + i * rowStepY - 0.01;
      pts.push(new THREE.Vector2(rFront, y));
      pts.push(new THREE.Vector2(rBack, y));
    }

    const outerR = startRadius - 0.6 + rowCount * rowStepRadius + 0.65;
    const topY = startY + (rowCount - 1) * rowStepY - 0.01;
    pts.push(new THREE.Vector2(outerR, topY));
    pts.push(new THREE.Vector2(outerR, yBase));
    pts.push(new THREE.Vector2(innerR, yBase));

    const startAngle = -thetaLength / 2;
    const geo = new THREE.LatheGeometry(pts, 64, startAngle, thetaLength);
    geo.computeVertexNormals();

    const radialDepth = outerR - innerR;
    const avgHeight = (topY + startY) * 0.5 - yBase;
    const cheek = new THREE.BoxGeometry(0.45, Math.max(0.5, avgHeight), radialDepth);

    return {
      latheGeo: geo,
      cheekWallGeo: cheek,
      cheekRadius: (innerR + outerR) * 0.5,
      cheekHeight: avgHeight,
      cheekY: yBase + avgHeight * 0.5,
    };
  }, [startRadius, rowStepRadius, startY, rowStepY, rowCount, yBase, thetaLength]);

  useEffect(() => {
    return () => {
      latheGeo.dispose();
      cheekWallGeo.dispose();
    };
  }, [latheGeo, cheekWallGeo]);

  const halfAngle = thetaLength / 2;

  return (
    <group position={[0, 0, -13]} scale={[1, 1, zScale]}>
      <mesh geometry={latheGeo} receiveShadow castShadow>
        <meshStandardMaterial
          map={concreteTex.map}
          bumpMap={concreteTex.bumpMap}
          roughnessMap={concreteTex.roughnessMap}
          bumpScale={0.02}
          roughness={0.78}
          metalness={0.1}
        />
      </mesh>
      {[-halfAngle, halfAngle].map((a, idx) => (
        <mesh
          key={`cheek-${idx}`}
          geometry={cheekWallGeo}
          position={[Math.sin(a) * cheekRadius, cheekY, Math.cos(a) * cheekRadius]}
          rotation={[0, a, 0]}
          receiveShadow
          castShadow
        >
          <meshStandardMaterial
            map={concreteTex.map}
            roughness={0.82}
            metalness={0.12}
          />
        </mesh>
      ))}
    </group>
  );
}

function RadialAisleStairsInstanced({
  tiers,
}: {
  tiers: {
    angles: number[];
    startRadius: number;
    rowStepRadius: number;
    startY: number;
    rowStepY: number;
    rowCount: number;
    zScale?: number;
  }[];
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const stepGeo = useMemo(() => new THREE.BoxGeometry(0.88, 0.035, 0.07), []);

  const steps = useMemo(() => {
    const list: { x: number; y: number; z: number; rotY: number }[] = [];
    for (const tier of tiers) {
      const zScale = tier.zScale ?? 1.015;
      for (const a of tier.angles) {
        for (let i = 0; i < tier.rowCount; i++) {
          for (let sub = 0; sub < 2; sub++) {
            const r = tier.startRadius - 0.5 + (i + sub * 0.5) * tier.rowStepRadius;
            const y = tier.startY + (i + sub * 0.5) * tier.rowStepY + 0.02;
            list.push({
              x: Math.sin(a) * r,
              y,
              z: -13 + Math.cos(a) * r * zScale,
              rotY: a,
            });
          }
        }
      }
    }
    return list;
  }, [tiers]);

  useEffect(() => () => stepGeo.dispose(), [stepGeo]);

  useEffect(() => {
    if (!meshRef.current) return;
    const dummy = new THREE.Object3D();
    steps.forEach((st, idx) => {
      dummy.position.set(st.x, st.y, st.z);
      dummy.rotation.set(0, st.rotY, 0);
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(idx, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  }, [steps]);

  return (
    <instancedMesh ref={meshRef} args={[stepGeo, undefined, steps.length]}>
      <meshStandardMaterial
        color="#f5d0fe"
        emissive="#d946ef"
        emissiveIntensity={0.45}
        roughness={0.45}
      />
    </instancedMesh>
  );
}

function ConcourseDeck({
  innerR,
  outerR,
  y,
  thickness,
  thetaLength,
  floorTex,
}: {
  innerR: number;
  outerR: number;
  y: number;
  thickness: number;
  thetaLength: number;
  floorTex: ReturnType<typeof getArenaFloorTextures>;
}) {
  const geo = useMemo(() => {
    const pts = [
      new THREE.Vector2(innerR, y - thickness),
      new THREE.Vector2(innerR, y),
      new THREE.Vector2(outerR, y),
      new THREE.Vector2(outerR, y - thickness),
      new THREE.Vector2(innerR, y - thickness),
    ];
    const g = new THREE.LatheGeometry(pts, 64, -thetaLength / 2, thetaLength);
    g.computeVertexNormals();
    return g;
  }, [innerR, outerR, y, thickness, thetaLength]);

  useEffect(() => () => geo.dispose(), [geo]);

  return (
    <mesh geometry={geo} position={[0, 0, -13]} scale={[1, 1, 1.015]} receiveShadow>
      <meshStandardMaterial
        map={floorTex.map}
        roughnessMap={floorTex.roughnessMap}
        roughness={0.68}
        metalness={0.14}
      />
    </mesh>
  );
}

function TierFasciaRing({
  radiusX,
  radiusZ,
  y,
  height,
  thetaLength,
  trimColor,
}: {
  radiusX: number;
  radiusZ: number;
  y: number;
  height: number;
  thetaLength: number;
  trimColor: string;
}) {
  const { wallGeo, trimGeo } = useMemo(() => {
    const startAngle = -thetaLength / 2;
    const wall = new THREE.CylinderGeometry(
      radiusX,
      radiusX,
      height,
      60,
      1,
      true,
      startAngle,
      thetaLength
    );
    const pts: THREE.Vector3[] = [];
    const segs = 48;
    for (let i = 0; i <= segs; i++) {
      const a = startAngle + (i / segs) * thetaLength;
      pts.push(
        new THREE.Vector3(
          Math.sin(a) * radiusX,
          y + height / 2,
          -13 + Math.cos(a) * radiusZ
        )
      );
    }
    const trim = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(pts),
      52,
      0.035,
      6,
      false
    );
    return { wallGeo: wall, trimGeo: trim };
  }, [radiusX, radiusZ, y, height, thetaLength]);

  useEffect(() => {
    return () => {
      wallGeo.dispose();
      trimGeo.dispose();
    };
  }, [wallGeo, trimGeo]);

  return (
    <group>
      <mesh
        geometry={wallGeo}
        position={[0, y, -13]}
        scale={[1, 1, radiusZ / radiusX]}
        receiveShadow
      >
        <meshStandardMaterial
          color="#242736"
          roughness={0.65}
          metalness={0.22}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh geometry={trimGeo}>
        <meshStandardMaterial
          color={trimColor}
          emissive={trimColor}
          emissiveIntensity={0.24}
          roughness={0.55}
        />
      </mesh>
    </group>
  );
}

export function ArenaArchitecture({
  accentColor,
  cameraMode,
  liveShowActive = false,
}: ArenaArchitectureProps) {
  const floorTex = useMemo(() => getArenaFloorTextures(), []);
  const concreteTex = useMemo(() => getConcreteBowlTextures(), []);
  const roofTex = useMemo(() => getRoofPanelTextures(), []);

  const trussGltf = useGLTF("/models/truss-bay.glb");
  const trussGeo = useMemo(() => {
    let found: THREE.BufferGeometry | null = null;
    trussGltf.scene.traverse((obj) => {
      if (!found && (obj as THREE.Mesh).isMesh) {
        found = (obj as THREE.Mesh).geometry;
      }
    });
    return found ?? new THREE.BoxGeometry(4, 0.65, 0.65);
  }, [trussGltf.scene]);

  // Upper balcony glass balustrade + satin aluminum rail
  const { railTopGeo, glassWallGeo, stanchionPositions } = useMemo(() => {
    const rX = 45.4;
    const rZ = 46.1;
    const maxA = 1.24;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 52; i++) {
      const a = -maxA + (i / 52) * maxA * 2;
      pts.push(new THREE.Vector3(Math.sin(a) * rX, 15.32, -13 + Math.cos(a) * rZ));
    }
    const rail = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(pts),
      56,
      0.048,
      10,
      false
    );
    const glass = new THREE.CylinderGeometry(
      rX,
      rX,
      0.72,
      52,
      1,
      true,
      -maxA,
      maxA * 2
    );

    const posts: [number, number, number][] = [];
    const postCount = 26;
    for (let i = 0; i <= postCount; i++) {
      const a = -maxA + (i / postCount) * maxA * 2;
      posts.push([Math.sin(a) * rX, 14.95, -13 + Math.cos(a) * rZ]);
    }
    return { railTopGeo: rail, glassWallGeo: glass, stanchionPositions: posts };
  }, []);

  // Soaring Corrugated Vaulted Stadium Dome Roof (matches reference photo's stadium roof!)
  const domeRoofGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(6, 43.5),
      new THREE.Vector2(22, 42.2),
      new THREE.Vector2(42, 37.8),
      new THREE.Vector2(58, 31.8),
      new THREE.Vector2(69.5, 26.8),
    ];
    const g = new THREE.LatheGeometry(pts, 64, 0, Math.PI * 2);
    g.computeVertexNormals();
    return g;
  }, []);

  // Curved Steel Lattice Arch Ribs spanning the dome (16 radial arches)
  const archTrussAngles = useMemo(
    () => Array.from({ length: 16 }, (_, i) => (i / 16) * Math.PI * 2),
    []
  );

  // Curved Steel Arch Geometry for roof space-frame ribs
  const archRibGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 26.8, 67.5),
      new THREE.Vector3(0, 32.8, 52.0),
      new THREE.Vector3(0, 38.2, 34.0),
      new THREE.Vector3(0, 41.8, 16.0),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.36, 6, false);
  }, []);

  useEffect(() => {
    return () => {
      railTopGeo.dispose();
      glassWallGeo.dispose();
      domeRoofGeo.dispose();
      archRibGeo.dispose();
    };
  }, [railTopGeo, glassWallGeo, domeRoofGeo, archRibGeo]);

  const radialIndices = useMemo(
    () => Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2),
    []
  );

  const upperPiers = useMemo(() => {
    const arr: [number, number, number, number][] = [];
    const count = 11;
    const maxA = 1.18;
    for (let i = 0; i <= count; i++) {
      const a = -maxA + (i / count) * maxA * 2;
      arr.push([Math.sin(a) * 48.5, 7.0, -13 + Math.cos(a) * 49.4, a]);
    }
    return arr;
  }, []);

  const vomitoryAngles = [-0.95, -0.38, 0.38, 0.95];

  return (
    <group>
      {/* Polished Concrete Arena Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -4]} receiveShadow>
        <circleGeometry args={[72, 72]} />
        <meshStandardMaterial
          map={floorTex.map}
          roughnessMap={floorTex.roughnessMap}
          bumpMap={floorTex.bumpMap}
          bumpScale={0.015}
          roughness={0.58}
          metalness={0.12}
        />
      </mesh>

      {/* Rich Acoustic Floor Carpet & VIP Center Aisle Runner */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, -10.0]} receiveShadow>
        <planeGeometry args={[25.5, 24]} />
        <meshStandardMaterial color="#181524" roughness={0.92} metalness={0.04} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, -10.0]} receiveShadow>
        <planeGeometry args={[6.2, 23]} />
        <meshStandardMaterial color="#3b162d" roughness={0.88} metalness={0.05} />
      </mesh>

      {/* Pit Steel Security Barricade */}
      <mesh position={[0, 0.55, 2.4]} castShadow receiveShadow>
        <boxGeometry args={[25, 1.05, 0.24]} />
        <meshStandardMaterial color="#242a36" metalness={0.75} roughness={0.34} />
      </mesh>

      {/* Illuminated Front-of-House (FOH) Sound & Lighting Tower (as in reference photo!) */}
      <group position={[0, 0, 5.4]}>
        <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.8, 1.5, 2.8]} />
          <meshStandardMaterial color="#1a1826" metalness={0.5} roughness={0.45} />
        </mesh>
        {/* FOH overhead truss lighting frame */}
        {[-2.6, 2.6].map((fx, i) => (
          <mesh key={`foh-post-${i}`} position={[fx, 2.4, 0]}>
            <boxGeometry args={[0.2, 2.0, 0.2]} />
            <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.3} />
          </mesh>
        ))}
        <mesh position={[0, 3.35, 0]}>
          <boxGeometry args={[5.6, 0.24, 0.35]} />
          <meshStandardMaterial
            color="#f5d0fe"
            emissive="#d946ef"
            emissiveIntensity={1.6}
          />
        </mesh>
        <mesh position={[0, 1.58, -0.3]} rotation={[-0.25, 0, 0]}>
          <boxGeometry args={[4.0, 0.22, 0.82]} />
          <meshStandardMaterial
            color="#0f172a"
            emissive="#e879f9"
            emissiveIntensity={0.65}
            roughness={0.2}
          />
        </mesh>
      </group>

      {/* Grounded Stepped Cast-Concrete Bowl Tiers matched to dense rows */}
      <SteppedBowlTier
        startRadius={16.8 * 1.14}
        rowStepRadius={1.1 * 1.04}
        startY={1.2}
        rowStepY={0.42}
        rowCount={7}
        yBase={0}
        thetaLength={1.22}
        zScale={0.88}
        concreteTex={concreteTex}
      />
      <SteppedBowlTier
        startRadius={24.6}
        rowStepRadius={1.16}
        startY={4.0}
        rowStepY={0.46}
        rowCount={8}
        yBase={0}
        thetaLength={2.52}
        concreteTex={concreteTex}
      />
      <SteppedBowlTier
        startRadius={35.5}
        rowStepRadius={1.16}
        startY={8.4}
        rowStepY={0.52}
        rowCount={9}
        yBase={0}
        thetaLength={2.68}
        concreteTex={concreteTex}
      />
      <SteppedBowlTier
        startRadius={46.5}
        rowStepRadius={1.14}
        startY={14.8}
        rowStepY={0.68}
        rowCount={8}
        yBase={12.8}
        thetaLength={2.54}
        concreteTex={concreteTex}
      />

      {/* Sloped Radial Aisle Stair Step Lights (Single InstancedMesh draw call) */}
      <RadialAisleStairsInstanced
        tiers={[
          {
            angles: [0],
            startRadius: 16.8 * 1.14,
            rowStepRadius: 1.1 * 1.04,
            startY: 1.2,
            rowStepY: 0.42,
            rowCount: 7,
            zScale: 0.88,
          },
          {
            angles: [0, -0.66, 0.66],
            startRadius: 24.6,
            rowStepRadius: 1.16,
            startY: 4.0,
            rowStepY: 0.46,
            rowCount: 8,
          },
          {
            angles: [0, -0.55, 0.55, -1.05, 1.05],
            startRadius: 35.5,
            rowStepRadius: 1.16,
            startY: 8.4,
            rowStepY: 0.52,
            rowCount: 9,
          },
          {
            angles: [0, -0.55, 0.55, -1.05, 1.05],
            startRadius: 46.5,
            rowStepRadius: 1.14,
            startY: 14.8,
            rowStepY: 0.68,
            rowCount: 8,
          },
        ]}
      />

      {/* Structural Concrete Support Piers beneath Upper Balcony */}
      {upperPiers.map(([px, py, pz, rot], idx) => (
        <mesh
          key={`pier-${idx}`}
          position={[px, py, pz]}
          rotation={[0, rot, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[1.35, 14.0, 2.2]} />
          <meshStandardMaterial
            map={concreteTex.map}
            roughness={0.8}
            metalness={0.12}
          />
        </mesh>
      ))}

      {/* Concourse Walkway Deck */}
      <ConcourseDeck
        innerR={33.4}
        outerR={35.2}
        y={7.7}
        thickness={0.45}
        thetaLength={2.64}
        floorTex={floorTex}
      />

      {/* Balcony Facia Walls & Subtle Magenta/Rose Cove Trim */}
      <TierFasciaRing
        radiusX={24.0}
        radiusZ={24.7}
        y={3.0}
        height={1.6}
        thetaLength={2.5}
        trimColor="#d946ef"
      />
      <TierFasciaRing
        radiusX={34.8}
        radiusZ={35.6}
        y={7.8}
        height={1.6}
        thetaLength={2.64}
        trimColor="#a855f7"
      />
      <TierFasciaRing
        radiusX={45.8}
        radiusZ={46.5}
        y={13.8}
        height={2.1}
        thetaLength={2.54}
        trimColor="#ec4899"
      />

      {/* VIP Side Wing Stepped Platforms (4 rows) */}
      {[-1, 1].map((side) => (
        <group key={`wing-${side}`}>
          {[0, 1, 2, 3].map((rIdx) => (
            <mesh
              key={rIdx}
              position={[side * (16.2 + rIdx * 1.15), (1.5 + rIdx * 0.46) / 2, -10.2]}
              receiveShadow
              castShadow
            >
              <boxGeometry args={[1.15, 1.5 + rIdx * 0.46, 12.8]} />
              <meshStandardMaterial
                map={concreteTex.map}
                bumpMap={concreteTex.bumpMap}
                roughness={0.78}
                metalness={0.12}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* Upper Balcony Glass Balustrade + Satin Aluminum Rail */}
      <mesh geometry={railTopGeo}>
        <meshStandardMaterial color="#94a3b8" metalness={0.62} roughness={0.44} />
      </mesh>
      {stanchionPositions.map((pos, idx) => (
        <mesh key={`stanchion-${idx}`} position={pos}>
          <cylinderGeometry args={[0.032, 0.036, 0.76, 8]} />
          <meshStandardMaterial color="#64748b" metalness={0.72} roughness={0.36} />
        </mesh>
      ))}
      <mesh geometry={glassWallGeo} position={[0, 14.95, -13]} scale={[1, 1, 46.1 / 45.4]}>
        <meshPhysicalMaterial
          color="#cbd5e1"
          transparent
          opacity={0.14}
          roughness={0.12}
          metalness={0.05}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Recessed Vomitory Entrance Portals */}
      {vomitoryAngles.map((a, idx) => (
        <group
          key={`vom-${idx}`}
          position={[Math.sin(a) * 35.2, 8.8, -13 + Math.cos(a) * 36.0]}
          rotation={[0, a, 0]}
        >
          <mesh>
            <boxGeometry args={[2.2, 2.2, 1.2]} />
            <meshStandardMaterial color="#0b0e14" roughness={0.85} />
          </mesh>
          <mesh position={[0, 1.05, 0.55]}>
            <boxGeometry args={[2.3, 0.08, 0.14]} />
            <meshStandardMaterial
              color="#f5d0fe"
              emissive={accentColor}
              emissiveIntensity={0.45}
            />
          </mesh>
        </group>
      ))}

      {/* Outer Stadium Shell Wall */}
      <mesh position={[0, 14.5, -5]} receiveShadow>
        <cylinderGeometry args={[69, 69, 29, 64, 1, true]} />
        <meshStandardMaterial
          map={concreteTex.map}
          bumpMap={concreteTex.bumpMap}
          color="#262235"
          side={THREE.BackSide}
          roughness={0.85}
          metalness={0.14}
        />
      </mesh>

      {/* Perimeter Columns & Uplight Wash Sconces */}
      {radialIndices.map((a, i) => {
        const colX = Math.sin(a) * 67.5;
        const colZ = -5 + Math.cos(a) * 67.5;
        return (
          <group key={`struct-${i}`}>
            <mesh position={[colX, 14.5, colZ]}>
              <boxGeometry args={[1.1, 29, 1.1]} />
              <meshStandardMaterial color="#252236" metalness={0.65} roughness={0.45} />
            </mesh>
            <mesh position={[Math.sin(a) * 66.8, 22.5, -5 + Math.cos(a) * 66.8]}>
              <boxGeometry args={[0.5, 4.2, 0.5]} />
              <meshStandardMaterial
                color={i % 2 === 0 ? "#d946ef" : "#a855f7"}
                emissive={i % 2 === 0 ? "#d946ef" : "#a855f7"}
                emissiveIntensity={0.55}
                roughness={0.3}
              />
            </mesh>
          </group>
        );
      })}

      {/* ==================== CORRUGATED STADIUM ROOF DOME & STEEL SPACE-FRAME TRUSSES ==================== */}
      {cameraMode !== "top-down" && (
        <group position={[0, 0, -5]}>
          {/* Corrugated Acoustic Stadium Roof Deck (lit magenta/violet from below!) */}
          <mesh geometry={domeRoofGeo}>
            <meshStandardMaterial
              map={roofTex.map}
              bumpMap={roofTex.bumpMap}
              roughnessMap={roofTex.roughnessMap}
              bumpScale={0.04}
              color="#4a3763"
              metalness={0.48}
              roughness={0.52}
              side={THREE.DoubleSide}
            />
          </mesh>

          {/* 16 Curved Radial Steel Space-Frame Arch Trusses */}
          {archTrussAngles.map((ang, i) => (
            <group key={`arch-${i}`} rotation={[0, ang, 0]}>
              <mesh geometry={archRibGeo}>
                <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.32} />
              </mesh>
              {/* Lattice truss segments suspended slightly under roof curve */}
              {[0, 1, 2, 3].map((segIdx) => {
                const r = 56 - segIdx * 11;
                const y = 29.2 + segIdx * 3.1;
                return (
                  <mesh
                    key={`arch-truss-${segIdx}`}
                    geometry={trussGeo}
                    position={[0, y, r]}
                    rotation={[0.28, Math.PI / 2, 0]}
                    scale={[2.6, 1.15, 1.15]}
                  >
                    <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.32} />
                  </mesh>
                );
              })}
            </group>
          ))}

          {/* Concentric Steel Space-Frame Ring Trusses */}
          {[
            { r: 54, y: 29.2 },
            { r: 40, y: 34.4 },
            { r: 24, y: 39.2 },
          ].map((ring, idx) => (
            <mesh
              key={`roof-ring-${idx}`}
              position={[0, ring.y, 0]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <torusGeometry args={[ring.r, 0.42, 8, 64]} />
              <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.32} />
            </mesh>
          ))}

          {/* Warm golden-amber crown light when Live Show is ON, magenta wash before */}
          <pointLight
            position={[0, 26, 8]}
            intensity={liveShowActive ? 140 : 175}
            distance={95}
            decay={1.0}
            color={liveShowActive ? "#f59e0b" : "#d946ef"}
          />
        </group>
      )}
    </group>
  );
}
