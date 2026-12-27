export type CrowdDensityPreset = "low" | "medium" | "full";

export type CrowdAnimationState =
  | "standing"
  | "clapping"
  | "dancing"
  | "cheering"
  | "singing"
  | "phone-recording"
  | "seated";

export interface CrowdAvatarDef {
  id: string;
  gender: "female" | "male";
  lowPath: string;
  midPath: string;
  archetypeIdx: number; // 0..5 matching LOD3_ARCHETYPE_IDS
  heightScale: number;
  outfitStyle: string;
}

export const ROCKETBOX_FEMALE_ANIMS_URL =
  "/models/crowd/rocketbox-anims-female.glb";
export const ROCKETBOX_MALE_ANIMS_URL =
  "/models/crowd/rocketbox-anims-male.glb";

/**
 * Compact, diverse 6-character Rocketbox concert cast (3 women + 3 men)
 * with fast background preloading (~3.3 MB low + ~5.4 MB hero mid).
 */
export const CROWD_AVATAR_CATALOG: CrowdAvatarDef[] = [
  {
    id: "Female_Adult_01",
    gender: "female",
    lowPath: "/models/crowd/low/Female_Adult_01.low.glb",
    midPath: "/models/crowd/mid/Female_Adult_01.mid.glb",
    archetypeIdx: 0,
    heightScale: 1.0,
    outfitStyle: "Pink collared shirt & denim jeans (ponytail)",
  },
  {
    id: "Female_Adult_04",
    gender: "female",
    lowPath: "/models/crowd/low/Female_Adult_04.low.glb",
    midPath: "/models/crowd/low/Female_Adult_04.low.glb",
    archetypeIdx: 1,
    heightScale: 0.99,
    outfitStyle: "Brown hoodie jacket, olive cargo pants & boots (bun)",
  },
  {
    id: "Female_Party_01",
    gender: "female",
    lowPath: "/models/crowd/low/Female_Party_01.low.glb",
    midPath: "/models/crowd/mid/Female_Party_01.mid.glb",
    archetypeIdx: 2,
    heightScale: 1.01,
    outfitStyle: "White tank top, denim shorts & boots (curly hair)",
  },
  {
    id: "Male_Adult_04",
    gender: "male",
    lowPath: "/models/crowd/low/Male_Adult_04.low.glb",
    midPath: "/models/crowd/mid/Male_Adult_04.mid.glb",
    archetypeIdx: 3,
    heightScale: 1.02,
    outfitStyle: "Dark zip jacket, teal tee, olive trousers & hi-tops (afro)",
  },
  {
    id: "Male_Adult_06",
    gender: "male",
    lowPath: "/models/crowd/low/Male_Adult_06.low.glb",
    midPath: "/models/crowd/mid/Male_Adult_06.mid.glb",
    archetypeIdx: 4,
    heightScale: 1.01,
    outfitStyle: "Red henley long-sleeve, dark jeans & sneakers",
  },
  {
    id: "Male_Adult_10",
    gender: "male",
    lowPath: "/models/crowd/low/Male_Adult_10.low.glb",
    midPath: "/models/crowd/low/Male_Adult_10.low.glb",
    archetypeIdx: 5,
    heightScale: 1.0,
    outfitStyle: "Red track jacket, dark pants & sneakers",
  },
];

export const LOD3_ARCHETYPE_IDS = [
  "Female_Adult_01",
  "Female_Adult_04",
  "Female_Party_01",
  "Male_Adult_04",
  "Male_Adult_06",
  "Male_Adult_10",
] as const;

export const CROWD_DENSITY_CONFIG: Record<
  CrowdDensityPreset,
  {
    label: string;
    seatFillRate: number;
    pitMaxCount: number;
    standingInSeatRate: number;
  }
> = {
  low: {
    label: "Low",
    seatFillRate: 0.36,
    pitMaxCount: 110,
    standingInSeatRate: 0.14,
  },
  medium: {
    label: "Medium",
    seatFillRate: 0.64,
    pitMaxCount: 220,
    standingInSeatRate: 0.24,
  },
  full: {
    label: "Full Concert",
    seatFillRate: 0.94,
    pitMaxCount: 440,
    standingInSeatRate: 0.56,
  },
};

export function deterministicRand(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453123;
  return x - Math.floor(x);
}
