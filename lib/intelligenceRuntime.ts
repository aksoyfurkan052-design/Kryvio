import "server-only"

import { resolveRuntimeUsageEnvironment, type UsageEnvironment } from "@/lib/environment/runtimeEnvironment"

export const INTELLIGENCE_V1_RUNTIME_FLAG = "KRYVIO_INTELLIGENCE_V1_ENABLED" as const

export function resolveIntelligenceV1Runtime(
  env: Partial<Pick<NodeJS.ProcessEnv, "VERCEL_ENV" | "NODE_ENV" | typeof INTELLIGENCE_V1_RUNTIME_FLAG>> = process.env,
): UsageEnvironment | null {
  const runtime = resolveRuntimeUsageEnvironment(env)
  if (!runtime || runtime === "production") return null
  return env[INTELLIGENCE_V1_RUNTIME_FLAG] === "true" ? runtime : null
}
