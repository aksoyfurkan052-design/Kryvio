import type { SupabaseClient, User } from "@supabase/supabase-js"
import { beforeAll, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

let redactPrivacyRow: typeof import("./privacyData").redactPrivacyRow
let buildPrivacyExport: typeof import("./privacyData").buildPrivacyExport
let PRIVACY_USER_TABLES: typeof import("./privacyData").PRIVACY_USER_TABLES

beforeAll(async () => {
  const privacy = await import("./privacyData")
  redactPrivacyRow = privacy.redactPrivacyRow
  buildPrivacyExport = privacy.buildPrivacyExport
  PRIVACY_USER_TABLES = privacy.PRIVACY_USER_TABLES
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

  it("keeps the original stored food name in privacy exports", () => {
    const result = redactPrivacyRow("meals", {
      id: "meal-1",
      name: "Salatalık Yoğurt",
      nutrition_reference: {
        source: "open_food_facts",
        sourceFoodId: "off:123",
      },
    })
    expect(result).toMatchObject({
      id: "meal-1",
      name: "Salatalık Yoğurt",
    })
  })

  it("scopes every export query to the authenticated account and redacts secrets", async () => {
    const queryScopes: Array<{ table: string; column: string; value: string; limit: number }> = []
    const admin = {
      from(table: string) {
        return {
          select() {
            return {
              eq(column: string, value: string) {
                return {
                  async limit(limit: number) {
                    queryScopes.push({ table, column, value, limit })
                    return {
                      data: [{
                        id: `${table}-row`,
                        [column]: value,
                        nested: { access_token: `${table}-secret` },
                      }],
                      error: null,
                    }
                  },
                }
              },
            }
          },
        }
      },
    } as unknown as SupabaseClient
    const user = {
      id: "qa-account-a",
      email: "redacted@example.invalid",
      created_at: "2026-07-27T08:00:00.000Z",
      last_sign_in_at: "2026-07-27T09:00:00.000Z",
      app_metadata: { providers: ["email"] },
      user_metadata: { locale: "de", name: "QA" },
    } as unknown as User

    const result = await buildPrivacyExport(admin, user)

    expect(queryScopes).toHaveLength(PRIVACY_USER_TABLES.length)
    expect(queryScopes).toEqual(PRIVACY_USER_TABLES.map(([table, column]) => ({
      table,
      column,
      value: user.id,
      limit: 10_000,
    })))
    expect(Object.keys(result.data)).toEqual(PRIVACY_USER_TABLES.map(([table]) => table))
    expect(JSON.stringify(result)).not.toContain("-secret")
    expect(JSON.stringify(result)).not.toContain("qa-account-b")
  })
})
