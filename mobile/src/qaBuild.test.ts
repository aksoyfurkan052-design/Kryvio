import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const mobileRoot = resolve(import.meta.dirname, "..")

describe("Preview QA build contract", () => {
  it("keeps the Preview marker and localhost cleartext exception debug-only", () => {
    const main = readFileSync(resolve(mobileRoot, "src/main.tsx"), "utf8")
    const styles = readFileSync(resolve(mobileRoot, "src/styles.css"), "utf8")
    const qaStyles = readFileSync(resolve(mobileRoot, "src/qa.css"), "utf8")
    const debugManifest = readFileSync(resolve(mobileRoot, "android/app/src/debug/AndroidManifest.xml"), "utf8")
    const releaseManifest = readFileSync(resolve(mobileRoot, "android/app/src/main/AndroidManifest.xml"), "utf8")
    const packageJson = JSON.parse(readFileSync(resolve(mobileRoot, "package.json"), "utf8")) as {
      scripts: Record<string, string>
    }

    expect(packageJson.scripts["build:qa"]).toContain("vite build --mode qa")
    expect(packageJson.scripts["sync:qa"]).toContain("cap sync")
    expect(main).toContain('dataset.kryvioEnvironment = "release"')
    expect(main).toContain('await import("./qaBootstrap")')
    expect(styles).not.toContain('html[data-kryvio-environment="preview"] body::before')
    expect(qaStyles).toContain('html[data-kryvio-environment="preview"] body::before')
    expect(debugManifest).toContain('android:usesCleartextTraffic="true"')
    expect(releaseManifest).toContain('android:usesCleartextTraffic="false"')
  })
})
