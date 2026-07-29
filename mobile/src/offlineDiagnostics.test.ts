import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"

const offlineSource = readFileSync(new URL("./offline.ts", import.meta.url), "utf8")
const appSource = readFileSync(new URL("./App.tsx", import.meta.url), "utf8")

describe("physical offline replay diagnostics contract", () => {
  it("exposes only structural queue metadata", () => {
    const diagnostics = offlineSource.slice(offlineSource.indexOf("export async function offlineOperationDiagnostics"), offlineSource.indexOf("export async function clearOfflineOperations"))
    expect(diagnostics).toContain("ownerScopeMatches")
    expect(diagnostics).toContain("environmentScopeMatches")
    expect(diagnostics).toContain("projectScopeMatches")
    expect(diagnostics).toContain("idempotencyKeyPresent")
    expect(diagnostics).not.toContain("access_token")
    expect(diagnostics).not.toContain("notes:")
  })

  it("flushes the queue on a successful foreground reconnect", () => {
    expect(appSource).toContain("await flushOfflineOperations(fresh)")
    expect(appSource.indexOf("await flushOfflineOperations(fresh)")).toBeLessThan(appSource.indexOf("synchronizeRef.current(false, true, fresh"))
  })
})
