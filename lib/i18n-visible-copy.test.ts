import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { formatMetric, formatNumber, formatTime } from "@kryvio/core"
import { t } from "./i18n"

const root = process.cwd()

const visibleScreenFiles = [
  "components/screens/AuthScreen.tsx",
  "components/screens/HomeScreen.tsx",
  "components/screens/ProfileScreen.tsx",
  "mobile/src/App.tsx",
]

const centralizedVisibleCopyFiles = new Set([
  "lib/i18n.ts",
  "lib/authCopy.ts",
  "packages/product-ui/src/foundation-copy.ts",
  "packages/product-ui/src/daily-copy.ts",
  "packages/product-ui/src/coach-copy.ts",
  "packages/product-ui/src/state-presentation.ts",
])

const blockedScreenPhrases = [
  "Complete the security check.",
  "Bitte schließe die Sicherheitsprüfung ab.",
  "Lütfen güvenlik kontrolünü tamamla.",
  "Check the highlighted details. At least one value is incomplete or outside the allowed range.",
  "Your session expired. Sign in again and retry.",
  "Saving is taking too long. Your answers are preserved; try again.",
  "The calibration service is temporarily unavailable. Try again shortly.",
  "Calibration could not be saved. Your answers are preserved.",
  "Enable body-data consent first.",
  "The weight measurement could not be saved.",
]

function source(path: string) {
  return readFileSync(join(root, path), "utf8")
}

describe("visible localization sweep", () => {
  it("uses a generic localized retry label outside scanner-specific actions", () => {
    expect(t("en", "tryAgain")).toBe("Try again")
    expect(t("de", "tryAgain")).toBe("Erneut versuchen")
    expect(t("tr", "tryAgain")).toBe("Tekrar dene")
  })

  it("keeps known visible system strings in central i18n files instead of screens", () => {
    for (const file of visibleScreenFiles) {
      const content = source(file)
      for (const phrase of blockedScreenPhrases) {
        expect(content, `${phrase} should not be hardcoded in ${file}`).not.toContain(phrase)
      }
    }

    for (const phrase of blockedScreenPhrases) {
      const centralMatches = Array.from(centralizedVisibleCopyFiles).filter((file) => source(file).includes(phrase))
      expect(centralMatches.length, `${phrase} should exist in central i18n copy`).toBeGreaterThan(0)
    }
  })

  it("has complete EN, DE and TR copy for newly centralized visible states", () => {
    const keys = [
      "securityCheckRequired",
      "onboardingInvalid",
      "onboardingUnauthorized",
      "onboardingTimeout",
      "onboardingServiceUnavailable",
      "onboardingSaveFailed",
      "bodyDataConsentRequired",
      "weightSaveFailed",
    ]
    for (const key of keys) {
      const en = t("en", key)
      const de = t("de", key)
      const tr = t("tr", key)
      expect(en).not.toBe(key)
      expect(de).not.toBe(key)
      expect(tr).not.toBe(key)
      expect(tr).not.toBe(en)
    }
  })

  it("formats visible numbers, units and times by locale without excessive precision", () => {
    expect(formatMetric(90, "kg", "de", { minimumFractionDigits: 1, maximumFractionDigits: 1 })).toBe("90,0\u00a0kg")
    expect(formatMetric(28.001, "g", "de", { maximumFractionDigits: 0 })).toBe("28\u00a0g")
    expect(formatMetric(28.001, "g", "tr", { maximumFractionDigits: 0 })).toBe("28\u00a0g")
    expect(formatNumber(2140, "en")).toBe("2,140")
    expect(formatNumber(2140, "de")).toBe("2.140")
    expect(formatTime("2026-07-22T10:42:00Z", "tr")).toMatch(/\d{2}:\d{2}/)
  })
})
