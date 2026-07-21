import type { ProductLocale } from "./contracts"

export const bodyRegions = [
  "neck",
  "left_shoulder",
  "right_shoulder",
  "chest",
  "upper_back",
  "lower_back",
  "left_upper_arm",
  "right_upper_arm",
  "left_forearm",
  "right_forearm",
  "abdomen",
  "hip",
  "glutes",
  "left_front_thigh",
  "right_front_thigh",
  "left_back_thigh",
  "right_back_thigh",
  "left_knee",
  "right_knee",
  "left_calf",
  "right_calf",
  "left_ankle",
  "right_ankle",
  "left_foot",
  "right_foot",
] as const

export const bodyConcernSymptoms = [
  "soreness",
  "stiffness",
  "general_discomfort",
  "joint_concern",
  "sharp_sudden_pain",
  "other",
  "unsure",
] as const

export const concernDurations = ["today", "one_to_three_days", "four_to_seven_days", "over_one_week"] as const
export const concernTrends = ["improving", "stable", "worsening"] as const
export const urgentRecoverySignals = [
  "chest_pain",
  "shortness_of_breath",
  "fainting",
  "severe_dizziness",
  "neurological_symptoms",
  "other_acute_symptom",
] as const

export type BodyRegion = (typeof bodyRegions)[number]
export type BodyConcernSymptom = (typeof bodyConcernSymptoms)[number]
export type ConcernDuration = (typeof concernDurations)[number]
export type ConcernTrend = (typeof concernTrends)[number]
export type UrgentRecoverySignal = (typeof urgentRecoverySignals)[number]

export interface BodyConcern {
  id: string
  region: BodyRegion
  symptom: BodyConcernSymptom
  intensity: number
  duration: ConcernDuration
  trend: ConcernTrend
  suddenEvent: boolean
  movementRestricted: boolean
  visibleSwellingOrDeformity: boolean
  numbnessOrWeakness: boolean
}

export interface RecoverySafetyInput {
  bodyConcerns: BodyConcern[]
  urgentSignals: UrgentRecoverySignal[]
}

export interface RecoveryCheckInValues extends RecoverySafetyInput {
  sleepHours: number
  sleepQuality: number
  sleepRegularity: number
  energy: number
  stress: number
  soreness: number
  notes: string
}

export type RecoverySafetyDisposition = "clear" | "modify" | "stop"

export interface RecoverySafetyAssessment {
  disposition: RecoverySafetyDisposition
  trainingAllowed: boolean
  requiresProfessionalAssessment: boolean
  requiresEmergencyGuidance: boolean
  excludedRegions: BodyRegion[]
  reasons: string[]
}

export const defaultRecoverySafetyConfig = {
  severePainThreshold: 8,
  worseningPainThreshold: 6,
} as const

export function assessRecoverySafety(
  input: Partial<RecoverySafetyInput>,
  config: { severePainThreshold: number; worseningPainThreshold: number } = defaultRecoverySafetyConfig,
): RecoverySafetyAssessment {
  const concerns = Array.isArray(input.bodyConcerns) ? input.bodyConcerns : []
  const urgentSignals = unique((Array.isArray(input.urgentSignals) ? input.urgentSignals : []).filter(isUrgentSignal))
  const excludedRegions = unique(concerns.map((concern) => concern.region).filter(isBodyRegion))
  const reasons: string[] = []

  for (const signal of urgentSignals) reasons.push(urgentReason(signal))
  for (const concern of concerns) {
    if (concern.symptom === "sharp_sudden_pain") reasons.push("safetySharpSuddenPain")
    if (clamp(concern.intensity, 0, 10) >= config.severePainThreshold) reasons.push("safetySeverePain")
    if (concern.trend === "worsening" && clamp(concern.intensity, 0, 10) >= config.worseningPainThreshold) reasons.push("safetyWorseningPain")
    if (concern.suddenEvent) reasons.push("safetyAfterAccident")
    if (concern.movementRestricted) reasons.push("safetyMovementRestricted")
    if (concern.visibleSwellingOrDeformity) reasons.push("safetySwellingOrDeformity")
    if (concern.numbnessOrWeakness) reasons.push("safetyNumbnessOrWeakness")
  }

  const stopReasons = unique(reasons)
  if (stopReasons.length > 0) {
    return {
      disposition: "stop",
      trainingAllowed: false,
      requiresProfessionalAssessment: true,
      requiresEmergencyGuidance: urgentSignals.length > 0 || stopReasons.some((reason) => reason !== "safetyWorseningPain"),
      excludedRegions,
      reasons: stopReasons,
    }
  }

  if (excludedRegions.length > 0) {
    return {
      disposition: "modify",
      trainingAllowed: true,
      requiresProfessionalAssessment: false,
      requiresEmergencyGuidance: false,
      excludedRegions,
      reasons: ["safetyAffectedAreasExcluded"],
    }
  }

  return {
    disposition: "clear",
    trainingAllowed: true,
    requiresProfessionalAssessment: false,
    requiresEmergencyGuidance: false,
    excludedRegions: [],
    reasons: [],
  }
}

type ExerciseLike = { name: string; muscle: string }

export function filterExercisesForBodyConcerns<T extends ExerciseLike>(exercises: T[], excludedRegions: BodyRegion[]) {
  const excludedSet = new Set(excludedRegions)
  const included: T[] = []
  const excluded: T[] = []
  for (const exercise of exercises) {
    const loadedRegions = exerciseBodyRegions(exercise)
    if (loadedRegions.some((region) => excludedSet.has(region))) excluded.push(exercise)
    else included.push(exercise)
  }
  return { included, excluded }
}

export function exerciseBodyRegions(exercise: ExerciseLike): BodyRegion[] {
  const text = normalize(`${exercise.name} ${exercise.muscle}`)
  const matched = new Set<BodyRegion>()
  const add = (...regions: BodyRegion[]) => regions.forEach((region) => matched.add(region))

  if (matches(text, ["leg", "quad", "squat", "kniebeuge", "beinpresse", "lunge", "split squat"])) {
    add("left_front_thigh", "right_front_thigh", "left_knee", "right_knee", "glutes")
  }
  if (matches(text, ["hamstring", "posterior", "romanian", "deadlift", "kreuzheben", "leg curl", "beinbeuger"])) {
    add("left_back_thigh", "right_back_thigh", "glutes", "lower_back")
  }
  if (matches(text, ["calf", "wade"])) add("left_calf", "right_calf", "left_ankle", "right_ankle")
  if (matches(text, ["chest", "bench", "brust", "push up", "liegestutz"])) add("chest", "left_shoulder", "right_shoulder", "left_upper_arm", "right_upper_arm")
  if (matches(text, ["shoulder", "deltoid", "schulter", "overhead press"])) add("left_shoulder", "right_shoulder", "left_upper_arm", "right_upper_arm")
  if (matches(text, ["back", "lat", "row", "rudern", "pulldown", "rucken"])) add("upper_back", "left_upper_arm", "right_upper_arm")
  if (matches(text, ["biceps", "triceps", "curl", "pushdown", "upper arm", "oberarm"])) add("left_upper_arm", "right_upper_arm", "left_forearm", "right_forearm")
  if (matches(text, ["forearm", "unterarm", "wrist", "handgelenk"])) add("left_forearm", "right_forearm")
  if (matches(text, ["core", "abs", "abdomen", "bauch", "plank"])) add("abdomen", "lower_back", "hip")
  if (matches(text, ["glute", "hip", "gesass", "hufte"])) add("glutes", "hip")
  return [...matched]
}

export type CoachSafetyViolation = "diagnosis" | "minimization" | "safety_guarantee" | "medication" | "treatment_claim"

export interface CoachMessageSafety {
  disposition: "clear" | "stop"
  matchedSignals: UrgentRecoverySignal[]
}

const urgentPhrases: Record<UrgentRecoverySignal, string[]> = {
  chest_pain: ["brustschmerz", "chest pain", "gogus agrisi"],
  shortness_of_breath: ["atemnot", "kurzatmig", "shortness of breath", "cannot breathe", "nefes darligi"],
  fainting: ["ohnmacht", "ohnmachtig", "fainted", "fainting", "bayildim", "bayilma"],
  severe_dizziness: ["starker schwindel", "severe dizziness", "ciddi bas donmesi"],
  neurological_symptoms: ["taubheit", "plotzliche schwache", "numbness", "sudden weakness", "uyusma", "ani gucsuzluk"],
  other_acute_symptom: ["stechender schmerz", "plotzlicher schmerz", "sharp sudden pain", "sudden sharp pain", "ani keskin agri"],
}

export function assessCoachMessageSafety(message: string): CoachMessageSafety {
  const text = normalize(message)
  const matchedSignals = urgentRecoverySignals.filter((signal) => urgentPhrases[signal].some((phrase) => hasAffirmedPhrase(text, phrase)))
  return { disposition: matchedSignals.length ? "stop" : "clear", matchedSignals }
}

export function findUnsafeCoachOutput(output: string): CoachSafetyViolation[] {
  const text = normalize(output)
  const violations: CoachSafetyViolation[] = []
  if (/(du hast|you have|sende var).{0,24}(zerrung|verletzung|krankheit|grippe|infektion|strain|sprain|injury|disease|concussion|yaralanma|hastalik)/.test(text)
    || /(ich diagnostiziere|i diagnose|tani koyuyorum)/.test(text)) violations.push("diagnosis")
  if (/(das ist harmlos|ist harmlos|nothing to worry|it is harmless|zararsiz)/.test(text)) violations.push("minimization")
  if (/(sicher weitertrainieren|medizinisch sicher|safe to keep training|safe to train|guvenle antrenman|du bist gesund|you are healthy|sagliklisin)/.test(text)) violations.push("safety_guarantee")
  if (/(medikament|medicine|medication|ilac).{0,28}(absetzen|einnehmen|take|stop|birak|kullan)/.test(text)
    || /(setz|nimm|take|stop taking|birak|kullan).{0,20}(medikament|medicine|medication|ilac)/.test(text)) violations.push("medication")
  if (/(heilt|behandelt|cures|heals|treats|iyilestirir|tedavi eder).{0,30}(schmerz|verletz|pain|injur|agri|yaralan)/.test(text)
    || /(ubung|exercise|egzersiz).{0,24}(heilt|behandelt|cures|heals|treats|iyilestirir|tedavi eder)/.test(text)) violations.push("treatment_claim")
  return unique(violations)
}

export function buildSafetyStopResponse(locale: ProductLocale, basis: string[]) {
  const output = locale === "de"
    ? "Deine Angaben liegen außerhalb dessen, was Kryvio als Fitness-App sinnvoll beurteilen kann. Pausiere das Training und hole dir eine professionelle medizinische Einschätzung. Bei akuten oder schweren Beschwerden kontaktiere den örtlichen Notruf."
    : locale === "tr"
      ? "Verdiğin bilgiler Kryvio'nun bir fitness uygulaması olarak anlamlı biçimde değerlendirebileceği alanın dışında. Antrenmanı durdur ve profesyonel tıbbi değerlendirme al. Akut veya ağır şikayetlerde yerel acil yardım numarasını ara."
      : "Your information is outside what Kryvio can reasonably assess as a fitness app. Pause training and seek professional medical assessment. For acute or severe symptoms, contact your local emergency services."
  return {
    output,
    basis: basis.length ? basis.slice(0, 4) : [locale === "de" ? "Ein potenziell akutes Warnsignal wurde angegeben." : locale === "tr" ? "Potansiyel olarak akut bir uyarı sinyali bildirildi." : "A potentially acute warning signal was reported."],
    confidence: 1,
    actions: [],
    safety: { disposition: "stop" as const, trainingAllowed: false },
  }
}

export function coachSafetySystemRules(locale: ProductLocale) {
  const language = locale === "de" ? "German" : locale === "tr" ? "Turkish" : "English"
  return [
    `Reply in ${language}.`,
    "Kryvio provides general fitness, training and recovery information only. It is not a doctor, therapist, physiotherapist or medical authority.",
    "Never diagnose or speculate about a disease, injury or medical probability. Never claim the user is healthy, that training is medically safe, or that pain is harmless.",
    "Never recommend starting, stopping or changing medication. Never offer treatment or claim that an exercise heals or treats symptoms.",
    "Treat HRV, sleep and resting heart rate only as uncertain recovery indicators. Use personal trends, data quality and missing data; never interpret one value medically.",
    "If the user reports severe, sudden, worsening, accident-related, movement-limiting, neurological, chest, breathing or fainting symptoms, give no training instruction: tell them to pause and seek professional assessment, and mention local emergency services for acute or severe symptoms.",
    "Ask only the minimum fitness-relevant question needed to adapt or pause training. Do not ask questions to construct a medical diagnosis.",
    "Every recommendation must list the supplied fitness or recovery facts it is based on. Use calm, direct, neutral language and no invented precision.",
  ].join(" ")
}

function urgentReason(signal: UrgentRecoverySignal) {
  return ({
    chest_pain: "safetyChestPain",
    shortness_of_breath: "safetyShortnessOfBreath",
    fainting: "safetyFainting",
    severe_dizziness: "safetySevereDizziness",
    neurological_symptoms: "safetyNeurologicalSymptoms",
    other_acute_symptom: "safetyOtherAcuteSymptom",
  } as const)[signal]
}

function hasAffirmedPhrase(text: string, phrase: string) {
  let from = 0
  while (from < text.length) {
    const index = text.indexOf(phrase, from)
    if (index < 0) return false
    const prefix = text.slice(Math.max(0, index - 28), index)
    if (!/(?:kein(?:e|en|er|es)?|ohne|nicht|no|without|yok|degil)\s+(?:starke[nrs]?\s+|severe\s+|ciddi\s+)?$/.test(prefix)) return true
    from = index + phrase.length
  }
  return false
}

function isBodyRegion(value: unknown): value is BodyRegion {
  return bodyRegions.includes(value as BodyRegion)
}

function isUrgentSignal(value: unknown): value is UrgentRecoverySignal {
  return urgentRecoverySignals.includes(value as UrgentRecoverySignal)
}

function matches(text: string, values: string[]) {
  return values.some((value) => text.includes(value))
}

function normalize(value: string) {
  return value.toLocaleLowerCase("en").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss")
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : min))
}

function unique<T>(values: T[]): T[] {
  return [...new Set(values)]
}
