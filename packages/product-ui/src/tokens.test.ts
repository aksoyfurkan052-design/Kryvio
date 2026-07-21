import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const tokens = readFileSync(resolve(process.cwd(), "packages/product-ui/src/tokens.css"), "utf8")

describe("product foundation tokens", () => {
  it("defines semantic surfaces, text, data, motion and safe-area roles", () => {
    for (const token of [
      "--color-background-base",
      "--color-surface-elevated",
      "--color-text-disabled",
      "--color-data-recovery",
      "--color-data-nutrition",
      "--color-accent-ultra",
      "--safe-area-bottom",
      "--motion-standard",
      "--motion-sheet",
    ]) expect(tokens).toContain(token)
  })

  it("keeps interactive controls at least 48px and card radii at most 8px", () => {
    expect(tokens).toContain("--control-min-size: 48px")
    expect(tokens).toContain("--radius-card: 8px")
    expect(tokens).toContain("--radius-hero: 8px")
    expect(tokens).toContain("--radius-sheet: 8px")
  })

  it("provides a reduced-motion path for the shared shell", () => {
    expect(tokens).toContain("@media (prefers-reduced-motion: reduce)")
    expect(tokens).toContain("animation: none !important")
  })
})
