import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

describe("KryvioGlyph system", () => {
  it("uses one vector language for modules, nutrients and supplements", () => {
    const source = readFileSync(resolve(process.cwd(), "packages/product-ui/src/icons.tsx"), "utf8")

    expect(source).toContain('<Glyph size={size} weight="duotone" />')
    expect(source).not.toContain("spriteIndex")
    expect(source).not.toContain("asset:")
    expect(source).not.toContain("supplement-catalog.png")
  })
})
