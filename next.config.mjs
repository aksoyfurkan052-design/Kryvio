import { dirname } from "node:path"
import { fileURLToPath } from "node:url"
import { PHASE_PRODUCTION_BUILD } from "next/constants.js"
import { validateBuildEnvironment } from "./scripts/build-environment.mjs"

const projectDir = dirname(fileURLToPath(import.meta.url))

/** @type {import('next').NextConfig} */
export default function createNextConfig(phase) {
  if (phase === PHASE_PRODUCTION_BUILD) {
    validateBuildEnvironment(process.env.KRYVIO_BUILD_TARGET, process.env, { requireQaOverlay: true })
  }

  return {
    reactStrictMode: true,
    poweredByHeader: false,
    outputFileTracingRoot: projectDir,
    transpilePackages: ["@kryvio/core", "@kryvio/product-ui"],
    async headers() {
      return [{
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=(self), usb=()" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
        ],
      }]
    },
    webpack: (config) => {
      config.resolve.alias["@"] = projectDir
      return config
    },
  }
}
