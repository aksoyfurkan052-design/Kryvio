import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const source = readFileSync("scripts/start-preview-qa.mjs", "utf8")

describe("Preview QA runtime launcher", () => {
  it("provides ephemeral local-only signing fallbacks for sensitive pulled env values", () => {
    expect(source).toContain("COACH_ACTION_SIGNING_SECRET: runtime.COACH_ACTION_SIGNING_SECRET || randomUUID()")
    expect(source).toContain("COACH_REVIEW_SIGNING_SECRET: runtime.COACH_REVIEW_SIGNING_SECRET || randomUUID()")
  })

  it("invokes the Windows Vercel CLI without shell argument concatenation", () => {
    expect(source).toContain("function vercelCommand()")
    expect(source).toContain("spawnSync(vercel.command")
    expect(source).not.toContain("shell: process.platform")
  })
})
