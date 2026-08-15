import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const provider = readFileSync(resolve(process.cwd(), "components/providers/FitCoreProvider.tsx"), "utf8")

describe("web locale hydration contract", () => {
  it("uses the same locale for the server and first client render", () => {
    expect(provider).toContain('useState<AppState>(() => localizedInitialState("en"))')
    expect(provider).not.toContain("useState<AppState>(() => localizedInitialState())")
  })

  it("applies the stored locale after hydration in one state commit", () => {
    expect(provider).toContain("const preferredLocale = readPreferredLocale()")
    expect(provider).toContain("settings: { ...stateRef.current.settings, locale: preferredLocale }")
  })
})
