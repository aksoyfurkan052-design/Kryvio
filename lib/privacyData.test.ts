import type { SupabaseClient, User } from "@supabase/supabase-js"
import { beforeAll, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

let redactPrivacyRow: typeof import("./privacyData").redactPrivacyRow
let buildPrivacyExport: typeof import("./privacyData").buildPrivacyExport
let buildPrivacyExportManifest: typeof import("./privacyData").buildPrivacyExportManifest
let loadPrivacyRows: typeof import("./privacyData").loadPrivacyRows
let privacyExportJsonChunks: typeof import("./privacyData").privacyExportJsonChunks
let PRIVACY_EXPORT_PAGE_SIZE: typeof import("./privacyData").PRIVACY_EXPORT_PAGE_SIZE
let PRIVACY_USER_TABLES: typeof import("./privacyData").PRIVACY_USER_TABLES
let PRIVACY_RELATION_SCOPES: typeof import("./privacyData").PRIVACY_RELATION_SCOPES

beforeAll(async () => {
  const privacy = await import("./privacyData")
  redactPrivacyRow = privacy.redactPrivacyRow
  buildPrivacyExport = privacy.buildPrivacyExport
  buildPrivacyExportManifest = privacy.buildPrivacyExportManifest
  loadPrivacyRows = privacy.loadPrivacyRows
  privacyExportJsonChunks = privacy.privacyExportJsonChunks
  PRIVACY_EXPORT_PAGE_SIZE = privacy.PRIVACY_EXPORT_PAGE_SIZE
  PRIVACY_USER_TABLES = privacy.PRIVACY_USER_TABLES
  PRIVACY_RELATION_SCOPES = privacy.PRIVACY_RELATION_SCOPES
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

  it("includes every account-bound Intelligence V1 object in the export contract", () => {
    const tables = new Set<string>(PRIVACY_USER_TABLES.map(([table]) => table))
    for (const table of ["intelligence_memory_entries", "exercise_response_profiles", "intelligence_decisions", "intelligence_outcomes", "intelligence_snapshots", "kryvio_knowledge_entries", "intelligence_audit_events"]) {
      expect(tables.has(table)).toBe(true)
    }
  })

  it("includes additive onboarding and community operation history", () => {
    const tables = new Set<string>(PRIVACY_USER_TABLES.map(([table]) => table))
    const scopes = new Set<string>(PRIVACY_RELATION_SCOPES.map(([outputKey]) => outputKey))
    expect(tables.has("onboarding_draft_operations")).toBe(true)
    expect(scopes.has("community_relationship_operations_actor")).toBe(true)
    expect(scopes.has("community_relationship_operations_target")).toBe(true)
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
    const queryScopes: Array<{ table: string; column: string; value: string; from: number; to: number }> = []
    const admin = {
      from(table: string) {
        return {
          select() {
            return {
              eq(column: string, value: string) {
                return {
                  async range(from: number, to: number) {
                    queryScopes.push({ table, column, value, from, to })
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

    expect(queryScopes).toHaveLength(PRIVACY_USER_TABLES.length + PRIVACY_RELATION_SCOPES.length)
    expect(queryScopes).toEqual([
      ...PRIVACY_USER_TABLES.map(([table, column]) => ({
      table,
      column,
      value: user.id,
      from: 0,
      to: 999,
      })),
      ...PRIVACY_RELATION_SCOPES.map(([, table, column]) => ({
        table,
        column,
        value: user.id,
        from: 0,
        to: 999,
      })),
    ])
    expect(Object.keys(result.data)).toEqual([
      ...PRIVACY_USER_TABLES.map(([table]) => table),
      ...PRIVACY_RELATION_SCOPES.map(([outputKey]) => outputKey),
    ])
    expect(JSON.stringify(result)).not.toContain("-secret")
    expect(JSON.stringify(result)).not.toContain("qa-account-b")
    expect(result.schemaVersion).toBe(3)
    expect(result.manifest).toMatchObject({
      format: "kryvio-account-export",
      version: 1,
      checksumAlgorithm: "sha256",
      queryCount: PRIVACY_USER_TABLES.length + PRIVACY_RELATION_SCOPES.length,
      totalRecords: PRIVACY_USER_TABLES.length + PRIVACY_RELATION_SCOPES.length,
    })
    expect(result.manifest.sections.intelligence_snapshots.sha256).toMatch(/^[a-f0-9]{64}$/)
    expect(JSON.parse([...privacyExportJsonChunks(result)].join(""))).toEqual(result)
  })

  it("paginates beyond the Supabase response cap without truncating rows", async () => {
    const calls: Array<[number, number]> = []
    const admin = {
      from() {
        return {
          select() {
            return {
              eq() {
                return {
                  async range(from: number, to: number) {
                    calls.push([from, to])
                    const count = from === 0 ? PRIVACY_EXPORT_PAGE_SIZE : 17
                    return { data: Array.from({ length: count }, (_, index) => ({ id: `row-${from + index}` })), error: null }
                  },
                }
              },
            }
          },
        }
      },
    } as unknown as SupabaseClient

    const result = await loadPrivacyRows(admin, "intelligence_decisions", "user_id", "qa-account-a")

    expect(result.rows).toHaveLength(PRIVACY_EXPORT_PAGE_SIZE + 17)
    expect(result.queryCount).toBe(2)
    expect(calls).toEqual([[0, 999], [1000, 1999]])
  })

  it("creates deterministic per-section checksums that change with exported facts", () => {
    const first = buildPrivacyExportManifest({ meals: [{ id: "meal-a", calories: 420 }] })
    const replay = buildPrivacyExportManifest({ meals: [{ id: "meal-a", calories: 420 }] })
    const changed = buildPrivacyExportManifest({ meals: [{ id: "meal-a", calories: 421 }] })
    expect(first.sections.meals).toEqual(replay.sections.meals)
    expect(changed.sections.meals.sha256).not.toBe(first.sections.meals.sha256)
    expect(first.sections.meals.records).toBe(1)
  })
})
