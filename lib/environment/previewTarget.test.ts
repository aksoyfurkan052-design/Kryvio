import { describe, expect, it } from "vitest"
import { isExpectedPreviewTarget } from "./previewTarget"

describe("Preview environment check", () => {
  it("confirms only an exact Preview environment and project match", () => {
    const preview = {
      VERCEL_ENV: "preview",
      KRYVIO_EXPECTED_PREVIEW_PROJECT_REF: "preview-ref",
      NEXT_PUBLIC_SUPABASE_URL: "https://preview-ref.supabase.co",
    }

    expect(isExpectedPreviewTarget(preview)).toBe(true)
    expect(isExpectedPreviewTarget({ ...preview, VERCEL_ENV: "production" })).toBe(false)
    expect(isExpectedPreviewTarget({ ...preview, NEXT_PUBLIC_SUPABASE_URL: "https://production-ref.supabase.co" })).toBe(false)
    expect(isExpectedPreviewTarget({ ...preview, KRYVIO_EXPECTED_PREVIEW_PROJECT_REF: "" })).toBe(false)
  })
})
