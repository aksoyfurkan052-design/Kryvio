import { describe, expect, it } from "vitest"

import { nativePreflight } from "./nativeCors"

describe("native CORS", () => {
  it("allows the platform header used by the Android client", () => {
    const response = nativePreflight(
      new Request("https://kryvio.example/api/app/bootstrap", {
        method: "OPTIONS",
        headers: {
          Origin: "https://localhost",
          "Access-Control-Request-Headers": "authorization,x-kryvio-platform,x-kryvio-timezone",
          "Access-Control-Request-Method": "GET",
        },
      }),
      "GET, OPTIONS",
    )

    expect(response.status).toBe(204)
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("https://localhost")
    expect(response.headers.get("Access-Control-Allow-Headers")).toContain("X-Kryvio-Platform")
    expect(response.headers.get("Access-Control-Allow-Headers")).toContain("X-Kryvio-Timezone")
    expect(response.headers.get("Access-Control-Allow-Headers")).toContain("X-Kryvio-Test-Now")
  })

  it("does not grant CORS access to arbitrary browser origins", () => {
    const response = nativePreflight(
      new Request("https://kryvio.example/api/app/bootstrap", {
        method: "OPTIONS",
        headers: { Origin: "https://attacker.example" },
      }),
      "GET, OPTIONS",
    )

    expect(response.status).toBe(204)
    expect(response.headers.has("Access-Control-Allow-Origin")).toBe(false)
  })
})
