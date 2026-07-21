import type { OfflineQueueScope } from "@kryvio/core"

export type AccountStorageScope = OfflineQueueScope

export function createAccountStorageScope(userId: string, apiUrl: string, supabaseUrl: string): AccountStorageScope {
  const normalizedUserId = userId.trim()
  if (!normalizedUserId) throw new Error("account_scope_user_required")
  return {
    userId: normalizedUserId,
    environment: normalizedOrigin(apiUrl),
    projectId: projectIdentifier(supabaseUrl),
  }
}

export function currentAccountStorageScope(userId: string) {
  return createAccountStorageScope(userId, __KRYVIO_API_URL__, __SUPABASE_URL__)
}

export function accountStorageKey(prefix: string, scope: AccountStorageScope) {
  return `${prefix}:${scopeHash(scope.environment)}:${scopeHash(scope.projectId)}:${scopeHash(scope.userId)}`
}

function normalizedOrigin(value: string) {
  try {
    return new URL(value).origin.toLowerCase()
  } catch {
    const normalized = value.trim().toLowerCase()
    if (!normalized) throw new Error("account_scope_environment_required")
    return normalized
  }
}

function projectIdentifier(value: string) {
  try {
    const hostname = new URL(value).hostname.toLowerCase()
    const projectId = hostname.split(".")[0]
    if (projectId) return projectId
  } catch {}
  const normalized = value.trim().toLowerCase()
  if (!normalized) throw new Error("account_scope_project_required")
  return normalized
}

function scopeHash(value: string) {
  let left = 2166136261
  let right = 2246822507
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index)
    left = Math.imul(left ^ code, 16777619)
    right = Math.imul(right ^ code, 3266489909)
  }
  return `${(left >>> 0).toString(16).padStart(8, "0")}${(right >>> 0).toString(16).padStart(8, "0")}`
}
