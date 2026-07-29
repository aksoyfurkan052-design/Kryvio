import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const componentSource = readFileSync(new URL("./devices.tsx", import.meta.url), "utf8")
const tokenSource = readFileSync(new URL("./tokens.css", import.meta.url), "utf8")

describe("DevicesTrustPanel presentation contract", () => {
  it("renders the distinct trust dimensions and per-signal accessible labels", () => {
    expect(componentSource).toContain("view.labels.permissions")
    expect(componentSource).toContain("view.labels.availableData")
    expect(componentSource).toContain("view.labels.currentData")
    expect(componentSource).toContain("view.labels.usedByKryvio")
    expect(componentSource).toContain("view.labels.lastSync")
    expect(componentSource).toContain("aria-label={view.accessibleSummary}")
    expect(componentSource).toContain("aria-label={signal.accessibleLabel}")
  })

  it("announces real sync state and exposes concrete repair actions", () => {
    expect(componentSource).toContain('role="status"')
    expect(componentSource).toContain('aria-live="polite"')
    expect(componentSource).toContain("signal.repairAction")
    expect(componentSource).toContain("signal.repairLabel")
    expect(componentSource).not.toContain("Health is current")
    expect(componentSource).not.toContain("10/10 Shared Signals")
  })

  it("uses semantic tokens, responsive rows, and 48-dp controls", () => {
    expect(tokenSource).toContain(".kui-device-signal")
    expect(tokenSource).toContain("min-height: var(--control-min-size)")
    expect(tokenSource).toContain("@media (max-width: 520px)")
    expect(tokenSource).toContain("var(--color-border-subtle)")
    expect(tokenSource).not.toMatch(/\.kui-device-signal[^}]*#[0-9a-f]{3,8}/i)
  })
})
