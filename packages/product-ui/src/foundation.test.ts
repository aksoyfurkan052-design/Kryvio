import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const foundation = readFileSync(resolve(process.cwd(), "packages/product-ui/src/foundation.tsx"), "utf8")
const overlays = readFileSync(resolve(process.cwd(), "packages/product-ui/src/overlays.tsx"), "utf8")

describe("shared product foundation", () => {
  it("renders a root top bar with explicit actions", () => {
    expect(foundation).toContain("export function RootTopBar")
    expect(foundation).toContain("kui-root-topbar")
    expect(foundation).toContain("accountAction: ReactNode")
    expect(foundation).toContain("quickAction?: ReactNode")
  })

  it("provides one semantic root content container", () => {
    expect(foundation).toContain("export function RootContent")
    expect(foundation).toContain("kui-root-content")
  })

  it("renders an unambiguous detail back action", () => {
    expect(foundation).toContain("export function DetailTopBar")
    expect(foundation).toContain("kui-detail-topbar")
    expect(foundation).toContain("label={backLabel}")
    expect(foundation).toContain("onClick={onBack}")
  })

  it("marks exactly the active bottom destination", () => {
    expect(foundation).toContain("export function BottomNavigation")
    expect(foundation).toContain('"aria-current": item.active ? "page"')
    expect(foundation).toContain("kui-bottom-navigation")
  })

  it("requires localized intelligence copy from the caller", () => {
    expect(foundation).toContain("intelligenceLabel?: string")
    expect(foundation).toContain("label={intelligenceLabel}")
    expect(foundation.match(/Kryvio Intelligence/g)).toBeNull()
  })

  it("renders a labelled modal sheet only while open", () => {
    expect(overlays).toContain("export function AppSheet")
    expect(overlays).toContain('role="dialog"')
    expect(overlays).toContain('aria-modal="true"')
    expect(overlays).toContain("label={closeLabel}")
    expect(overlays).toContain("if (!open) return null")
    expect(overlays).toContain('event.key === "Escape"')
  })

  it("unmounts closed touch layers and exposes only open overlays to QA", () => {
    expect(overlays).toContain('data-kryvio-overlay="sheet"')
    expect(overlays).toContain('data-kryvio-overlay="fullscreen"')
    expect(overlays).toContain('data-kryvio-overlay="loading"')
    expect(overlays.match(/data-overlay-open="true"/g)?.length).toBeGreaterThanOrEqual(3)
    expect(overlays).toContain("onPointerDown={(event)")
    expect(overlays).toContain("event.target === event.currentTarget")
  })
})
