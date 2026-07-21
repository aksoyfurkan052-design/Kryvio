import { beforeAll, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

let redactPrivacyRow: typeof import("./privacyData").redactPrivacyRow

beforeAll(async () => {
  redactPrivacyRow = (await import("./privacyData")).redactPrivacyRow
})

describe("privacy export redaction", () => {
  it("removes encrypted connection credentials", () => {
    const result = redactPrivacyRow("device_connections", {
      id: "connection-1",
      access_token_encrypted: "ciphertext",
      refresh_token_encrypted: "ciphertext-2",
    })
    expect(result).toEqual({ id: "connection-1", access_token_encrypted: "redacted_security_credential", refresh_token_encrypted: "redacted_security_credential", credentials: "redacted_security_credential" })
  })

  it("redacts nested signed references and purchase-token hashes", () => {
    const result = redactPrivacyRow("meals", {
      id: "meal-1",
      nutrition_reference: {
        source: "open_food_facts",
        signed_reference: "signed-secret",
        nested: [{ reference_token: "token", value: 12 }],
      },
      purchase_token_hash: "hash",
    })
    expect(result).toEqual({
      id: "meal-1",
      nutrition_reference: {
        source: "open_food_facts",
        signed_reference: "redacted_security_credential",
        nested: [{ reference_token: "redacted_security_credential", value: 12 }],
      },
      purchase_token_hash: "redacted_security_credential",
    })
  })

  it("does not export provider event identifiers", () => {
    const result = redactPrivacyRow("billing_purchase_events", { provider: "google_play", provider_event_id: "provider-secret", state: "active" })
    expect(result).toEqual({ provider: "google_play", state: "active" })
  })
})
