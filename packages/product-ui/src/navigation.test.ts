import { describe, expect, it } from "vitest"
import { isRootDestination, isWebRootRoute, rootDestinationForPath, shouldShowRootNavigation } from "./navigation"

describe("product navigation contract", () => {
  it("recognizes only the five root destinations", () => {
    expect(isRootDestination("today")).toBe(true)
    expect(isRootDestination("coach")).toBe(true)
    expect(isRootDestination("more")).toBe(false)
  })

  it("does not expose root navigation on detail routes", () => {
    expect(isWebRootRoute("/nutrition")).toBe(true)
    expect(isWebRootRoute("/nutrition/meal/123")).toBe(false)
    expect(rootDestinationForPath("/recovery/?checkin=1")).toBe("recovery")
    expect(rootDestinationForPath("/profile")).toBeNull()
  })

  it("hides root navigation while an immersive flow or overlay is open", () => {
    expect(shouldShowRootNavigation({ destination: "today" })).toBe(true)
    expect(shouldShowRootNavigation({ destination: "today", overlayOpen: true })).toBe(false)
    expect(shouldShowRootNavigation({ pathname: "/workouts", immersive: true })).toBe(false)
  })
})
