export const RUNTIME_ENVIRONMENTS = ["production", "preview", "development", "test", "local"] as const

export type UsageEnvironment = (typeof RUNTIME_ENVIRONMENTS)[number]

const runtimeEnvironments = new Set<string>(RUNTIME_ENVIRONMENTS)

export function isUsageEnvironment(value: unknown): value is UsageEnvironment {
  return typeof value === "string" && runtimeEnvironments.has(value)
}

export function resolveRuntimeUsageEnvironment(
  env: Partial<Pick<NodeJS.ProcessEnv, "VERCEL_ENV" | "NODE_ENV">> = process.env,
): UsageEnvironment | null {
  const vercelEnvironment = String(env.VERCEL_ENV ?? "").trim().toLowerCase()
  if (vercelEnvironment) return isUsageEnvironment(vercelEnvironment) ? vercelEnvironment : null

  const nodeEnvironment = String(env.NODE_ENV ?? "").trim().toLowerCase()
  if (nodeEnvironment === "development") return "development"
  if (nodeEnvironment === "test") return "test"
  return null
}
