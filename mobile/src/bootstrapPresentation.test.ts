import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const presentation = readFileSync(resolve(process.cwd(), "mobile/src/bootstrapPresentation.tsx"), "utf8")
const app = readFileSync(resolve(process.cwd(), "mobile/src/App.tsx"), "utf8")
const styles = readFileSync(resolve(process.cwd(), "mobile/src/styles.css"), "utf8")

describe("mobile cold-start presentation", () => {
  it("renders structural Today placeholders instead of an isolated spinner", () => {
    for (const slot of ["greeting", "decision", "cta", "readiness", "daily-plan"]) {
      expect(presentation).toContain(`data-bootstrap-slot="${slot}"`)
    }
    expect(app).not.toContain('<Centered><Loader2 className="spin" /><p>{c.loading}</p></Centered>')
    expect(app).toContain("<TodayBootstrapShell locale={locale} />")
  })

  it("keeps cached Today stale, account checked, and retryable", () => {
    expect(app).toContain("readMobileTodayCache")
    expect(app).toContain("cache.payload.truth.lastUpdatedAt")
    expect(app).toContain('context="today_refresh"')
    expect(app).toContain("latestSessionRef.current?.user.id === sessionAtStart.user.id")
    expect(app).toContain('failure.code === "unauthorized"')
  })

  it("removes the fixed intro delay from the critical path and respects reduced motion", () => {
    expect(app).not.toContain("introStatic ? 1500 : 3500")
    expect(app).not.toContain("if (introOpen) return")
    expect(styles).toContain("@media (prefers-reduced-motion: reduce)")
    expect(styles).toContain(".native-today-bootstrap-skeleton i::after")
  })
})
