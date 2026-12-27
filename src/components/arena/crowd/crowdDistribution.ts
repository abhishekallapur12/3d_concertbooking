import type { CameraMode, Seat } from "@/types";
import {
  CROWD_AVATAR_CATALOG,
  CROWD_DENSITY_CONFIG,
  deterministicRand,
  type CrowdAnimationState,
  type CrowdAvatarDef,
  type CrowdDensityPreset,
} from "./crowdCatalog";

export interface CrowdPersonSpec {
  id: string;
  seatId?: string;
  isSeated: boolean;
  isFloorArea: boolean;
  avatar: CrowdAvatarDef;
  x: number;
  y: number;
  z: number;
  rotY: number;
  scaleY: number;
  scaleXZ: number;
  animState: CrowdAnimationState;
  phase: number;
  speedMultiplier: number;
  hasPhoneProp: boolean;
  activationOrder: number; // 0..1 for staged concert activation
}

function pickSeatedAnimState(
  r: number,
  standingRate: number,
  isFloor: boolean
): { state: CrowdAnimationState; isSeated: boolean } {
  const effectiveStandRate = isFloor ? Math.min(0.76, standingRate * 1.4) : standingRate;
  if (r < effectiveStandRate) {
    const sub = r / Math.max(0.01, effectiveStandRate);
    if (sub < 0.48) return { state: "dancing", isSeated: false };
    if (sub < 0.78) return { state: "cheering", isSeated: false };
    if (sub < 0.92) return { state: "clapping", isSeated: false };
    return { state: "phone-recording", isSeated: false };
  }
  const sSub = (r - effectiveStandRate) / Math.max(0.01, 1 - effectiveStandRate);
  if (sSub < 0.45) return { state: "dancing", isSeated: true };
  if (sSub < 0.72) return { state: "clapping", isSeated: true };
  if (sSub < 0.9) return { state: "singing", isSeated: true };
  return { state: "phone-recording", isSeated: true };
}

function pickPitAnimState(r: number): CrowdAnimationState {
  if (r < 0.44) return "dancing";
  if (r < 0.72) return "cheering";
  if (r < 0.86) return "clapping";
  if (r < 0.94) return "singing";
  return "phone-recording";
}

/**
 * Generates deterministic seated and general-admission floor audience specs
 * strictly grounded on venue coordinates with collision-free spacing.
 */
export function buildCrowdDistribution({
  seats,
  selectedSeatIds,
  previewSeatId,
  cameraMode,
  densityPreset,
}: {
  seats: Seat[];
  selectedSeatIds: string[];
  previewSeatId: string | null;
  cameraMode: CameraMode;
  densityPreset: CrowdDensityPreset;
}): {
  seatedCrowd: CrowdPersonSpec[];
  pitCrowd: CrowdPersonSpec[];
  allCrowd: CrowdPersonSpec[];
} {
  const cfg = CROWD_DENSITY_CONFIG[densityPreset];
  const selectedSet = new Set(selectedSeatIds);
  const previewSeat =
    cameraMode === "first-person" && previewSeatId
      ? seats.find((s) => s.id === previewSeatId) ?? null
      : null;

  const seatedCrowd: CrowdPersonSpec[] = [];

  for (let i = 0; i < seats.length; i++) {
    const seat = seats[i];
    if (selectedSet.has(seat.id)) continue;
    if (previewSeat && previewSeat.id === seat.id) continue;

    // Keep immediate clearance around First-Person preview camera and keep row-in-front fans seated
    let forceSeatedForPreview = false;
    if (previewSeat) {
      const dx = seat.position[0] - previewSeat.position[0];
      const dz = seat.position[2] - previewSeat.position[2];
      const distSq = dx * dx + dz * dz;
      if (distSq < 1.15 * 1.15) continue;
      if (distSq < 3.4 * 3.4) forceSeatedForPreview = true;
    }

    // VIP & Floor stay slightly denser than upper nosebleed rows
    const tierBoost =
      seat.category === "vip" || seat.category === "floor"
        ? 0.08
        : seat.category === "upper"
          ? -0.06
          : 0;
    const fillChance = Math.max(0.18, Math.min(0.95, cfg.seatFillRate + tierBoost));
    if (deterministicRand(i * 1.73 + 11) > fillChance) continue;

    const avatarIdx = Math.floor(
      deterministicRand(i * 3.91 + 7) * CROWD_AVATAR_CATALOG.length
    );
    const avatar = CROWD_AVATAR_CATALOG[avatarIdx];

    const animPick = forceSeatedForPreview
      ? {
          state: deterministicRand(i * 5.47 + 23) < 0.65 ? ("dancing" as const) : ("clapping" as const),
          isSeated: true,
        }
      : pickSeatedAnimState(
          deterministicRand(i * 5.47 + 23),
          cfg.standingInSeatRate,
          seat.category === "floor"
        );

    // Slight forward nudge (+0.04m along facing axis) keeps seated pelvis centered on chair pan
    const dirX = Math.sin(seat.rotationY);
    const dirZ = Math.cos(seat.rotationY);
    const forwardNudge = animPick.isSeated ? 0.04 : 0.14;
    const yawJitter = (deterministicRand(i * 7.13 + 3) - 0.5) * 0.18;

    const scaleY = avatar.heightScale * (0.95 + deterministicRand(i * 9.31) * 0.1);
    const scaleXZ = 0.96 + deterministicRand(i * 11.7) * 0.09;

    seatedCrowd.push({
      id: `seat-fan-${seat.id}`,
      seatId: seat.id,
      isSeated: animPick.isSeated,
      isFloorArea: seat.category === "floor",
      avatar,
      x: seat.position[0] + dirX * forwardNudge,
      y: seat.position[1],
      z: seat.position[2] + dirZ * forwardNudge,
      rotY: seat.rotationY + yawJitter,
      scaleY,
      scaleXZ,
      animState: animPick.state,
      phase: deterministicRand(i * 13.7) * Math.PI * 2,
      speedMultiplier: 0.88 + deterministicRand(i * 17.3) * 0.24,
      hasPhoneProp: animPick.state === "phone-recording",
      activationOrder: deterministicRand(i * 19.9),
    });
  }

  // General Admission Pit Crowd (outside floor chairs & stage decks)
  const floorSeats = seats.filter((s) => s.category === "floor");
  const isClearOfChairs = (x: number, z: number) => {
    for (let i = 0; i < floorSeats.length; i++) {
      const dx = x - floorSeats[i].position[0];
      const dz = z - floorSeats[i].position[2];
      if (dx * dx + dz * dz < 0.94 * 0.94) return false;
    }
    return true;
  };

  const isClearOfStage = (x: number, z: number) => {
    if (z < -21.0) return false;
    if (z <= -11.4 && Math.abs(x) <= 2.25) return false;
    if (Math.hypot(x, z + 7.8) < 4.7) return false;
    return true;
  };

  const rawCandidates: { x: number; z: number }[] = [];

  // 1. Left & Right standing pit flanks
  for (const side of [-1, 1]) {
    for (let row = 0; row < 20; row++) {
      const z = -20.2 + row * 1.1;
      for (let col = 0; col < 3; col++) {
        const jx = (deterministicRand(row * 13 + col * 7 + side * 31) - 0.5) * 0.42;
        const jz = (deterministicRand(row * 19 + col * 11 + side * 17) - 0.5) * 0.36;
        rawCandidates.push({
          x: side * (12.35 + col * 1.18) + jx,
          z: z + jz,
        });
      }
    }
  }

  // 2. Front stage rail apron
  for (let col = 0; col < 24; col++) {
    rawCandidates.push({
      x: -11.2 + col * 0.97 + (deterministicRand(col * 41) - 0.5) * 0.24,
      z: -20.3 + (deterministicRand(col * 53) - 0.5) * 0.46,
    });
  }

  // 3. Catwalk side rails
  for (const side of [-1, 1]) {
    for (let row = 0; row < 9; row++) {
      rawCandidates.push({
        x: side * (2.52 + deterministicRand(row * 67 + side * 9) * 0.32),
        z: -19.2 + row * 0.92,
      });
    }
  }

  // 4. B-Stage front ring (clustered friends around B-stage perimeter)
  for (let k = 0; k < 28; k++) {
    const ang = (k / 28) * Math.PI * 2;
    const r = 4.92 + deterministicRand(k * 71) * 0.48;
    rawCandidates.push({
      x: Math.cos(ang) * r,
      z: -7.8 + Math.sin(ang) * r,
    });
  }

  // 5. Rear GA pit promenade behind FL row
  for (let row = 0; row < 2; row++) {
    const z = 0.5 + row * 1.05;
    for (let col = 0; col < 24; col++) {
      rawCandidates.push({
        x: -11.8 + col * 1.02 + (deterministicRand(row * 83 + col * 29) - 0.5) * 0.34,
        z: z + (deterministicRand(col * 97 + row) - 0.5) * 0.26,
      });
    }
  }

  const pitCrowd: CrowdPersonSpec[] = [];
  let seedIdx = 4000;
  for (const c of rawCandidates) {
    seedIdx++;
    if (pitCrowd.length >= cfg.pitMaxCount) break;
    if (!isClearOfStage(c.x, c.z) || !isClearOfChairs(c.x, c.z)) continue;

    // Enforce comfortable personal spacing among pit fans
    let overlapsPeer = false;
    for (let p = 0; p < pitCrowd.length; p++) {
      const dx = c.x - pitCrowd[p].x;
      const dz = c.z - pitCrowd[p].z;
      if (dx * dx + dz * dz < 0.72 * 0.72) {
        overlapsPeer = true;
        break;
      }
    }
    if (overlapsPeer) continue;

    if (previewSeat) {
      const dx = c.x - previewSeat.position[0];
      const dz = c.z - previewSeat.position[2];
      if (dx * dx + dz * dz < 0.9 * 0.9) continue;
    }

    const avatarIdx = Math.floor(
      deterministicRand(seedIdx * 3.17) * CROWD_AVATAR_CATALOG.length
    );
    const avatar = CROWD_AVATAR_CATALOG[avatarIdx];

    const nearBStage = c.z > -10.8 && Math.hypot(c.x, c.z + 7.8) < 9.5;
    const targetZ = nearBStage ? -7.8 : -24.5;
    const faceYaw = Math.atan2(-c.x, targetZ - c.z);
    const yawJitter = (deterministicRand(seedIdx * 4.3) - 0.5) * 0.26;

    const animState = pickPitAnimState(deterministicRand(seedIdx * 7.9));
    pitCrowd.push({
      id: `pit-fan-${seedIdx}`,
      isSeated: false,
      isFloorArea: true,
      avatar,
      x: c.x,
      y: 0,
      z: c.z,
      rotY: faceYaw + yawJitter,
      scaleY: avatar.heightScale * (0.95 + deterministicRand(seedIdx * 11.1) * 0.1),
      scaleXZ: 0.96 + deterministicRand(seedIdx * 13.3) * 0.09,
      animState,
      phase: deterministicRand(seedIdx * 15.7) * Math.PI * 2,
      speedMultiplier: 0.88 + deterministicRand(seedIdx * 17.9) * 0.25,
      hasPhoneProp: animState === "phone-recording",
      activationOrder: deterministicRand(seedIdx * 21.3),
    });
  }

  return {
    seatedCrowd,
    pitCrowd,
    allCrowd: [...pitCrowd, ...seatedCrowd],
  };
}
