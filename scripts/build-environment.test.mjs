import { describe, expect, it } from "vitest"
import {
  BuildEnvironmentError,
  resolveBuildTarget,
  validateBuildEnvironment,
} from "./build-environment.mjs"

function environment(target) {
  const ref = target === "preview" ? "preview-ref" : "production-ref"
  return {
    KRYVIO_BUILD_TARGET: target,
    VERCEL_ENV: target,
    VERCEL_TARGET_ENV: target,
    KRYVIO_EXPECTED_SUPABASE_PROJECT_REF: ref,
    KRYVIO_EXPECTED_PREVIEW_PROJECT_REF: "preview-ref",
    NEXT_PUBLIC_SUPABASE_URL: `https://${ref}.supabase.co`,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
    SUPABASE_SERVICE_ROLE_KEY: "sb_secret_test",
    KRYVIO_RELEASE_MODE: "closed_beta",
    NEXT_PUBLIC_APP_URL: target === "preview"
      ? "https://preview.example.test"
      : "https://app.example.test",
    NEXT_PUBLIC_SITE_URL: target === "preview"
      ? "https://preview.example.test"
      : "https://app.example.test",
    KRYVIO_QA_ROUTE_OVERLAY_READY: target === "preview" ? "1" : "0",
    NEXT_PUBLIC_KRYVIO_AUTH_MODE: target === "production" ? "google_only" : "email_and_google",
  }
}

describe("Next build environment contract", () => {
  it("fails closed without an explicit build target", () => {
    expect(() => resolveBuildTarget(undefined, {})).toThrowError(BuildEnvironmentError)
  })

  it("accepts a consistent Production target", () => {
    expect(validateBuildEnvironment("production", environment("production"), { requireQaOverlay: true }))
      .toMatchObject({ target: "production", appOrigin: "https://app.example.test" })
  })

  it("accepts a consistent Preview target with the QA overlay", () => {
    expect(validateBuildEnvironment("preview", environment("preview"), { requireQaOverlay: true }))
      .toMatchObject({ target: "preview", appOrigin: "https://preview.example.test" })
  })

  it.each([
    ["VERCEL_ENV", "preview"],
    ["VERCEL_TARGET_ENV", "preview"],
    ["KRYVIO_EXPECTED_SUPABASE_PROJECT_REF", "different-ref"],
    ["NEXT_PUBLIC_SUPABASE_URL", "https://preview-ref.supabase.co"],
    ["NEXT_PUBLIC_APP_URL", "http://127.0.0.1:3000"],
    ["NEXT_PUBLIC_SITE_URL", "https://different.example.test"],
    ["KRYVIO_QA_ROUTE_OVERLAY_READY", "1"],
    ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_secret_client_leak"],
    ["SUPABASE_SERVICE_ROLE_KEY", "sb_publishable_not_service"],
    ["KRYVIO_RELEASE_MODE", "preview"],
    ["NEXT_PUBLIC_KRYVIO_AUTH_MODE", "enabled"],
  ])("rejects a mismatched Production %s", (key, value) => {
    expect(() => validateBuildEnvironment("production", {
      ...environment("production"),
      [key]: value,
    }, { requireQaOverlay: true })).toThrowError(BuildEnvironmentError)
  })

  it("rejects Preview without its expected project ref or route overlay", () => {
    expect(() => validateBuildEnvironment("preview", {
      ...environment("preview"),
      KRYVIO_EXPECTED_PREVIEW_PROJECT_REF: "",
    }, { requireQaOverlay: true })).toThrowError("preview_project_ref_mismatch")
    expect(() => validateBuildEnvironment("preview", {
      ...environment("preview"),
      KRYVIO_QA_ROUTE_OVERLAY_READY: "0",
    }, { requireQaOverlay: true })).toThrowError("qa_route_overlay_missing")
  })

  it("requires an explicit Auth mode for Production without changing Preview defaults", () => {
    expect(() => validateBuildEnvironment("production", {
      ...environment("production"),
      NEXT_PUBLIC_KRYVIO_AUTH_MODE: "",
    }, { requireQaOverlay: true })).toThrowError("required_environment_missing:NEXT_PUBLIC_KRYVIO_AUTH_MODE")

    expect(validateBuildEnvironment("preview", {
      ...environment("preview"),
      NEXT_PUBLIC_KRYVIO_AUTH_MODE: "",
    }, { requireQaOverlay: true })).toMatchObject({ authMode: "email_and_google" })
  })
})
