import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const source = readFileSync(resolve(process.cwd(), "packages/product-ui/src/daily-experience.tsx"), "utf8")

describe("starter plan presentation", () => {
  it("uses the visible Today plan status in the screen-reader label", () => {
    expect(source).toContain('const accessibleName = [row.label, row.status, row.detail].filter(Boolean).join(". ")')
    expect(source).toContain("aria-label={accessibleName}")
    expect(source).toContain("<strong>{row.status}</strong>")
  })
})
