import { describe, expect, it } from "vitest"
import { canonicalHash } from "./intelligenceCanonicalHash"

describe("canonical Intelligence hashing", () => {
  it("is stable across object-key order without normalizing array order", () => {
    expect(canonicalHash({ a: 1, b: [2, 3] })).toBe(canonicalHash({ b: [2, 3], a: 1 }))
    expect(canonicalHash({ a: [2, 3] })).not.toBe(canonicalHash({ a: [3, 2] }))
  })
})
