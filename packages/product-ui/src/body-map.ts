import type { BodyRegion } from "@kryvio/core"

export type BodyMapView = "front" | "back"
export type BodyMapSide = "left" | "right"
export type BodyMapSlug =
  | "abs"
  | "adductors"
  | "ankles"
  | "biceps"
  | "calves"
  | "chest"
  | "deltoids"
  | "feet"
  | "forearm"
  | "gluteal"
  | "hamstring"
  | "knees"
  | "lower-back"
  | "neck"
  | "obliques"
  | "quadriceps"
  | "tibialis"
  | "trapezius"
  | "triceps"
  | "upper-back"

export type BodyMapHighlight = {
  slug: BodyMapSlug
  side?: BodyMapSide
}

type RegionPart = BodyMapHighlight

const frontParts: Partial<Record<BodyRegion, RegionPart[]>> = {
  neck: [{ slug: "neck" }, { slug: "trapezius" }],
  left_shoulder: [{ slug: "deltoids", side: "left" }],
  right_shoulder: [{ slug: "deltoids", side: "right" }],
  chest: [{ slug: "chest" }],
  left_upper_arm: [{ slug: "biceps", side: "left" }, { slug: "triceps", side: "left" }],
  right_upper_arm: [{ slug: "biceps", side: "right" }, { slug: "triceps", side: "right" }],
  left_forearm: [{ slug: "forearm", side: "left" }],
  right_forearm: [{ slug: "forearm", side: "right" }],
  abdomen: [{ slug: "abs" }],
  hip: [{ slug: "obliques" }],
  left_front_thigh: [{ slug: "quadriceps", side: "left" }, { slug: "adductors", side: "left" }],
  right_front_thigh: [{ slug: "quadriceps", side: "right" }, { slug: "adductors", side: "right" }],
  left_knee: [{ slug: "knees", side: "left" }],
  right_knee: [{ slug: "knees", side: "right" }],
  left_calf: [{ slug: "tibialis", side: "left" }, { slug: "calves", side: "left" }],
  right_calf: [{ slug: "tibialis", side: "right" }, { slug: "calves", side: "right" }],
  left_ankle: [{ slug: "ankles", side: "left" }],
  right_ankle: [{ slug: "ankles", side: "right" }],
  left_foot: [{ slug: "feet", side: "left" }],
  right_foot: [{ slug: "feet", side: "right" }],
}

const backParts: Partial<Record<BodyRegion, RegionPart[]>> = {
  neck: [{ slug: "neck" }],
  left_shoulder: [{ slug: "deltoids", side: "left" }],
  right_shoulder: [{ slug: "deltoids", side: "right" }],
  upper_back: [{ slug: "trapezius" }, { slug: "upper-back" }],
  lower_back: [{ slug: "lower-back" }],
  left_upper_arm: [{ slug: "triceps", side: "left" }],
  right_upper_arm: [{ slug: "triceps", side: "right" }],
  left_forearm: [{ slug: "forearm", side: "left" }],
  right_forearm: [{ slug: "forearm", side: "right" }],
  glutes: [{ slug: "gluteal" }],
  left_back_thigh: [{ slug: "hamstring", side: "left" }, { slug: "adductors", side: "left" }],
  right_back_thigh: [{ slug: "hamstring", side: "right" }, { slug: "adductors", side: "right" }],
  left_calf: [{ slug: "calves", side: "left" }],
  right_calf: [{ slug: "calves", side: "right" }],
  left_ankle: [{ slug: "ankles", side: "left" }],
  right_ankle: [{ slug: "ankles", side: "right" }],
  left_foot: [{ slug: "feet", side: "left" }],
  right_foot: [{ slug: "feet", side: "right" }],
}

function sideRegion(side: BodyMapSide | undefined, left: BodyRegion, right: BodyRegion): BodyRegion | null {
  if (side === "left") return left
  if (side === "right") return right
  return null
}

export function bodyPartToRegion(slug: string | undefined, side: BodyMapSide | undefined, view: BodyMapView): BodyRegion | null {
  switch (slug) {
    case "neck": return "neck"
    case "trapezius": return view === "front" ? "neck" : "upper_back"
    case "upper-back": return "upper_back"
    case "lower-back": return "lower_back"
    case "chest": return "chest"
    case "abs": return "abdomen"
    case "obliques": return "hip"
    case "gluteal": return "glutes"
    case "deltoids": return sideRegion(side, "left_shoulder", "right_shoulder")
    case "biceps":
    case "triceps": return sideRegion(side, "left_upper_arm", "right_upper_arm")
    case "forearm": return sideRegion(side, "left_forearm", "right_forearm")
    case "quadriceps": return sideRegion(side, "left_front_thigh", "right_front_thigh")
    case "hamstring": return sideRegion(side, "left_back_thigh", "right_back_thigh")
    case "adductors": return view === "front"
      ? sideRegion(side, "left_front_thigh", "right_front_thigh")
      : sideRegion(side, "left_back_thigh", "right_back_thigh")
    case "knees": return sideRegion(side, "left_knee", "right_knee")
    case "tibialis":
    case "calves": return sideRegion(side, "left_calf", "right_calf")
    case "ankles": return sideRegion(side, "left_ankle", "right_ankle")
    case "feet": return sideRegion(side, "left_foot", "right_foot")
    default: return null
  }
}

export function buildBodyMapHighlights(regions: readonly BodyRegion[], view: BodyMapView): BodyMapHighlight[] {
  const source = view === "front" ? frontParts : backParts
  const grouped = new Map<BodyMapSlug, Set<BodyMapSide | "center">>()

  for (const region of regions) {
    for (const part of source[region] ?? []) {
      const sides = grouped.get(part.slug) ?? new Set<BodyMapSide | "center">()
      sides.add(part.side ?? "center")
      grouped.set(part.slug, sides)
    }
  }

  return [...grouped.entries()].map(([slug, sides]) => ({
    slug,
    side: sides.has("center") || (sides.has("left") && sides.has("right"))
      ? undefined
      : sides.has("left") ? "left" : "right",
  }))
}
