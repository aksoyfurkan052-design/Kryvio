import { afterEach, describe, expect, it } from "vitest"
import { gatewayFallbackModels, gatewayModelProviderOptions, gatewayPrivacyOptions, isZeroDataRetentionRequired } from "./gatewayPolicy"

const original = process.env.AI_GATEWAY_ZERO_DATA_RETENTION

afterEach(() => {
  if (original === undefined) delete process.env.AI_GATEWAY_ZERO_DATA_RETENTION
  else process.env.AI_GATEWAY_ZERO_DATA_RETENTION = original
})

describe("gateway privacy policy", () => {
  it("keeps Hobby-compatible no-training protection without requiring paid ZDR", () => {
    delete process.env.AI_GATEWAY_ZERO_DATA_RETENTION
    expect(isZeroDataRetentionRequired()).toBe(false)
    expect(gatewayPrivacyOptions({ user: "user-1", tags: ["feature:test"] })).toEqual({
      user: "user-1",
      tags: ["feature:test"],
      disallowPromptTraining: true,
    })
  })

  it("adds ZDR only when the deployment explicitly requires it", () => {
    process.env.AI_GATEWAY_ZERO_DATA_RETENTION = "required"
    expect(isZeroDataRetentionRequired()).toBe(true)
    expect(gatewayPrivacyOptions({ user: "user-1", tags: [] })).toMatchObject({
      disallowPromptTraining: true,
      zeroDataRetention: true,
    })
  })

  it("normalizes a bounded, unique fallback list without repeating the primary model", () => {
    expect(gatewayFallbackModels(" openai/gpt-5.4, google/gemini-3.1-pro-preview,openai/gpt-5.4,invalid,anthropic/claude-opus-4.8,extra/model ", "openai/gpt-5.4")).toEqual([
      "google/gemini-3.1-pro-preview",
      "anthropic/claude-opus-4.8",
      "extra/model",
    ])
  })

  it("passes model fallbacks through the privacy policy", () => {
    expect(gatewayPrivacyOptions({ user: "user-1", tags: [], models: ["provider/fallback"] })).toMatchObject({
      models: ["provider/fallback"],
      disallowPromptTraining: true,
    })
  })

  it("disables Gemini 2.5 thinking for bounded structured output", () => {
    expect(gatewayModelProviderOptions("google/gemini-2.5-flash", { user: "user-1", tags: [] })).toMatchObject({
      gateway: { disallowPromptTraining: true },
      google: { thinkingConfig: { thinkingBudget: 0 } },
    })
    expect(gatewayModelProviderOptions("openai/gpt-5-mini", { user: "user-1", tags: [] })).not.toHaveProperty("google")
  })
})
