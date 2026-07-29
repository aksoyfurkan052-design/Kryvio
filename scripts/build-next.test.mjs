import { spawnSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const root = resolve(import.meta.dirname, "..")

describe("Next build entry contract", () => {
  it("fails before invoking Next when no environment target is explicit", () => {
    const env = { ...process.env }
    for (const key of [
      "KRYVIO_BUILD_TARGET",
      "VERCEL_ENV",
      "VERCEL_TARGET_ENV",
      "KRYVIO_EXPECTED_SUPABASE_PROJECT_REF",
      "KRYVIO_EXPECTED_PREVIEW_PROJECT_REF",
      "NEXT_PUBLIC_SUPABASE_URL",
      "NEXT_PUBLIC_APP_URL",
      "NEXT_PUBLIC_SITE_URL",
    ]) delete env[key]

    const result = spawnSync(process.execPath, [resolve(root, "scripts/build-next.mjs")], {
      cwd: root,
      env,
      encoding: "utf8",
      windowsHide: true,
    })
    expect(result.status).toBe(1)
    expect(`${result.stdout}\n${result.stderr}`).toContain("build_target_missing_or_invalid")
  })

  it("keeps QA routes outside the normal App Router source tree", () => {
    expect(existsSync(resolve(root, "app/api/env-check/route.ts"))).toBe(false)
    expect(existsSync(resolve(root, "app/debug/page.tsx"))).toBe(false)
    expect(existsSync(resolve(root, "qa/next-app/api/env-check/route.ts"))).toBe(true)
    expect(existsSync(resolve(root, "qa/next-app/debug/page.tsx"))).toBe(true)
    expect(readFileSync(resolve(root, "components/layout/AppShell.tsx"), "utf8"))
      .not.toContain('href: "/debug"')

    const packageJson = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"))
    expect(packageJson.scripts.build).toBe("node scripts/build-next.mjs")
    expect(packageJson.scripts["build:production"]).toContain("build-next.mjs production")
    expect(packageJson.scripts["build:preview"]).toContain("build-next.mjs preview")
  })
})
