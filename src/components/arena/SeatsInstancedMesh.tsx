"use client";

import { useEffect, useMemo, useRef } from "react";
import { ThreeEvent, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { CameraMode, Seat } from "@/types";
import { CATEGORY_COLORS } from "@/lib/venueGenerator";
import { getSeatFabricTextures } from "@/lib/proceduralTextures";

interface SeatsInstancedMeshProps {
  seats: Seat[];
  selectedSeatIds: string[];
  hoveredSeatId: string | null;
  cameraMode: CameraMode;
  previewSeatId: string | null;
  onHoverSeat: (seat: Seat | null, clientX?: number, clientY?: number) => void;
  onSelectSeat: (seat: Seat) => void;
}

function extractGeometryByName(
  scene: THREE.Object3D,
  name: string,
  fallback: THREE.BufferGeometry
): THREE.BufferGeometry {
  let found: THREE.BufferGeometry | null = null;
  scene.traverse((obj) => {
    if (!found && (obj as THREE.Mesh).isMesh && obj.name === name) {
      found = (obj as THREE.Mesh).geometry;
    }
  });
  return found ?? fallback;
}

export function SeatsInstancedMesh({
  seats,
  selectedSeatIds,
  hoveredSeatId,
  cameraMode,
  previewSeatId,
  onHoverSeat,
  onSelectSeat,
}: SeatsInstancedMeshProps) {
  const bowlCushionRef = useRef<THREE.InstancedMesh>(null);
  const bowlFrameRef = useRef<THREE.InstancedMesh>(null);
  const bowlHitboxRef = useRef<THREE.InstancedMesh>(null);

  const floorCushionRef = useRef<THREE.InstancedMesh>(null);
  const floorFrameRef = useRef<THREE.InstancedMesh>(null);
  const floorHitboxRef = useRef<THREE.InstancedMesh>(null);

  const pointerDownRef = useRef<{ x: number; y: number } | null>(null);

  const selectedSet = useMemo(() => new Set(selectedSeatIds), [selectedSeatIds]);
  const fabricTex = useMemo(() => getSeatFabricTextures(), []);

  const seatGltf = useGLTF("/models/arena-seat.glb");
  const podGltf = useGLTF("/models/floor-pod.glb");

  const { bowlCushionGeo, bowlFrameGeo, floorCushionGeo, floorFrameGeo } =
    useMemo(() => {
      const fb = new THREE.BoxGeometry(0.5, 0.5, 0.5);
      return {
        bowlCushionGeo: extractGeometryByName(seatGltf.scene, "SeatCushion", fb),
        bowlFrameGeo: extractGeometryByName(seatGltf.scene, "SeatFrame", fb),
        floorCushionGeo: extractGeometryByName(podGltf.scene, "FloorCushion", fb),
        floorFrameGeo: extractGeometryByName(podGltf.scene, "FloorFrame", fb),
      };
    }, [seatGltf.scene, podGltf.scene]);

  // Precision 0.78m x 1.1m x 0.92m hitbox matching dense stadium row spacing
  const hitboxGeo = useMemo(() => {
    const geo = new THREE.BoxGeometry(0.78, 1.1, 0.92);
    geo.translate(0, 0.55, 0);
    return geo;
  }, []);

  useEffect(() => () => hitboxGeo.dispose(), [hitboxGeo]);

  const { bowlSeats, floorSeats, bowlIndexMap, floorIndexMap } = useMemo(() => {
    const bowl: Seat[] = [];
    const floor: Seat[] = [];
    const bMap = new Map<string, number>();
    const fMap = new Map<string, number>();
    for (const s of seats) {
      if (s.category === "floor") {
        fMap.set(s.id, floor.length);
        floor.push(s);
      } else {
        bMap.set(s.id, bowl.length);
        bowl.push(s);
      }
    }
    return {
      bowlSeats: bowl,
      floorSeats: floor,
      bowlIndexMap: bMap,
      floorIndexMap: fMap,
    };
  }, [seats]);

  const activeHoverRef = useRef<{ id: string | null; lift: number }>({
    id: null,
    lift: 0,
  });
  const prevHoverIdRef = useRef<string | null>(null);
  const dummyObjRef = useRef(new THREE.Object3D());

  // Sync base matrices for cushion, frame, and hitbox meshes
  useEffect(() => {
    const dummy = dummyObjRef.current;
    const isFp = cameraMode === "first-person";

    const syncList = (
      list: Seat[],
      cushionMesh: THREE.InstancedMesh | null,
      frameMesh: THREE.InstancedMesh | null,
      hitboxMesh: THREE.InstancedMesh | null
    ) => {
      if (!cushionMesh && !frameMesh && !hitboxMesh) return;
      list.forEach((seat, idx) => {
        const hideSelf = isFp && seat.id === previewSeatId;
        dummy.position.set(seat.position[0], seat.position[1], seat.position[2]);
        dummy.rotation.set(0, seat.rotationY, 0);
        dummy.scale.setScalar(hideSelf ? 0.0001 : 1);
        dummy.updateMatrix();
        cushionMesh?.setMatrixAt(idx, dummy.matrix);
        frameMesh?.setMatrixAt(idx, dummy.matrix);
        hitboxMesh?.setMatrixAt(idx, dummy.matrix);
      });
      if (cushionMesh) {
        cushionMesh.instanceMatrix.needsUpdate = true;
        cushionMesh.computeBoundingSphere();
      }
      if (frameMesh) {
        frameMesh.instanceMatrix.needsUpdate = true;
        frameMesh.computeBoundingSphere();
      }
      if (hitboxMesh) {
        hitboxMesh.instanceMatrix.needsUpdate = true;
        hitboxMesh.computeBoundingSphere();
      }
    };

    syncList(
      bowlSeats,
      bowlCushionRef.current,
      bowlFrameRef.current,
      bowlHitboxRef.current
    );
    syncList(
      floorSeats,
      floorCushionRef.current,
      floorFrameRef.current,
      floorHitboxRef.current
    );
  }, [bowlSeats, floorSeats, cameraMode, previewSeatId]);

  useEffect(() => {
    const color = new THREE.Color();
    const applyColors = (mesh: THREE.InstancedMesh | null, list: Seat[]) => {
      if (!mesh) return;
      const hadInstanceColor = Boolean(mesh.instanceColor);
      list.forEach((seat, idx) => {
        const isSelected = selectedSet.has(seat.id);
        const isHovered = hoveredSeatId === seat.id;

        if (isSelected) {
          color.set("#F3E7CE");
        } else if (isHovered && seat.status === "available") {
          color.set("#E9C46A");
        } else if (seat.status === "sold") {
          color.set("#252935");
        } else if (seat.status === "reserved") {
          color.set("#9E623C");
        } else if (seat.status === "unavailable") {
          color.set("#181B24");
        } else {
          color.set(CATEGORY_COLORS[seat.category]);
        }
        mesh.setColorAt(idx, color);
      });
      if (mesh.instanceColor) {
        mesh.instanceColor.needsUpdate = true;
        if (!hadInstanceColor && !Array.isArray(mesh.material)) {
          mesh.material.needsUpdate = true;
        }
      }
    };

    applyColors(bowlCushionRef.current, bowlSeats);
    applyColors(floorCushionRef.current, floorSeats);
  }, [bowlSeats, floorSeats, selectedSet, hoveredSeatId]);

  const hoverRingRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const dummy = dummyObjRef.current;

    if (hoverRingRef.current) {
      const s = 1 + Math.sin(clock.getElapsedTime() * 5.0) * 0.06;
      hoverRingRef.current.scale.set(s, s, 1);
    }

    if (cameraMode === "first-person") return;

    const updatePair = (id: string, liftAmt: number, scaleAmt: number) => {
      const bIdx = bowlIndexMap.get(id);
      if (bIdx !== undefined) {
        const s = bowlSeats[bIdx];
        dummy.position.set(s.position[0], s.position[1] + liftAmt, s.position[2]);
        dummy.rotation.set(0, s.rotationY, 0);
        dummy.scale.setScalar(scaleAmt);
        dummy.updateMatrix();
        if (bowlCushionRef.current) {
          bowlCushionRef.current.setMatrixAt(bIdx, dummy.matrix);
          bowlCushionRef.current.instanceMatrix.needsUpdate = true;
        }
        if (bowlFrameRef.current) {
          bowlFrameRef.current.setMatrixAt(bIdx, dummy.matrix);
          bowlFrameRef.current.instanceMatrix.needsUpdate = true;
        }
        return;
      }
      const fIdx = floorIndexMap.get(id);
      if (fIdx !== undefined) {
        const s = floorSeats[fIdx];
        dummy.position.set(s.position[0], s.position[1] + liftAmt, s.position[2]);
        dummy.rotation.set(0, s.rotationY, 0);
        dummy.scale.setScalar(scaleAmt);
        dummy.updateMatrix();
        if (floorCushionRef.current) {
          floorCushionRef.current.setMatrixAt(fIdx, dummy.matrix);
          floorCushionRef.current.instanceMatrix.needsUpdate = true;
        }
        if (floorFrameRef.current) {
          floorFrameRef.current.setMatrixAt(fIdx, dummy.matrix);
          floorFrameRef.current.instanceMatrix.needsUpdate = true;
        }
      }
    };

    if (prevHoverIdRef.current && prevHoverIdRef.current !== hoveredSeatId) {
      updatePair(prevHoverIdRef.current, 0, 1);
      activeHoverRef.current = { id: hoveredSeatId, lift: 0 };
      prevHoverIdRef.current = hoveredSeatId;
    }

    if (hoveredSeatId) {
      if (prevHoverIdRef.current !== hoveredSeatId) {
        activeHoverRef.current = { id: hoveredSeatId, lift: 0 };
        prevHoverIdRef.current = hoveredSeatId;
      }
      activeHoverRef.current.lift = THREE.MathUtils.lerp(
        activeHoverRef.current.lift,
        1,
        1 - Math.exp(-15 * dt)
      );
      const lift = activeHoverRef.current.lift;
      updatePair(hoveredSeatId, lift * 0.2, 1 + lift * 0.09);
    }
  });

  const hoveredSeat = useMemo(
    () =>
      hoveredSeatId ? seats.find((s) => s.id === hoveredSeatId) ?? null : null,
    [hoveredSeatId, seats]
  );

  const selectedSeatObjects = useMemo(
    () => seats.filter((s) => selectedSet.has(s.id)),
    [seats, selectedSet]
  );

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    pointerDownRef.current = { x: e.clientX, y: e.clientY };
  };

  const makeHitboxHandlers = (list: Seat[]) => ({
    onPointerDown: handlePointerDown,
    onPointerMove: (e: ThreeEvent<PointerEvent>) => {
      if (cameraMode === "first-person") return;
      e.stopPropagation();
      if (e.instanceId === undefined) return;
      const seat = list[e.instanceId];
      if (!seat) return;
      document.body.style.cursor =
        seat.status === "available" || selectedSet.has(seat.id)
          ? "pointer"
          : "not-allowed";
      onHoverSeat(seat, e.clientX, e.clientY);
    },
    onPointerOut: () => {
      document.body.style.cursor = "auto";
      onHoverSeat(null);
    },
    onClick: (e: ThreeEvent<MouseEvent>) => {
      if (cameraMode === "first-person") return;
      e.stopPropagation();
      if (pointerDownRef.current) {
        const dx = e.clientX - pointerDownRef.current.x;
        const dy = e.clientY - pointerDownRef.current.y;
        // Generous 10px tolerance so quick clicks never drop on slight mouse motion
        if (Math.hypot(dx, dy) > 10) return;
      }
      if (e.instanceId === undefined) return;
      const seat = list[e.instanceId];
      if (seat) onSelectSeat(seat);
    },
  });

  const bowlHitHandlers = makeHitboxHandlers(bowlSeats);
  const floorHitHandlers = makeHitboxHandlers(floorSeats);

  return (
    <group>
      {/* Visual Bowl Auditorium Seats (no heavy triangle raycasting on these!) */}
      {bowlSeats.length > 0 && (
        <>
          <instancedMesh
            ref={bowlCushionRef}
            args={[bowlCushionGeo, undefined, bowlSeats.length]}
          >
            <meshStandardMaterial
              bumpMap={fabricTex.bumpMap}
              roughnessMap={fabricTex.roughnessMap}
              bumpScale={0.015}
              roughness={0.62}
              metalness={0.12}
              envMapIntensity={1.15}
            />
          </instancedMesh>
          <instancedMesh
            ref={bowlFrameRef}
            args={[bowlFrameGeo, undefined, bowlSeats.length]}
          >
            <meshStandardMaterial
              color="#1c212b"
              roughness={0.44}
              metalness={0.72}
            />
          </instancedMesh>
          {/* Fast, Generous Invisible Hitbox InstancedMesh for Instant Distant Clicking */}
          <instancedMesh
            ref={bowlHitboxRef}
            args={[hitboxGeo, undefined, bowlSeats.length]}
            {...bowlHitHandlers}
          >
            <meshBasicMaterial
              depthWrite={false}
              colorWrite={false}
            />
          </instancedMesh>
        </>
      )}

      {/* Visual Floor Orchestra Chairs + Fast Hitboxes */}
      {floorSeats.length > 0 && (
        <>
          <instancedMesh
            ref={floorCushionRef}
            args={[floorCushionGeo, undefined, floorSeats.length]}
          >
            <meshStandardMaterial
              bumpMap={fabricTex.bumpMap}
              roughnessMap={fabricTex.roughnessMap}
              bumpScale={0.012}
              roughness={0.64}
              metalness={0.12}
              envMapIntensity={1.1}
            />
          </instancedMesh>
          <instancedMesh
            ref={floorFrameRef}
            args={[floorFrameGeo, undefined, floorSeats.length]}
          >
            <meshStandardMaterial
              color="#252b38"
              roughness={0.38}
              metalness={0.78}
            />
          </instancedMesh>
          <instancedMesh
            ref={floorHitboxRef}
            args={[hitboxGeo, undefined, floorSeats.length]}
            {...floorHitHandlers}
          >
            <meshBasicMaterial
              depthWrite={false}
              colorWrite={false}
            />
          </instancedMesh>
        </>
      )}

      {/* Hover Precision Ring */}
      {hoveredSeat && cameraMode !== "first-person" && (
        <mesh
          ref={hoverRingRef}
          position={[
            hoveredSeat.position[0],
            hoveredSeat.position[1] + 0.05,
            hoveredSeat.position[2],
          ]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[0.48, 0.6, 28]} />
          <meshBasicMaterial color="#e9c46a" transparent opacity={0.9} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Selected Seat Floor Halo */}
      {cameraMode !== "first-person" &&
        selectedSeatObjects.map((seat) => (
          <mesh
            key={`sel-ring-${seat.id}`}
            position={[seat.position[0], seat.position[1] + 0.055, seat.position[2]]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <ringGeometry args={[0.5, 0.66, 32]} />
            <meshBasicMaterial color="#f5e6c4" side={THREE.DoubleSide} />
          </mesh>
        ))}
    </group>
  );
}
