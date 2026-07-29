import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const tokens = readFileSync(resolve(process.cwd(), "packages/product-ui/src/tokens.css"), "utf8")
const dailyExperience = readFileSync(resolve(process.cwd(), "packages/product-ui/src/daily-experience.tsx"), "utf8")
const mobileApp = readFileSync(resolve(process.cwd(), "mobile/src/App.tsx"), "utf8")
const mobileStyles = readFileSync(resolve(process.cwd(), "mobile/src/styles.css"), "utf8")

describe("Today root geometry", () => {
  it("uses one safe-area-aware horizontal baseline for the top bar and root content", () => {
    expect(tokens).toContain("--root-content-inline-start: max(var(--screen-inline), var(--safe-area-left))")
    expect(tokens).toContain("--root-content-inline-end: max(var(--screen-inline), var(--safe-area-right))")
    expect(tokens).toContain("padding-inline-start: var(--root-content-inline-start)")
    expect(tokens).toContain("padding-inline-end: var(--root-content-inline-end)")
    expect(tokens).toContain("var(--root-content-inline-end) var(--space-2) var(--root-content-inline-start)")
    expect(mobileApp).toContain('<RootContent className="native-today-root">')
  })

  it("keeps Turkish and long decision text inside flexible containers", () => {
    expect(tokens).toContain(".kui-root-content * { box-sizing: border-box; }")
    expect(tokens).toContain(".kui-time-aware-greeting { min-width: 0")
    expect(tokens).toContain(".kui-daily-decision-copy { min-width: 0; }")
    expect(tokens).toMatch(/\.kui-daily-decision h2,[\s\S]*?overflow-wrap: anywhere;/)
    expect(tokens).toContain("max-width: 100%; min-width: 0; display: grid")
    expect(tokens).toContain("max-width: 24ch")
    expect(tokens).toContain("overflow-wrap: anywhere")
    expect(tokens).not.toMatch(/\.kui-daily-decision h2[^}]*text-overflow:\s*ellipsis/)
  })

  it("does not use viewport-width or negative-margin workarounds in the Today geometry", () => {
    const geometryCss = `${tokens}\n${mobileStyles}`
    expect(geometryCss).not.toMatch(/\.kui-(?:root-content|daily-experience|time-aware-greeting|daily-decision)[^}]*100vw/)
    expect(geometryCss).not.toMatch(/\.kui-(?:root-content|daily-experience|time-aware-greeting|daily-decision)[^}]*margin-inline:\s*-/)
  })

  it("leaves no transform residue after normal or reduced-motion briefing exits", () => {
    expect(tokens).toContain("to { opacity: 1; transform: none; }")
    expect(tokens).toContain("html.kui-briefing-transition-active::view-transition-new(root)")
    expect(tokens).toContain("transform: none !important")
    expect(dailyExperience).toContain("transition.finished.then(clearTransitionState, clearTransitionState)")
    expect(dailyExperience).toContain("root.classList.remove(transitionClass)")
    expect(mobileStyles).toContain(".native-content > .kui-screen-transition { width: 100%; max-width: 100%; min-width: 0; transform: none; }")
  })

  it("shares the same bounded geometry across full, compact and update briefing modes", () => {
    expect(dailyExperience).toContain('className={`kui-morning-briefing is-${mode}')
    expect(dailyExperience).toContain('data-briefing-mode={mode}')
    expect(tokens).toContain(".kui-morning-briefing-inner { width: min(100%, 620px); max-width: 100%; min-width: 0;")
    expect(tokens).toMatch(/\.kui-morning-briefing \.kui-overlay-content \{[\s\S]*?padding-inline-start: var\(--root-content-inline-start\);[\s\S]*?padding-inline-end: var\(--root-content-inline-end\);/)
  })
})
