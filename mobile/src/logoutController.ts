export interface AtomicLogoutDependencies {
  invalidateMemory(): void
  stopAuthRefresh(): void
  clearOfflineQueue(): Promise<void>
  clearHealthRetries(): Promise<void>
  clearAccountPreferences(): Promise<void>
  cancelMorningBriefing(): Promise<void>
  cancelSupplementReminders(): Promise<void>
  clearTemporaryFiles(): Promise<void>
  signOutRemote(): Promise<void>
  signOutLocal(): Promise<void>
}

export type AtomicLogoutErrorCode =
  | "memory_invalidation_failed"
  | "auth_refresh_stop_failed"
  | "offline_queue_cleanup_failed"
  | "health_retry_cleanup_failed"
  | "account_preferences_cleanup_failed"
  | "morning_reminder_cleanup_failed"
  | "supplement_reminder_cleanup_failed"
  | "temporary_file_cleanup_failed"
  | "remote_sign_out_failed"
  | "local_sign_out_failed"

export async function executeAtomicLogout(dependencies: AtomicLogoutDependencies) {
  const cleanupErrors: AtomicLogoutErrorCode[] = []
  try {
    dependencies.invalidateMemory()
  } catch {
    cleanupErrors.push("memory_invalidation_failed")
  }
  try {
    dependencies.stopAuthRefresh()
  } catch {
    cleanupErrors.push("auth_refresh_stop_failed")
  }

  const tasks: Array<[AtomicLogoutErrorCode, () => Promise<void>]> = [
    ["offline_queue_cleanup_failed", dependencies.clearOfflineQueue],
    ["health_retry_cleanup_failed", dependencies.clearHealthRetries],
    ["account_preferences_cleanup_failed", dependencies.clearAccountPreferences],
    ["morning_reminder_cleanup_failed", dependencies.cancelMorningBriefing],
    ["supplement_reminder_cleanup_failed", dependencies.cancelSupplementReminders],
    ["temporary_file_cleanup_failed", dependencies.clearTemporaryFiles],
    ["remote_sign_out_failed", dependencies.signOutRemote],
  ]
  const results = await Promise.allSettled(tasks.map(([, task]) => task()))
  results.forEach((result, index) => {
    if (result.status === "rejected") cleanupErrors.push(tasks[index][0])
  })

  try {
    await dependencies.signOutLocal()
  } catch {
    cleanupErrors.push("local_sign_out_failed")
  }

  return { completed: cleanupErrors.length === 0, cleanupErrors }
}
