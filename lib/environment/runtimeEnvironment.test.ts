import { describe, expect, it } from "vitest"
import {
  isUsageEnvironment,
  resolveRuntimeUsageEnvironment,
  RUNTIME_ENVIRONMENTS,
} from "./runtimeEnvironment"

describe("runtime environment resolution", () => {
  it.each(RUNTIME_ENVIRONMENTS)("recognizes VERCEL_ENV=%s", (environment) => {
    expect(resolveRuntimeUsageEnvironment({ VERCEL_ENV: environment, NODE_ENV: "production" })).toBe(environment)
    expect(isUsageEnvironment(environment)).toBe(true)
  })

  it("fails closed for an unknown Vercel environment", () => {
    expect(resolveRuntimeUsageEnvironment({ VERCEL_ENV: "unknown", NODE_ENV: "development" })).toBeNull()
  })

  it("uses only explicit non-production Node environments when VERCEL_ENV is absent", () => {
    expect(resolveRuntimeUsageEnvironment({ VERCEL_ENV: "", NODE_ENV: "development" })).toBe("development")
    expect(resolveRuntimeUsageEnvironment({ VERCEL_ENV: "", NODE_ENV: "test" })).toBe("test")
    expect(resolveRuntimeUsageEnvironment({ VERCEL_ENV: "", NODE_ENV: "production" })).toBeNull()
  })

  it("fails closed when environment values are missing or ambiguous", () => {
    expect(resolveRuntimeUsageEnvironment({})).toBeNull()
    expect(resolveRuntimeUsageEnvironment({ VERCEL_ENV: "   ", NODE_ENV: "production" })).toBeNull()
    expect(isUsageEnvironment("staging")).toBe(false)
  })
})
