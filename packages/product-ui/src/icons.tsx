import type { CSSProperties } from "react"
import {
  Barcode,
  Barbell,
  Bone,
  Brain,
  Cookie,
  Cow,
  Drop,
  Fire,
  Fish,
  ForkKnife,
  Gauge,
  Grains,
  Heartbeat,
  House,
  Leaf,
  Lightning,
  MagnetStraight,
  MoonStars,
  Orange,
  Pill,
  PersonSimpleBike,
  PersonSimpleRun,
  PersonSimpleTaiChi,
  Pulse,
  Robot,
  Scan,
  Scales,
  ShieldCheck,
  Steps,
  SunHorizon,
  type Icon,
} from "@phosphor-icons/react"

export type KryvioGlyphName =
  | "today"
  | "supplement"
  | "creatine"
  | "preWorkout"
  | "supplementDrops"
  | "multivitamin"
  | "supplementOmega3"
  | "minerals"
  | "collagen"
  | "vitaminD"
  | "vitaminB12"
  | "proteinPowder"
  | "sleep"
  | "hrv"
  | "heartRate"
  | "steps"
  | "weight"
  | "nutrition"
  | "scan"
  | "barcode"
  | "coach"
  | "recovery"
  | "calories"
  | "protein"
  | "carbs"
  | "fat"
  | "fiber"
  | "sugar"
  | "salt"
  | "iron"
  | "magnesium"
  | "calcium"
  | "potassium"
  | "zinc"
  | "omega3"
  | "training"
  | "running"
  | "cycling"
  | "mobility"

type GlyphDefinition = {
  icon: Icon
  tone: "silver" | "cyan" | "coral" | "amber" | "mint" | "violet"
}

const glyphs: Record<KryvioGlyphName, GlyphDefinition> = {
  today: { icon: House, tone: "cyan" },
  supplement: { icon: Pill, tone: "cyan" },
  creatine: { icon: Barbell, tone: "cyan" },
  preWorkout: { icon: Lightning, tone: "cyan" },
  supplementDrops: { icon: Drop, tone: "cyan" },
  multivitamin: { icon: Pill, tone: "cyan" },
  supplementOmega3: { icon: Fish, tone: "cyan" },
  minerals: { icon: MagnetStraight, tone: "cyan" },
  collagen: { icon: Bone, tone: "cyan" },
  vitaminD: { icon: SunHorizon, tone: "amber" },
  vitaminB12: { icon: Brain, tone: "violet" },
  proteinPowder: { icon: Cow, tone: "coral" },
  sleep: { icon: MoonStars, tone: "cyan" },
  hrv: { icon: Heartbeat, tone: "cyan" },
  heartRate: { icon: Pulse, tone: "coral" },
  steps: { icon: Steps, tone: "mint" },
  weight: { icon: Scales, tone: "cyan" },
  nutrition: { icon: ForkKnife, tone: "mint" },
  scan: { icon: Scan, tone: "cyan" },
  barcode: { icon: Barcode, tone: "silver" },
  coach: { icon: Robot, tone: "violet" },
  recovery: { icon: Gauge, tone: "cyan" },
  calories: { icon: Fire, tone: "cyan" },
  protein: { icon: Cow, tone: "coral" },
  carbs: { icon: Grains, tone: "mint" },
  fat: { icon: Drop, tone: "amber" },
  fiber: { icon: Leaf, tone: "mint" },
  sugar: { icon: Cookie, tone: "coral" },
  salt: { icon: Drop, tone: "silver" },
  iron: { icon: MagnetStraight, tone: "coral" },
  magnesium: { icon: Lightning, tone: "violet" },
  calcium: { icon: Bone, tone: "silver" },
  potassium: { icon: Orange, tone: "mint" },
  zinc: { icon: ShieldCheck, tone: "cyan" },
  omega3: { icon: Fish, tone: "cyan" },
  training: { icon: Barbell, tone: "silver" },
  running: { icon: PersonSimpleRun, tone: "mint" },
  cycling: { icon: PersonSimpleBike, tone: "cyan" },
  mobility: { icon: PersonSimpleTaiChi, tone: "violet" },
}

export function KryvioGlyph({ name, size = 24, className = "", label }: { name: KryvioGlyphName; size?: number; className?: string; label?: string }) {
  const definition = glyphs[name]
  const Glyph = definition.icon
  const style = { "--kui-glyph-size": `${size}px` } as CSSProperties
  return <span className={`kui-glyph kui-glyph-${definition.tone} ${className}`.trim()} style={style} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : "true"}>
    <Glyph size={size} weight="duotone" />
  </span>
}
