"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { CameraMode } from "@/types";
import { getStageDeckTextures } from "@/lib/proceduralTextures";
import { StagePerformers } from "./StagePerformers";
import { StagePyrotechnics } from "./StagePyrotechnics";

interface ConcertStageProps {
  eventTitle: string;
  artistName: string;
  accentColor: string;
  cameraMode: CameraMode;
  liveShowActive?: boolean;
}

/**
 * High-contrast Cinema Concert LED Video Wall Shader (vivid indigo/violet/magenta/gold).
 */
function useCinemaLedMaterial(
  eventTitle: string,
  artistName: string,
  accentColor: string
) {
  const labelTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, 1024, 512);
      ctx.textAlign = "center";

      ctx.fillStyle = "rgba(226, 232, 240, 0.85)";
      ctx.font = "600 18px sans-serif";
      ctx.fillText("LIVE WORLD TOUR  •  IMMERSIVE ARENA", 512, 152);

      ctx.shadowColor = "rgba(0,0,0,0.95)";
      ctx.shadowBlur = 24;
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 44px sans-serif";
      ctx.fillText(eventTitle.slice(0, 28), 512, 232);

      ctx.fillStyle = accentColor;
      ctx.font = "700 26px sans-serif";
      ctx.fillText(artistName.slice(0, 34), 512, 288);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }, [eventTitle, artistName, accentColor]);

  const shaderMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uAccent: { value: new THREE.Color(accentColor) },
        uLabelTex: { value: labelTexture },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uAccent;
        uniform sampler2D uLabelTex;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash(i);
          float b = hash(i + vec2(1.0, 0.0));
          float c = hash(i + vec2(0.0, 1.0));
          float d = hash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        void main() {
          vec2 uv = vUv;
          vec3 bg = mix(vec3(0.03, 0.02, 0.10), vec3(0.08, 0.04, 0.20), uv.y);

          float n1 = noise(vec2(uv.x * 3.8 + uTime * 0.12, uv.y * 2.6 - uTime * 0.06));
          float n2 = noise(vec2(uv.x * 8.0 - uTime * 0.08, uv.y * 5.0));
          float haze = smoothstep(0.22, 0.86, n1 * 0.65 + n2 * 0.35);

          vec2 p = (uv - vec2(0.5, 0.52)) * vec2(1.35, 1.0);
          float coreGlow = exp(-dot(p, p) * 3.2);
          vec3 col = bg
            + vec3(0.14, 0.42, 0.95) * haze * 0.62
            + vec3(0.58, 0.18, 0.78) * (1.0 - uv.y) * haze * 0.55
            + uAccent * coreGlow * 0.45;

          vec2 tile = abs(fract(uv * vec2(16.0, 8.0)) - 0.5);
          float seam = smoothstep(0.475, 0.495, max(tile.x, tile.y));
          col *= (1.0 - seam * 0.45);

          vec4 txt = texture2D(uLabelTex, uv);
          col = mix(col, txt.rgb * 1.15, txt.a * 0.98);

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }, [accentColor, labelTexture]);

  useEffect(() => {
    return () => {
      labelTexture.dispose();
      shaderMaterial.dispose();
    };
  }, [labelTexture, shaderMaterial]);

  useFrame(({ clock }) => {
    shaderMaterial.uniforms.uTime.value = clock.getElapsedTime();
  });

  return shaderMaterial;
}

/**
 * Photorealistic Fresnel Volumetric Concert Beam Shader (sharp core, silky hazy fade).
 */
function createVolumetricBeamMaterial(colorHex: string, opacity = 0.28) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec2 vUv;
      void main() {
        vec3 viewDir = normalize(vViewPos);
        float fresnel = pow(abs(dot(normalize(vNormal), viewDir)), 1.9);
        float verticalFade = smoothstep(0.0, 0.62, vUv.y) * smoothstep(1.0, 0.90, vUv.y);
        float alpha = fresnel * verticalFade * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

export function ConcertStage({
  eventTitle,
  artistName,
  accentColor,
  cameraMode,
  liveShowActive = false,
}: ConcertStageProps) {
  const screenMat = useCinemaLedMaterial(eventTitle, artistName, accentColor);
  const deckTex = useMemo(() => getStageDeckTextures(), []);

  const isFp = cameraMode === "first-person";
  const beamScale = isFp ? 0.48 : 1.0;

  const beamMatWhiteBlue = useMemo(
    () => createVolumetricBeamMaterial("#dbeafe", 0.075 * beamScale),
    [beamScale]
  );
  const beamMatCobalt = useMemo(
    () => createVolumetricBeamMaterial("#60a5fa", 0.07 * beamScale),
    [beamScale]
  );
  const beamMatViolet = useMemo(
    () => createVolumetricBeamMaterial("#a855f7", 0.065 * beamScale),
    [beamScale]
  );
  const beamMatAmber = useMemo(
    () => createVolumetricBeamMaterial(accentColor, 0.065 * beamScale),
    [accentColor, beamScale]
  );

  useEffect(() => {
    return () => {
      beamMatWhiteBlue.dispose();
      beamMatCobalt.dispose();
      beamMatViolet.dispose();
      beamMatAmber.dispose();
    };
  }, [beamMatWhiteBlue, beamMatCobalt, beamMatViolet, beamMatAmber]);

  const speakerGltf = useGLTF("/models/speaker-array.glb");
  const trussGltf = useGLTF("/models/truss-bay.glb");
  const stageRigGltf = useGLTF("/models/stage-rig.glb");

  const speakerLeft = useMemo(() => speakerGltf.scene.clone(), [speakerGltf.scene]);
  const speakerRight = useMemo(() => speakerGltf.scene.clone(), [speakerGltf.scene]);
  const haloSpeakerA = useMemo(() => speakerGltf.scene.clone(), [speakerGltf.scene]);
  const haloSpeakerB = useMemo(() => speakerGltf.scene.clone(), [speakerGltf.scene]);
  const stageRig = useMemo(() => stageRigGltf.scene.clone(), [stageRigGltf.scene]);

  const trussGeo = useMemo(() => {
    let found: THREE.BufferGeometry | null = null;
    trussGltf.scene.traverse((obj) => {
      if (!found && (obj as THREE.Mesh).isMesh) {
        found = (obj as THREE.Mesh).geometry;
      }
    });
    return found ?? new THREE.BoxGeometry(4, 0.65, 0.65);
  }, [trussGltf.scene]);

  const movingHeadsRef = useRef<THREE.Group>(null);
  const haloBeamsRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (movingHeadsRef.current) {
      movingHeadsRef.current.children.forEach((head, idx) => {
        head.rotation.z = Math.sin(t * 0.45 + idx * 0.95) * 0.22;
        head.rotation.x = Math.cos(t * 0.35 + idx * 0.7) * 0.12 - 0.18;
      });
    }
    if (haloBeamsRef.current) {
      haloBeamsRef.current.rotation.y = Math.sin(t * 0.18) * 0.12;
    }
  });

  const frontTrussOffsets = [-12, -8, -4, 0, 4, 8, 12];
  const towerSegments = [2.0, 6.0, 10.0, 14.0];

  // Radial overhead lighting truss arms fanning across the upper arena (like reference photo!)
  const overheadTrussArms = [
    { angle: -0.9, radius: 18, tilt: 0.08 },
    { angle: -0.35, radius: 19, tilt: 0.06 },
    { angle: 0.35, radius: 19, tilt: 0.06 },
    { angle: 0.9, radius: 18, tilt: 0.08 },
    { angle: 2.35, radius: 18, tilt: 0.08 },
    { angle: -2.35, radius: 18, tilt: 0.08 },
  ];

  // Vertical glowing LED bars wrapping the circular B-stage skirt (signature look from photo!)
  const bStageLedRibs = useMemo(
    () => Array.from({ length: 36 }, (_, i) => (i / 36) * Math.PI * 2),
    []
  );

  return (
    <group position={[0, 0, -27]}>
      {/* Main Concert Stage Subframe & Deck */}
      <mesh position={[0, 0.98, 0]} castShadow receiveShadow>
        <boxGeometry args={[34, 1.96, 13]} />
        <meshStandardMaterial color="#12141c" roughness={0.62} metalness={0.38} />
      </mesh>
      <mesh position={[0, 2.0, 0.15]} receiveShadow>
        <boxGeometry args={[33.2, 0.08, 12.4]} />
        <meshStandardMaterial
          map={deckTex.map}
          roughnessMap={deckTex.roughnessMap}
          bumpMap={deckTex.bumpMap}
          bumpScale={0.015}
          roughness={0.48}
          metalness={0.32}
        />
      </mesh>

      {/* HDR Stage Lip Light Bar */}
      <mesh position={[0, 2.01, 6.45]}>
        <boxGeometry args={[33.2, 0.07, 0.09]} />
        <meshStandardMaterial
          color="#e0f2fe"
          emissive="#60a5fa"
          emissiveIntensity={2.0}
        />
      </mesh>

      {/* Under-Stage Subwoofers */}
      {[-11, -7.5, -4, 4, 7.5, 11].map((sx, idx) => (
        <mesh key={`sub-${idx}`} position={[sx, 0.48, 6.7]} castShadow receiveShadow>
          <boxGeometry args={[1.6, 0.92, 0.9]} />
          <meshStandardMaterial color="#0f1117" roughness={0.75} metalness={0.2} />
        </mesh>
      ))}

      {/* Side Wings & Access Stairs */}
      {[-1, 1].map((side) => (
        <group key={`stage-wing-${side}`}>
          <mesh position={[side * 19.2, 0.9, -0.5]} castShadow receiveShadow>
            <boxGeometry args={[5.2, 1.8, 10.5]} />
            <meshStandardMaterial color="#12151e" roughness={0.65} metalness={0.3} />
          </mesh>
          <mesh position={[side * 17.5, 6.8, -4.6]} rotation={[0, -side * 0.22, 0]} castShadow>
            <boxGeometry args={[6.4, 11.2, 0.35]} />
            <meshStandardMaterial color="#0d1017" roughness={0.88} metalness={0.1} />
          </mesh>
          {[0, 1, 2, 3, 4].map((stepIdx) => (
            <mesh
              key={`step-${stepIdx}`}
              position={[side * 18.2, 0.2 + stepIdx * 0.36, 5.1 + (4 - stepIdx) * 0.42]}
              receiveShadow
            >
              <boxGeometry args={[1.6, 0.32, 0.44]} />
              <meshStandardMaterial color="#1d222e" roughness={0.6} metalness={0.45} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Backstage Wall & Structural Rear Steel Bracing */}
      <mesh position={[0, 6.8, -6.2]} castShadow receiveShadow>
        <boxGeometry args={[36, 12.2, 0.45]} />
        <meshStandardMaterial color="#141822" roughness={0.8} metalness={0.22} />
      </mesh>
      {[-14, -7, 0, 7, 14].map((rx, i) => (
        <mesh key={`rear-brace-${i}`} position={[rx, 6.8, -6.8]} castShadow>
          <boxGeometry args={[0.45, 12.0, 0.85]} />
          <meshStandardMaterial color="#2b3344" metalness={0.8} roughness={0.35} />
        </mesh>
      ))}

      {/* Thrust Catwalk */}
      <mesh position={[0, 0.92, 12.2]} castShadow receiveShadow>
        <boxGeometry args={[4.0, 1.84, 12.2]} />
        <meshStandardMaterial
          map={deckTex.map}
          roughnessMap={deckTex.roughnessMap}
          bumpMap={deckTex.bumpMap}
          bumpScale={0.015}
          roughness={0.46}
          metalness={0.34}
        />
      </mesh>
      {[-1.98, 1.98].map((xPos, i) => (
        <mesh key={`cw-trim-${i}`} position={[xPos, 1.85, 12.2]}>
          <boxGeometry args={[0.06, 0.05, 12.2]} />
          <meshStandardMaterial
            color="#e0f2fe"
            emissive="#60a5fa"
            emissiveIntensity={1.8}
          />
        </mesh>
      ))}
      {liveShowActive && (
        <mesh position={[0, 1.855, 12.2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.1, 12.0]} />
          <meshStandardMaterial
            color="#f8fafc"
            emissive="#dbeafe"
            emissiveIntensity={0.85}
            roughness={0.3}
          />
        </mesh>
      )}

      {/* ==================== HERO CIRCULAR B-STAGE (z = +19.2 -> world z = -7.8) ==================== */}
      <group position={[0, 0, 19.2]}>
        <mesh position={[0, 0.92, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[4.5, 4.7, 1.84, 48]} />
          <meshStandardMaterial color="#161b26" roughness={0.42} metalness={0.55} />
        </mesh>
        {/* Crisp Lit Inner Performance Disc (non-blinding) */}
        <mesh position={[0, 1.86, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[3.4, 48]} />
          <meshStandardMaterial
            color="#d8dee9"
            emissive="#94a3b8"
            emissiveIntensity={0.14}
            roughness={0.45}
          />
        </mesh>
        {/* Glowing Cyan/White Perimeter Ring */}
        <mesh position={[0, 1.86, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[4.28, 4.5, 48]} />
          <meshStandardMaterial
            color="#e0f2fe"
            emissive="#38bdf8"
            emissiveIntensity={1.15}
          />
        </mesh>
        {/* Vertical LED Skirt Bars around B-Stage */}
        {bStageLedRibs.map((a, idx) => (
          <mesh
            key={`skirt-${idx}`}
            position={[Math.sin(a) * 4.58, 0.92, Math.cos(a) * 4.58]}
            rotation={[0, a, 0]}
          >
            <boxGeometry args={[0.16, 1.32, 0.08]} />
            <meshStandardMaterial
              color="#bae6fd"
              emissive={idx % 2 === 0 ? "#38bdf8" : "#a78bfa"}
              emissiveIntensity={1.05}
            />
          </mesh>
        ))}
        {/* Balanced Spotlight Pool onto Circular B-Stage */}
        <pointLight position={[0, 6.2, 0]} intensity={52} distance={22} color="#f8fafc" />
      </group>

      {/* ==================== SUSPENDED CIRCULAR JUMBOTRON HALO & OVERHEAD TRUSSES ==================== */}
      {cameraMode !== "top-down" && (
        <group position={[0, 19.2, 19.2]}>
          {/* Circular Truss Halo Ring */}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[7.4, 0.28, 10, 48]} />
            <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.45, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[7.4, 0.08, 8, 48]} />
            <meshStandardMaterial
              color="#e0f2fe"
              emissive="#38bdf8"
              emissiveIntensity={1.1}
            />
          </mesh>

          {/* 4 Curved/Angled Suspended Jumbotron Video Screens */}
          {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((ang, idx) => (
            <group
              key={`jscreen-${idx}`}
              position={[Math.sin(ang) * 7.2, -2.1, Math.cos(ang) * 7.2]}
              rotation={[0.08, ang, 0]}
            >
              <mesh material={screenMat}>
                <planeGeometry args={[6.8, 3.6]} />
              </mesh>
              <mesh position={[0, 0, -0.14]}>
                <boxGeometry args={[7.1, 3.85, 0.22]} />
                <meshStandardMaterial color="#0f121a" metalness={0.8} roughness={0.35} />
              </mesh>
            </group>
          ))}

          {/* Hanging Center PA Line-Array Clusters beneath Jumbotron */}
          <primitive
            object={haloSpeakerA}
            position={[-3.2, -4.4, 0]}
            rotation={[0, -Math.PI / 2, 0]}
            scale={[0.85, 0.85, 0.85]}
          />
          <primitive
            object={haloSpeakerB}
            position={[3.2, -4.4, 0]}
            rotation={[0, Math.PI / 2, 0]}
            scale={[0.85, 0.85, 0.85]}
          />

          {/* Clean Crisp Volumetric Spotlight Cones from Halo (never blinding) */}
          <group ref={haloBeamsRef}>
            {Array.from({ length: 8 }, (_, i) => {
              const a = (i / 8) * Math.PI * 2;
              return (
                <group
                  key={`hbeam-${i}`}
                  position={[Math.sin(a) * 6.8, -0.4, Math.cos(a) * 6.8]}
                  rotation={[Math.cos(a) * 0.22, 0, -Math.sin(a) * 0.22]}
                >
                  <mesh position={[0, -0.2, 0]}>
                    <sphereGeometry args={[0.18, 10, 10]} />
                    <meshBasicMaterial color="#e0f2fe" />
                  </mesh>
                  <mesh
                    position={[0, -8.5, 0]}
                    material={i % 2 === 0 ? beamMatWhiteBlue : beamMatViolet}
                  >
                    <cylinderGeometry args={[0.14, 1.45, 17.0, 20, 1, true]} />
                  </mesh>
                </group>
              );
            })}
          </group>

          {/* 6 Radial Overhead Truss Catwalk Booms with Crisp Concert Light Fans */}
          {overheadTrussArms.map((arm, idx) => (
            <group
              key={`arm-${idx}`}
              position={[
                Math.sin(arm.angle) * arm.radius,
                4.2,
                Math.cos(arm.angle) * arm.radius,
              ]}
              rotation={[0, arm.angle, 0]}
            >
              {[-4, 0, 4].map((offset) => (
                <mesh
                  key={`arm-bay-${offset}`}
                  geometry={trussGeo}
                  position={[0, 0, offset]}
                  rotation={[0, Math.PI / 2, 0]}
                >
                  <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.3} />
                </mesh>
              ))}
              {[-4.2, -1.4, 1.4, 4.2].map((fz, fi) => (
                <group
                  key={`fan-${fi}`}
                  position={[0, -0.4, fz]}
                  rotation={[arm.tilt, 0, (idx % 2 === 0 ? 1 : -1) * 0.24]}
                >
                  <mesh>
                    <sphereGeometry args={[0.18, 10, 10]} />
                    <meshBasicMaterial color="#e0f2fe" />
                  </mesh>
                  <mesh
                    position={[0, -10.5, 0]}
                    material={fi % 2 === 0 ? beamMatWhiteBlue : beamMatCobalt}
                  >
                    <cylinderGeometry args={[0.14, 1.8, 21, 20, 1, true]} />
                  </mesh>
                </group>
              ))}
            </group>
          ))}
        </group>
      )}

      {/* Drummer Riser */}
      <mesh position={[0, 2.35, -1.2]} castShadow receiveShadow>
        <boxGeometry args={[8.2, 0.7, 4.8]} />
        <meshStandardMaterial
          map={deckTex.map}
          roughnessMap={deckTex.roughnessMap}
          roughness={0.52}
          metalness={0.35}
        />
      </mesh>

      {/* Pro Stage Backline Equipment */}
      <primitive object={stageRig} position={[0, 2.0, 0]} scale={[1.08, 1.08, 1.08]} />

      {/* Live Human Bandstars & B-Stage Star Dancer when Live Show is ON */}
      <StagePerformers active={liveShowActive} />

      {/* Stage-Lip & B-Stage Pyrotechnic Fire Jets when Live Show is ON */}
      <StagePyrotechnics active={liveShowActive} />

      {/* Main Stage LED Video Wall & Side IMAG Screens */}
      <mesh position={[0, 7.4, -5.3]} material={screenMat}>
        <planeGeometry args={[24.6, 10.4]} />
      </mesh>
      <mesh position={[0, 7.4, -5.52]} castShadow>
        <boxGeometry args={[25.4, 11.1, 0.36]} />
        <meshStandardMaterial color="#0b0d13" metalness={0.82} roughness={0.35} />
      </mesh>

      {[-1, 1].map((side) => (
        <group
          key={`imag-${side}`}
          position={[side * 17.8, 7.5, -2.0]}
          rotation={[0, -side * 0.38, 0]}
        >
          <mesh material={screenMat}>
            <planeGeometry args={[9.2, 5.8]} />
          </mesh>
          <mesh position={[0, 0, -0.18]} castShadow>
            <boxGeometry args={[9.7, 6.25, 0.28]} />
            <meshStandardMaterial color="#0b0d13" metalness={0.82} roughness={0.35} />
          </mesh>
        </group>
      ))}

      {/* Main Stage PA Line-Array Stacks */}
      <primitive
        object={speakerLeft}
        position={[-13.8, 10.8, 3.6]}
        rotation={[0, 0.18, 0]}
        scale={[1.15, 1.15, 1.15]}
      />
      <primitive
        object={speakerRight}
        position={[13.8, 10.8, 3.6]}
        rotation={[0, -0.18, 0]}
        scale={[1.15, 1.15, 1.15]}
      />

      {/* Steel Lattice Stage Trusses & 4 Corner Lighting Towers */}
      {frontTrussOffsets.map((tx) => (
        <mesh
          key={`truss-front-${tx}`}
          geometry={trussGeo}
          position={[tx, 14.8, 5.2]}
          castShadow
        >
          <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.32} />
        </mesh>
      ))}
      {frontTrussOffsets.map((tx) => (
        <mesh
          key={`truss-back-${tx}`}
          geometry={trussGeo}
          position={[tx, 15.2, -1.6]}
          castShadow
        >
          <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.32} />
        </mesh>
      ))}

      {[-15.2, 15.2].map((tx) =>
        [-1.6, 5.2].map((tz) =>
          towerSegments.map((ty) => (
            <mesh
              key={`tower-${tx}-${tz}-${ty}`}
              geometry={trussGeo}
              position={[tx, ty, tz]}
              rotation={[0, 0, Math.PI / 2]}
              castShadow
            >
              <meshStandardMaterial color="#3b4659" metalness={0.82} roughness={0.35} />
            </mesh>
          ))
        )
      )}

      {/* Main Stage Moving-Head Spotlights */}
      <group ref={movingHeadsRef} position={[0, 14.3, 5.2]}>
        {[-10.5, -7, -3.5, 0, 3.5, 7, 10.5].map((bx, i) => (
          <group key={`mhead-${i}`} position={[bx, 0, 0]}>
            <mesh position={[0, -0.25, 0]}>
              <cylinderGeometry args={[0.24, 0.28, 0.48, 14]} />
              <meshStandardMaterial color="#181d26" metalness={0.85} roughness={0.28} />
            </mesh>
            <mesh position={[0, -0.5, 0]}>
              <sphereGeometry args={[0.22, 12, 12]} />
              <meshBasicMaterial color={i % 2 === 0 ? "#ffffff" : "#93c5fd"} />
            </mesh>
            <mesh
              position={[0, -6.8, 0]}
              material={
                i % 3 === 0
                  ? beamMatWhiteBlue
                  : i % 3 === 1
                    ? beamMatCobalt
                    : beamMatAmber
              }
            >
              <cylinderGeometry args={[0.14, 1.65, 13.4, 24, 1, true]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Live Show Diagonal Sky-Blue Searchlights Shooting Outward & Upward (as in reference photo!) */}
      {liveShowActive && cameraMode !== "top-down" && (
        <group>
          {[
            { pos: [-16, 8, -2], rotZ: 0.56, rotX: 0.14 },
            { pos: [-12, 9, -3], rotZ: 0.42, rotX: 0.18 },
            { pos: [16, 8, -2], rotZ: -0.56, rotX: 0.14 },
            { pos: [12, 9, -3], rotZ: -0.42, rotX: 0.18 },
            { pos: [-3.5, 5, -4], rotZ: 0.22, rotX: 0.22 },
            { pos: [0, 5, -4], rotZ: 0, rotX: 0.24 },
            { pos: [3.5, 5, -4], rotZ: -0.22, rotX: 0.22 },
          ].map((beam, idx) => (
            <group
              key={`skybeam-${idx}`}
              position={beam.pos as [number, number, number]}
              rotation={[beam.rotX, 0, beam.rotZ]}
            >
              <mesh position={[0, 14, 0]} material={idx % 2 === 0 ? beamMatCobalt : beamMatWhiteBlue}>
                <cylinderGeometry args={[1.9, 0.22, 28, 18, 1, true]} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* Stage Wash Light (consolidated for 60 FPS shader speed) */}
      <pointLight position={[0, 11.0, 5]} intensity={liveShowActive ? 175 : 145} distance={54} color="#f8fafc" />
    </group>
  );
}
