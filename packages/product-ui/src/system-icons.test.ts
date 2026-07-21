import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

describe("KryvioSystemIcon", () => {
  const source = readFileSync(resolve(process.cwd(), "packages/product-ui/src/system-icons.tsx"), "utf8")

  it("ships the complete system icon registry", () => {
    for (const name of ["cookbook", "devices", "mobility", "supplements", "membership", "profile", "feedback", "community", "reminders", "analytics", "goals", "streaks", "achievements", "ultra", "healthInsights", "cloudBackup", "privacy", "language", "export", "dataSharing", "support", "about", "logout", "weight"]) {
      expect(source).toContain(`${name}: <>`)
    }
  })

  it("uses separate base and cyan accent vector layers with accessible labels", () => {
    expect(source).toContain('className="ksi-base"')
    expect(source).toContain('className="ksi-accent"')
    expect(source).toContain('role={label ? "img" : undefined}')
    expect(source).toContain('aria-hidden={label ? undefined : "true"}')
  })
})
