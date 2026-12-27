import type {
  Seat,
  SeatCategoryId,
  SeatingSection,
  SeatViewMetrics,
} from "@/types";

/**
 * Shared 3D Arena Constants (in meters)
 * Stage sits along the -Z end of the arena; audience faces -Z.
 */
export const STAGE_CENTER: [number, number, number] = [0, 2.0, -27];
export const STAGE_FOCUS_TARGET: [number, number, number] = [0, 4.4, -27];

export const CATEGORY_COLORS: Record<SeatCategoryId, string> = {
  floor: "#2B9E78",    // Rich Emerald Velvet
  vip: "#D99B38",      // Warm Gold Upholstery
  premium: "#3B82D6",  // Royal Sapphire
  standard: "#6366C4", // Rich Indigo
  upper: "#9B65D4",    // Amethyst Plum
};

export const CATEGORY_LABELS: Record<SeatCategoryId, string> = {
  floor: "Floor / Pit",
  vip: "VIP Lounge",
  premium: "Premium Bowl",
  standard: "Standard Bowl",
  upper: "Upper Balcony",
};

/**
 * Deterministic PRNG so initial sold/reserved pattern is realistic and consistent.
 */
function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function getDefaultSections(
  baseMultiplier = 1
): SeatingSection[] {
  const p = (val: number) => Math.round((val * baseMultiplier) / 5) * 5;
  return [
    {
      id: "floor",
      name: "GA Floor & Catwalk Pit",
      shortName: "FLOOR",
      category: "floor",
      price: p(240),
      color: CATEGORY_COLORS.floor,
      description:
        "Standing-level acoustic pods flanking the thrust catwalk. Feel the sub-bass and immediate artist proximity.",
      elevationLabel: "Ground Level (0.0m)",
      focusPosition: [0, 9.5, 9],
      focusTarget: [0, 1.2, -13],
    },
    {
      id: "vip",
      name: "VIP Front & Club",
      shortName: "VIP",
      category: "vip",
      price: p(360),
      color: CATEGORY_COLORS.vip,
      description:
        "Front-center and stage-flank tiered lounge seating with direct unobstructed sightlines and extra legroom.",
      elevationLabel: "Lower Tier (1.2m – 3.5m)",
      focusPosition: [0, 10.5, 22],
      focusTarget: [0, 2.2, 4],
    },
    {
      id: "premium",
      name: "Premium Lower Bowl",
      shortName: "PREMIUM",
      category: "premium",
      price: p(210),
      color: CATEGORY_COLORS.premium,
      description:
        "Balanced acoustic sweet spot wrapping the lower amphitheater with sweeping stage & IMAG screen views.",
      elevationLabel: "Mid-Low Tier (4.0m – 7.4m)",
      focusPosition: [-15, 14.5, 26],
      focusTarget: [-2, 4.8, 12],
    },
    {
      id: "standard",
      name: "Standard Mid Tier",
      shortName: "STANDARD",
      category: "standard",
      price: p(135),
      color: CATEGORY_COLORS.standard,
      description:
        "Elevated curved bowl offering full-arena light show framing and clear sightlines across the entire rig.",
      elevationLabel: "Mid Bowl (8.4m – 12.6m)",
      focusPosition: [16, 19.5, 34],
      focusTarget: [2, 9.5, 22],
    },
    {
      id: "upper",
      name: "Upper Level Panorama",
      shortName: "UPPER",
      category: "upper",
      price: p(85),
      color: CATEGORY_COLORS.upper,
      description:
        "Steeply raked upper balcony with unobstructed overhead views of the stage production and arena light beams.",
      elevationLabel: "Upper Balcony (14.6m – 20.2m)",
      focusPosition: [0, 27, 45],
      focusTarget: [0, 16, 33],
    },
  ];
}

/**
 * Generates ~950 individually addressable 3D seats with realistic arena geometry,
 * aisles, stairways, tiered elevation, and stage-facing orientation.
 */
export function generateArenaSeats(
  eventId: string,
  sections: SeatingSection[],
  seedOffset = 1
): Seat[] {
  const rand = seededRandom(1337 + seedOffset * 97);
  const seats: Seat[] = [];
  const sectionMap = new Map(sections.map((s) => [s.id, s]));

  const pickStatus = (sellBias: number): Seat["status"] => {
    const r = rand();
    if (r < sellBias) return "sold";
    if (r < sellBias + 0.05) return "reserved";
    if (r < sellBias + 0.07) return "unavailable";
    return "available";
  };

  const angleToStage = (x: number, z: number) =>
    Math.atan2(STAGE_CENTER[0] - x, STAGE_CENTER[2] - z);

  // ---------------------------------------------------------------------------
  // 1. FLOOR ORCHESTRA SEATING BLOCKS (Dense realistic rows flanking catwalk)
  // ---------------------------------------------------------------------------
  const floorSec = sectionMap.get("floor")!;
  const floorRows = [
    "FA", "FB", "FC", "FD", "FE", "FF", "FG", "FH", "FI", "FJ", "FK", "FL",
  ];
  floorRows.forEach((rowLabel, rIdx) => {
    const z = -19.0 + rIdx * 1.65;
    // Leave catwalk & circular B-stage clearance (B-stage center z = -7.8, r = 4.7)
    const distToBStage = Math.abs(z - -7.8);
    const xCols: number[] = [];
    for (let x = -11.5; x <= 11.5; x += 0.96) {
      const rx = Number(x.toFixed(2));
      // Leave walking aisles at x = ±6.2 and center catwalk/B-stage clearance
      if (Math.abs(Math.abs(rx) - 6.2) < 0.55) continue;
      if (z <= -11.5 && Math.abs(rx) <= 2.9) continue;
      if (distToBStage <= 5.2 && Math.hypot(rx, z - -7.8) <= 5.6) continue;
      xCols.push(rx);
    }
    let seatNum = 1;
    xCols.forEach((x) => {
      const id = `${eventId}-floor-${rowLabel}-${seatNum}`;
      seats.push({
        id,
        eventId,
        sectionId: floorSec.id,
        sectionName: floorSec.name,
        category: "floor",
        row: rowLabel,
        number: seatNum,
        label: `FL-${rowLabel}-${seatNum}`,
        price: floorSec.price,
        status: pickStatus(0.32),
        position: [x, 0.04, Number(z.toFixed(2))],
        rotationY: angleToStage(x, z),
        eyeOffsetY: 1.45,
      });
      seatNum++;
    });
  });

  // ---------------------------------------------------------------------------
  // 2. VIP FRONT BOWL + STAGE-SIDE VIP WINGS (Dense 7 rows)
  // ---------------------------------------------------------------------------
  const vipSec = sectionMap.get("vip")!;
  const vipRows = ["VA", "VB", "VC", "VD", "VE", "VF", "VG"];
  vipRows.forEach((rowLabel, rIdx) => {
    const radius = 16.8 + rIdx * 1.1;
    const y = 1.2 + rIdx * 0.42;
    const centerZ = -13;
    const arcSpan = 0.58;
    const count = 36;
    let seatNum = 1;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1) - 0.5;
      if (Math.abs(t) < 0.025 || Math.abs(Math.abs(t) - 0.28) < 0.02) continue;
      const theta = t * arcSpan * 2;
      const x = Math.sin(theta) * radius * 1.14;
      const z = centerZ + Math.cos(theta) * radius;
      seats.push({
        id: `${eventId}-vip-${rowLabel}-${seatNum}`,
        eventId,
        sectionId: vipSec.id,
        sectionName: vipSec.name,
        category: "vip",
        row: rowLabel,
        number: seatNum,
        label: `VIP-${rowLabel}-${seatNum}`,
        price: vipSec.price,
        status: pickStatus(0.45),
        position: [Number(x.toFixed(2)), Number(y.toFixed(2)), Number(z.toFixed(2))],
        rotationY: angleToStage(x, z),
        eyeOffsetY: 1.15,
      });
      seatNum++;
    }
  });

  // Left & Right VIP Side Clubs (4 dense rows x 12 seats)
  [-1, 1].forEach((side) => {
    const wingLabel = side < 0 ? "VL" : "VR";
    for (let rIdx = 0; rIdx < 4; rIdx++) {
      const rowLabel = `${wingLabel}${rIdx + 1}`;
      const x = side * (16.2 + rIdx * 1.15);
      const y = 1.5 + rIdx * 0.46;
      for (let sIdx = 0; sIdx < 12; sIdx++) {
        if (sIdx === 5) continue; // mid-wing aisle
        const z = -16.0 + sIdx * 1.05;
        const seatNum = sIdx + 1;
        seats.push({
          id: `${eventId}-vip-${rowLabel}-${seatNum}`,
          eventId,
          sectionId: vipSec.id,
          sectionName: vipSec.name,
          category: "vip",
          row: rowLabel,
          number: seatNum,
          label: `VIP-${rowLabel}-${seatNum}`,
          price: vipSec.price,
          status: pickStatus(0.38),
          position: [Number(x.toFixed(2)), Number(y.toFixed(2)), Number(z.toFixed(2))],
          rotationY: angleToStage(x, z),
          eyeOffsetY: 1.15,
        });
      }
    }
  });

  // ---------------------------------------------------------------------------
  // 3. PREMIUM LOWER BOWL (Dense 8 rows in curved blocks)
  // ---------------------------------------------------------------------------
  const premSec = sectionMap.get("premium")!;
  const premRows = ["PA", "PB", "PC", "PD", "PE", "PF", "PG", "PH"];
  premRows.forEach((rowLabel, rIdx) => {
    const radiusX = 24.6 + rIdx * 1.16;
    const radiusZ = 25.3 + rIdx * 1.16;
    const y = 4.0 + rIdx * 0.46;
    const centerZ = -13;
    const maxAngle = 1.24;
    const count = 68;
    let seatNum = 1;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1) - 0.5;
      if (Math.abs(t) < 0.018 || Math.abs(Math.abs(t) - 0.27) < 0.018) continue;
      const theta = t * maxAngle * 2;
      const x = Math.sin(theta) * radiusX;
      const z = centerZ + Math.cos(theta) * radiusZ;
      seats.push({
        id: `${eventId}-premium-${rowLabel}-${seatNum}`,
        eventId,
        sectionId: premSec.id,
        sectionName: premSec.name,
        category: "premium",
        row: rowLabel,
        number: seatNum,
        label: `PRM-${rowLabel}-${seatNum}`,
        price: premSec.price,
        status: pickStatus(0.34),
        position: [Number(x.toFixed(2)), Number(y.toFixed(2)), Number(z.toFixed(2))],
        rotationY: angleToStage(x, z),
        eyeOffsetY: 1.15,
      });
      seatNum++;
    }
  });

  // ---------------------------------------------------------------------------
  // 4. STANDARD MID BOWL (Dense 9 rows separated by radial aisles)
  // ---------------------------------------------------------------------------
  const stdSec = sectionMap.get("standard")!;
  const stdRows = ["SA", "SB", "SC", "SD", "SE", "SF", "SG", "SH", "SI"];
  stdRows.forEach((rowLabel, rIdx) => {
    const radiusX = 35.5 + rIdx * 1.16;
    const radiusZ = 36.2 + rIdx * 1.16;
    const y = 8.4 + rIdx * 0.52;
    const centerZ = -13;
    const maxAngle = 1.32;
    const count = 94;
    let seatNum = 1;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1) - 0.5;
      if (
        Math.abs(t) < 0.015 ||
        Math.abs(Math.abs(t) - 0.21) < 0.014 ||
        Math.abs(Math.abs(t) - 0.4) < 0.014
      ) {
        continue;
      }
      const theta = t * maxAngle * 2;
      const x = Math.sin(theta) * radiusX;
      const z = centerZ + Math.cos(theta) * radiusZ;
      seats.push({
        id: `${eventId}-standard-${rowLabel}-${seatNum}`,
        eventId,
        sectionId: stdSec.id,
        sectionName: stdSec.name,
        category: "standard",
        row: rowLabel,
        number: seatNum,
        label: `STD-${rowLabel}-${seatNum}`,
        price: stdSec.price,
        status: pickStatus(0.28),
        position: [Number(x.toFixed(2)), Number(y.toFixed(2)), Number(z.toFixed(2))],
        rotationY: angleToStage(x, z),
        eyeOffsetY: 1.15,
      });
      seatNum++;
    }
  });

  // ---------------------------------------------------------------------------
  // 5. UPPER LEVEL BALCONY (Dense 8 rows in steeply raked ring)
  // ---------------------------------------------------------------------------
  const uppSec = sectionMap.get("upper")!;
  const uppRows = ["UA", "UB", "UC", "UD", "UE", "UF", "UG", "UH"];
  uppRows.forEach((rowLabel, rIdx) => {
    const radiusX = 46.5 + rIdx * 1.14;
    const radiusZ = 47.2 + rIdx * 1.14;
    const y = 14.8 + rIdx * 0.68;
    const centerZ = -13;
    const maxAngle = 1.25;
    const count = 106;
    let seatNum = 1;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1) - 0.5;
      if (
        Math.abs(t) < 0.015 ||
        Math.abs(Math.abs(t) - 0.22) < 0.014 ||
        Math.abs(Math.abs(t) - 0.42) < 0.014
      ) {
        continue;
      }
      const theta = t * maxAngle * 2;
      const x = Math.sin(theta) * radiusX;
      const z = centerZ + Math.cos(theta) * radiusZ;
      seats.push({
        id: `${eventId}-upper-${rowLabel}-${seatNum}`,
        eventId,
        sectionId: uppSec.id,
        sectionName: uppSec.name,
        category: "upper",
        row: rowLabel,
        number: seatNum,
        label: `UPP-${rowLabel}-${seatNum}`,
        price: uppSec.price,
        status: pickStatus(0.22),
        position: [Number(x.toFixed(2)), Number(y.toFixed(2)), Number(z.toFixed(2))],
        rotationY: angleToStage(x, z),
        eyeOffsetY: 1.15,
      });
      seatNum++;
    }
  });

  return seats;
}

/**
 * Computes exact 3D eye coordinates, distance to stage, horizontal/vertical
 * viewing angles, visibility score, and sightline/obstruction notes for a seat.
 */
export function computeSeatViewMetrics(seat: Seat): SeatViewMetrics {
  const eyeX = seat.position[0];
  const eyeY = seat.position[1] + seat.eyeOffsetY;
  const eyeZ = seat.position[2];

  const dx = STAGE_FOCUS_TARGET[0] - eyeX;
  const dy = STAGE_FOCUS_TARGET[1] - eyeY;
  const dz = STAGE_FOCUS_TARGET[2] - eyeZ;

  const horizDist = Math.sqrt(dx * dx + dz * dz);
  const distanceMeters = Math.round(Math.sqrt(dx * dx + dy * dy + dz * dz) * 10) / 10;
  const distanceFeet = Math.round(distanceMeters * 3.28084);

  // 0 deg = dead-on center facing -Z; 90 deg = extreme side view
  const horizontalAngleDeg = Math.round(
    (Math.abs(Math.atan2(eyeX, eyeZ - STAGE_CENTER[2])) * 180) / Math.PI
  );

  // Positive = looking up at stage, negative = looking down from elevated bowl
  const verticalAngleDeg = Math.round((Math.atan2(dy, horizDist) * 180) / Math.PI);

  // Visibility score (100 max, adjusted by angle & distance)
  const anglePenalty = Math.max(0, (horizontalAngleDeg - 18) * 0.28);
  const distPenalty = Math.max(0, (distanceMeters - 16) * 0.35);
  const visibilityScore = Math.max(
    68,
    Math.min(99, Math.round(99 - anglePenalty - distPenalty))
  );

  let sightlineSummary = "Direct center-axis sightline to main stage";
  if (horizontalAngleDeg > 55) {
    sightlineSummary = "Wide side-wing perspective with close stage proximity";
  } else if (horizontalAngleDeg > 28) {
    sightlineSummary = "Angled bowl sightline framing main stage & IMAG screens";
  } else if (seat.category === "upper") {
    sightlineSummary = "Elevated panoramic center view of stage & full arena";
  } else if (seat.category === "floor") {
    sightlineSummary = "Eye-level floor immersion near thrust catwalk";
  }

  let obstructionNote =
    "No fixed structural obstructions detected in simulated sightline cone.";
  if (seat.category === "floor") {
    obstructionNote =
      "Standing-level view; surrounding crowd height may vary sightline slightly.";
  } else if (horizontalAngleDeg > 64) {
    obstructionNote =
      "Extreme side angle: suspended line-array speaker stack frames far stage edge.";
  } else if (seat.category === "upper" && seat.row === "UA") {
    obstructionNote =
      "Front-row balcony glass balustrade sits below seated eye line (1.15m).";
  } else if (seat.category === "upper") {
    obstructionNote =
      "Steep 0.85m row riser clears heads ahead; overhead truss visible at top of frame.";
  }

  return {
    distanceMeters,
    distanceFeet,
    horizontalAngleDeg,
    verticalAngleDeg,
    visibilityScore,
    sightlineSummary,
    obstructionNote,
    eyePosition: [eyeX, eyeY, eyeZ],
    lookAtTarget: [...STAGE_FOCUS_TARGET],
  };
}
