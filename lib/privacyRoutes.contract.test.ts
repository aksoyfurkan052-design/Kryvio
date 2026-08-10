import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const exportRoute = readFileSync(new URL("../app/api/privacy/export/route.ts", import.meta.url), "utf8")
const deleteRoute = readFileSync(new URL("../app/api/privacy/account/route.ts", import.meta.url), "utf8")

describe("privacy route contracts", () => {
  it("keeps exports authenticated, private, uncached, and independent of paid capabilities", () => {
    expect(exportRoute).toContain("authenticateRequest(request)")
    expect(exportRoute).toContain('"Cache-Control": "private, no-store"')
    expect(exportRoute).toMatch(/buildPrivacyExport\(admin, auth\.user(?:,|\))/)
    expect(exportRoute).not.toMatch(/getEntitlement|resolveProductCapabilities|upgrade_required/)
  })

  it("requires recent authentication, explicit confirmation, and an idempotency key for deletion", () => {
    expect(deleteRoute).toContain("requireIdempotency: true")
    expect(deleteRoute).toContain("hasRecentAuthentication(auth.user.last_sign_in_at)")
    expect(deleteRoute).toContain('z.literal("DELETE KRYVIO")')
    expect(deleteRoute).toContain("removePrivateFeedbackFiles(admin, auth.user.id)")
    expect(deleteRoute).toContain("admin.auth.admin.deleteUser(auth.user.id)")
    expect(deleteRoute).not.toMatch(/getEntitlement|resolveProductCapabilities|upgrade_required/)
  })
})
