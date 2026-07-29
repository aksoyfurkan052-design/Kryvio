import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"
import { ROOT_TAB_IDS, rootNavigation } from "./rootNavigation"

const app = readFileSync(resolve(process.cwd(), "mobile/src/App.tsx"), "utf8")
const foundation = readFileSync(resolve(process.cwd(), "packages/product-ui/src/foundation.tsx"), "utf8")
const productUi = readFileSync(resolve(process.cwd(), "packages/product-ui/src/product-ui.tsx"), "utf8")
const tokens = readFileSync(resolve(process.cwd(), "packages/product-ui/src/tokens.css"), "utf8")

describe("atomic root navigation presentation", () => {
  it.each(ROOT_TAB_IDS)("provides one coherent presentation identity for %s", (tabId) => {
    const navigation = rootNavigation(tabId)
    expect(navigation.route).toBe(`/root/${tabId}`)
    expect(navigation.contentKey).toBe(`root:${tabId}`)
    expect(navigation.tabId).toBe(tabId)
    expect(foundation.match(/data-navigation-key=\{navigationKey\}/g)).toHaveLength(2)
    expect(productUi).toContain("data-content-key={transitionKey}")
  })

  it("derives header, content boundary and bottom navigation from the same snapshot", () => {
    expect(app).toContain("const [navigation, setNavigation] = useState<AppNavigationSnapshot>")
    expect(app).not.toContain("useState<Tab>")
    expect(app).toContain('navigation.surface === "root" ? navigation.contentKey')
    expect(app).toContain("navigationKey={navigation.contentKey}")
    expect(app.match(/navigationKey=\{navigation\.contentKey\}/g)).toHaveLength(2)
    expect(app).toContain("<ScreenTransition transitionKey={contentTransitionKey}>")
    expect(app).toContain("<RootTabContentSkeleton locale={locale} tabId={navigation.tabId} />")
    expect(app).not.toContain('transitionKey={`${tab}:${moreView}`}')
  })

  it("never transitions through a fully transparent root frame and disables motion when requested", () => {
    expect(tokens).toMatch(/\.kui-screen-transition\s*\{[^}]*animation:\s*kui-screen-in 160ms/)
    expect(tokens).toMatch(/@keyframes kui-screen-in\s*\{\s*from\s*\{\s*opacity:\s*\.82;\s*transform:\s*translateY\(4px\);/)
    expect(tokens).not.toMatch(/@keyframes kui-screen-in\s*\{\s*from\s*\{\s*opacity:\s*0(?:[;\s}])/)
    expect(tokens).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.kui-screen-transition[\s\S]*?animation:\s*none/)
  })
})
