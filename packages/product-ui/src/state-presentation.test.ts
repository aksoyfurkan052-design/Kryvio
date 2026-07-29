import { describe, expect, it } from "vitest"
import { classifyProductState, formatProductStateFreshness, getProductStatePresentation, productStateRole } from "./state-presentation"

describe("central product state presentation", () => {
  it("does not present an offline nutrition search as a successful no-result response", () => {
    const offline = getProductStatePresentation({ locale: "en", context: "nutrition_search", kind: "offline" })
    const noResult = getProductStatePresentation({ locale: "en", context: "nutrition_search", kind: "no_result" })

    expect(offline.title).toBe("You're offline")
    expect(offline.body).toContain("saved foods")
    expect(noResult.title).toBe("No matching food found")
    expect(noResult.body).toContain("create a custom food")
    expect(offline).not.toEqual(noResult)
  })

  it("keeps timeout, server, permission, data and authentication failures distinct", () => {
    expect(classifyProductState({ code: "request_timeout" })).toBe("timeout")
    expect(classifyProductState({ code: "provider_unavailable" })).toBe("server_error")
    expect(classifyProductState({ code: "camera_denied" })).toBe("permission_denied")
    expect(classifyProductState({ status: 401 })).toBe("auth_error")
    expect(getProductStatePresentation({ locale: "en", kind: "data_error" }).body).toContain("sign-in remains valid")
  })

  it("keeps cached Today, Recovery, Coach and Health content visible for recoverable failures", () => {
    for (const context of ["today_refresh", "recovery_refresh", "coach", "devices_sync"] as const) {
      expect(getProductStatePresentation({ locale: "en", context, kind: "offline" }).preservesContent).toBe(true)
      expect(getProductStatePresentation({ locale: "en", context, kind: "timeout" }).preservesContent).toBe(true)
    }
    expect(getProductStatePresentation({ locale: "en", context: "coach", kind: "timeout" }).body).toContain("Today recommendation remains available")
  })

  it("marks stale content without presenting it as empty or current", () => {
    const stale = getProductStatePresentation({ locale: "en", context: "devices_sync", kind: "stale" })
    expect(stale.title).toContain("not current")
    expect(stale.preservesContent).toBe(true)
    expect(productStateRole("stale")).toBe("status")
  })

  it("provides localized DE, EN and TR state copy", () => {
    expect(getProductStatePresentation({ locale: "de", context: "food_scan", kind: "server_error" }).body).toContain("nicht als Mahlzeit gespeichert")
    expect(getProductStatePresentation({ locale: "en", context: "food_scan", kind: "server_error" }).body).toContain("not saved as a meal")
    expect(getProductStatePresentation({ locale: "tr", context: "food_scan", kind: "server_error" }).body).toContain("öğün olarak kaydedilmedi")
  })

  it("keeps a cold bootstrap failure distinct from a cached offline notice", () => {
    const cold = getProductStatePresentation({ locale: "en", context: "bootstrap", kind: "offline" })
    const cached = getProductStatePresentation({ locale: "en", context: "today_refresh", kind: "offline" })

    expect(cold.body).toContain("needs a connection")
    expect(cold.body).not.toContain("plan remains visible")
    expect(cached.title).toBe("Today hasn't updated yet")
    expect(cached.body).toContain("plan remains visible")
    expect(cached.preservesContent).toBe(true)
  })

  it("keeps timeout, valid-session data failure and authentication failure explicit", () => {
    expect(getProductStatePresentation({ locale: "en", context: "bootstrap", kind: "timeout" }).body).toContain("sign-in remains valid")
    expect(getProductStatePresentation({ locale: "en", context: "bootstrap", kind: "data_error" }).body).toContain("No local data was changed")
    expect(getProductStatePresentation({ locale: "en", context: "bootstrap", kind: "auth_error" }).title).toContain("session has expired")
  })

  it("localizes cached freshness and reconnect feedback without inventing data", () => {
    const timestamp = "2026-07-22T10:42:00.000Z"
    expect(formatProductStateFreshness("en", timestamp)).toContain("Last known update")
    expect(formatProductStateFreshness("de", timestamp)).toContain("Letzter bekannter Stand")
    expect(formatProductStateFreshness("tr", timestamp)).toContain("Son bilinen güncelleme")
    expect(formatProductStateFreshness("en", "invalid")).toBeNull()
    expect(getProductStatePresentation({ locale: "tr", context: "today_refresh", kind: "reconnected" }).title).toBe("Güncellendi")
    expect(productStateRole("reconnected")).toBe("status")
  })
})
