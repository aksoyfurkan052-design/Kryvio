import { Capacitor } from "@capacitor/core"

export type SemanticHaptic = "selection" | "success" | "warning"

type Vibrator = { vibrate: (pattern: number | number[]) => boolean }

const patterns: Record<SemanticHaptic, number | number[]> = {
  selection: 8,
  success: [12, 36, 18],
  warning: [18, 48, 18],
}

export function semanticHapticPattern(role: SemanticHaptic) {
  return patterns[role]
}

export function triggerSemanticHaptic(role: SemanticHaptic, options: { native?: boolean; vibrator?: Vibrator | null } = {}) {
  const native = options.native ?? Capacitor.isNativePlatform()
  const vibrator = options.vibrator ?? (typeof navigator !== "undefined" && typeof navigator.vibrate === "function" ? navigator : null)
  if (!native || !vibrator) return false
  try {
    return vibrator.vibrate(patterns[role])
  } catch {
    return false
  }
}
