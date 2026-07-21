import { describe, expect, it } from "vitest"
import { bodyPartToRegion, buildBodyMapHighlights } from "./body-map"

describe("body map", () => {
  it("maps visual body parts to the correct side and view", () => {
    expect(bodyPartToRegion("deltoids", "left", "front")).toBe("left_shoulder")
    expect(bodyPartToRegion("hamstring", "right", "back")).toBe("right_back_thigh")
    expect(bodyPartToRegion("adductors", "right", "front")).toBe("right_front_thigh")
    expect(bodyPartToRegion("adductors", "right", "back")).toBe("right_back_thigh")
    expect(bodyPartToRegion("hands", "left", "front")).toBeNull()
  })

  it("highlights one-sided regions independently", () => {
    expect(buildBodyMapHighlights(["left_shoulder"], "front")).toContainEqual({
      slug: "deltoids",
      side: "left",
    })
  })

  it("merges bilateral selections into one full body-part highlight", () => {
    expect(buildBodyMapHighlights(["left_shoulder", "right_shoulder"], "front")).toContainEqual({
      slug: "deltoids",
      side: undefined,
    })
  })

  it("keeps front and back muscle groups distinct", () => {
    expect(buildBodyMapHighlights(["upper_back"], "front")).toEqual([])
    expect(buildBodyMapHighlights(["upper_back"], "back")).toEqual([
      { slug: "trapezius", side: undefined },
      { slug: "upper-back", side: undefined },
    ])
  })
})
