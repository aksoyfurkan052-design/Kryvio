import { describe, expect, it } from "vitest"
import { hasOnlyAllowedJsonKeys, validateApiRequest } from "./apiSecurityCore"

const requestId = "e33ca64f-7399-4a6e-b5bb-f991ab4e12d4"

describe("secure API guard", () => {
  it("enforces the declared method", () => {
    const request = new Request("https://kryvio.app/api/test", { method: "GET" })
    expect(validateApiRequest(request, { methods: "POST" })).toMatchObject({ ok: false, status: 405 })
  })

  it("rejects untrusted browser origins", () => {
    const request = new Request("https://kryvio.app/api/test", { method: "POST", headers: { origin: "https://attacker.invalid" } })
    expect(validateApiRequest(request, { methods: "POST" })).toMatchObject({ ok: false, status: 403 })
  })

  it("rejects malformed and oversized content lengths", () => {
    const malformed = new Request("https://kryvio.app/api/test", { method: "POST", headers: { "content-length": "abc" } })
    const oversized = new Request("https://kryvio.app/api/test", { method: "POST", headers: { "content-length": "2049" } })
    expect(validateApiRequest(malformed, { methods: "POST", maxBytes: 2048 })).toMatchObject({ ok: false, status: 400 })
    expect(validateApiRequest(oversized, { methods: "POST", maxBytes: 2048 })).toMatchObject({ ok: false, status: 413 })
  })

  it("requires a UUID idempotency key", () => {
    const missing = new Request("https://kryvio.app/api/test", { method: "POST" })
    const valid = new Request("https://kryvio.app/api/test", { method: "POST", headers: { "idempotency-key": requestId } })
    expect(validateApiRequest(missing, { methods: "POST", requireIdempotency: true })).toMatchObject({ ok: false, status: 400 })
    expect(validateApiRequest(valid, { methods: "POST", requireIdempotency: true })).toMatchObject({ ok: true, context: { requestId } })
  })

  it("rejects prototype keys before schema parsing", () => {
    const allowed = ["requestId", "mode"]
    expect(hasOnlyAllowedJsonKeys(JSON.parse('{"requestId":"safe","mode":"confirm"}'), allowed)).toBe(true)
    expect(hasOnlyAllowedJsonKeys(JSON.parse('{"requestId":"safe","mode":"confirm","__proto__":{"polluted":true}}'), allowed)).toBe(false)
    expect(hasOnlyAllowedJsonKeys(JSON.parse('{"requestId":"safe","constructor":{"prototype":{"polluted":true}}}'), allowed)).toBe(false)
    expect(hasOnlyAllowedJsonKeys([], allowed)).toBe(false)
  })
})
