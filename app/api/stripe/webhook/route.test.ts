import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const routeSource = readFileSync(new URL("./route.ts", import.meta.url), "utf8")

describe("Stripe webhook persistence contract", () => {
  it("claims, applies and finishes through the service-only ordered RPCs", () => {
    expect(routeSource).toContain('admin.rpc("v56_claim_stripe_event"')
    expect(routeSource).toContain('admin.rpc("v56_apply_stripe_subscription_event"')
    expect(routeSource).toContain('admin.rpc("v56_finish_stripe_event"')
  })

  it("does not write subscription or event ordering directly from the client route", () => {
    expect(routeSource).not.toMatch(/\.from\("stripe_events"\)\.(insert|update|upsert)/)
    expect(routeSource).not.toMatch(/\.from\("subscriptions"\)\.(insert|update|upsert)/)
  })

  it("binds the provider timestamp and environment to every ordered mutation", () => {
    expect(routeSource).toContain("p_provider_created_at: eventCreatedAt")
    expect(routeSource).toContain("p_event_created_at: event.eventCreatedAt")
    expect(routeSource).toContain("p_environment_key: event.environmentKey")
  })
})
