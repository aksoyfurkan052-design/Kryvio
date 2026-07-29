import { existsSync } from "node:fs"
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { resolve } from "node:path"
import { afterEach, describe, expect, it } from "vitest"
import {
  assertQaRoutesAbsent,
  clearNextBuildOutput,
  materializeQaRoutes,
  removeQaGeneratedNextTypes,
  removeGeneratedQaRoutes,
} from "./qa-route-overlay.mjs"
import { verifyNextBuildGraph } from "./verify-next-build.mjs"

const roots = []

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })))
})

describe("QA route overlay", () => {
  it("materializes Preview routes and removes them without touching their source", async () => {
    const root = await createRoot()
    await materializeQaRoutes(root)

    expect(existsSync(resolve(root, "app/api/env-check/route.ts"))).toBe(true)
    expect(existsSync(resolve(root, "app/debug/page.tsx"))).toBe(true)
    await removeGeneratedQaRoutes(root)
    await expect(assertQaRoutesAbsent(root)).resolves.toBeUndefined()
    expect(existsSync(resolve(root, "qa/next-app/api/env-check/route.ts"))).toBe(true)
  })

  it("refuses to delete an unmanaged route", async () => {
    const root = await createRoot()
    await mkdir(resolve(root, "app/debug"), { recursive: true })
    await writeFile(resolve(root, "app/debug/page.tsx"), "export default function Page() { return null }\n")
    await expect(removeGeneratedQaRoutes(root)).rejects.toThrow("unmanaged_qa_route_present")
  })

  it("requires QA routes only in Preview manifests", async () => {
    const root = await createRoot()
    const manifestRoot = resolve(root, ".next/server")
    await mkdir(manifestRoot, { recursive: true })
    await writeFile(resolve(manifestRoot, "app-paths-manifest.json"), JSON.stringify({
      "/api/env-check/route": "app/api/env-check/route.js",
      "/debug/page": "app/debug/page.js",
    }))

    await expect(verifyNextBuildGraph(root, "preview")).resolves.toMatchObject({
      envCheck: true,
      debug: true,
    })
    await expect(verifyNextBuildGraph(root, "production"))
      .rejects.toThrow("production_build_graph_contains_qa_routes")
  })

  it("removes only generated Next types after a QA build", async () => {
    const root = await createRoot()
    const typesRoot = resolve(root, ".next/types/app/debug")
    await mkdir(typesRoot, { recursive: true })
    await writeFile(resolve(typesRoot, "page.ts"), "export {}\n")
    await removeQaGeneratedNextTypes(root)
    expect(existsSync(resolve(root, ".next/types"))).toBe(false)
    expect(existsSync(resolve(root, "qa/next-app/debug/page.tsx"))).toBe(true)
  })

  it("removes stale build output before switching environment targets", async () => {
    const root = await createRoot()
    const staleCache = resolve(root, ".next/cache/webpack/preview.pack")
    await mkdir(resolve(root, ".next/cache/webpack"), { recursive: true })
    await writeFile(staleCache, "/api/env-check\n")

    await clearNextBuildOutput(root)

    expect(existsSync(resolve(root, ".next"))).toBe(false)
    expect(existsSync(resolve(root, "qa/next-app/debug/page.tsx"))).toBe(true)
  })
})

async function createRoot() {
  const root = await mkdtemp(resolve(tmpdir(), "kryvio-qa-routes-"))
  roots.push(root)
  await mkdir(resolve(root, "qa/next-app/api/env-check"), { recursive: true })
  await mkdir(resolve(root, "qa/next-app/debug"), { recursive: true })
  await writeFile(resolve(root, "qa/next-app/api/env-check/route.ts"), "export const GET = () => null\n")
  await writeFile(resolve(root, "qa/next-app/debug/page.tsx"), "export default function Page() { return null }\n")
  return root
}
