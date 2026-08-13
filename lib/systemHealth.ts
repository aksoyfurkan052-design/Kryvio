export type SystemHealthSnapshot = {
  status: "ok" | "degraded"
  checks: {
    api: "ok"
    database: "ok" | "unavailable"
  }
  checkedAt: string
}

export async function buildSystemHealthSnapshot(databaseProbe: () => Promise<void>, now = new Date(), timeoutMs = 2_000): Promise<SystemHealthSnapshot> {
  const database = await withTimeout(databaseProbe(), timeoutMs).then(() => "ok" as const).catch(() => "unavailable" as const)
  return {
    status: database === "ok" ? "ok" : "degraded",
    checks: { api: "ok", database },
    checkedAt: now.toISOString(),
  }
}

function withTimeout<T>(operation: Promise<T>, timeoutMs: number) {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("health_probe_timeout")), timeoutMs)
    operation.then(
      (value) => { clearTimeout(timer); resolve(value) },
      (error) => { clearTimeout(timer); reject(error) },
    )
  })
}
