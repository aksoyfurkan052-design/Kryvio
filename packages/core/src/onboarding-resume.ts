import type { ProductLocale } from "./contracts"
import type { OnboardingDraft } from "./personalization"

export type OnboardingResumeSnapshot = {
  version: 1
  step: number
  draft: OnboardingDraft
}

export function createOnboardingResumeSnapshot(draft: OnboardingDraft, step: number): OnboardingResumeSnapshot {
  return {
    version: 1,
    step: normalizeStep(step),
    draft,
  }
}

export function parseOnboardingResumeSnapshot(value: unknown, fallback: OnboardingDraft, locale: ProductLocale): OnboardingResumeSnapshot {
  const parsed = recordValue(value)
  const wrappedDraft = recordValue(parsed.draft)
  const legacyDraft = Object.keys(wrappedDraft).length ? wrappedDraft : parsed
  return {
    version: 1,
    step: Object.keys(wrappedDraft).length ? normalizeStep(parsed.step) : 0,
    draft: { ...fallback, ...legacyDraft, locale } as OnboardingDraft,
  }
}

function normalizeStep(value: unknown) {
  const step = Number(value)
  return Number.isInteger(step) ? Math.min(6, Math.max(0, step)) : 0
}

function recordValue(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {}
}
