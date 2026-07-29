import { execFileSync } from "node:child_process"
import { writeFileSync } from "node:fs"
import { join } from "node:path"

const outputFlag = process.argv.indexOf("--output")
const outputPath = outputFlag >= 0 ? process.argv[outputFlag + 1] : ""
const runsFlag = process.argv.indexOf("--runs")
const runCount = Math.max(1, Number(runsFlag >= 0 ? process.argv[runsFlag + 1] : 10) || 10)
const adb = process.env.ANDROID_HOME
  ? join(process.env.ANDROID_HOME, "platform-tools", "adb.exe")
  : join(process.env.LOCALAPPDATA || "", "Android", "Sdk", "platform-tools", "adb.exe")

function adbText(...args) {
  return execFileSync(adb, args, { encoding: "utf8" }).trim()
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function connectForPid(pid) {
  try { adbText("forward", "--remove", "tcp:9222") } catch {}
  adbText("forward", "tcp:9222", `localabstract:webview_devtools_remote_${pid}`)
  let target
  for (let attempt = 0; attempt < 40 && !target; attempt += 1) {
    try {
      const targets = await fetch("http://127.0.0.1:9222/json").then((response) => response.json())
      target = targets.find((item) => item.url === "https://localhost/" && item.webSocketDebuggerUrl)
    } catch {}
    if (!target) await sleep(50)
  }
  if (!target) throw new Error("kryvio_webview_target_not_found")
  const socket = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true })
    socket.addEventListener("error", reject, { once: true })
  })
  let id = 0
  const pending = new Map()
  socket.addEventListener("message", (event) => {
    const payload = JSON.parse(String(event.data))
    const waiter = pending.get(payload.id)
    if (!waiter) return
    pending.delete(payload.id)
    if (payload.error) waiter.reject(new Error(payload.error.message))
    else waiter.resolve(payload.result)
  })
  const evaluate = (expression) => new Promise((resolve, reject) => {
    id += 1
    pending.set(id, { resolve, reject })
    socket.send(JSON.stringify({ id, method: "Runtime.evaluate", params: { expression, returnByValue: true } }))
  }).then((result) => result.result.value)
  return { evaluate, close: () => socket.close() }
}

function parseAmStart(output) {
  const value = (name) => Number(output.match(new RegExp(`^${name}:\\s*(\\d+)`, "m"))?.[1] || 0)
  return {
    launchState: output.match(/^LaunchState:\s*(.+)$/m)?.[1]?.trim() || null,
    activityTotalTime: value("TotalTime"),
    activityWaitTime: value("WaitTime"),
  }
}

async function runOnce(index) {
  adbText("shell", "am", "force-stop", "com.kryvio.app")
  await sleep(120)
  const startedAt = performance.now()
  const amOutput = adbText("shell", "am", "start", "-W", "-n", "com.kryvio.app/.MainActivity")
  const activity = parseAmStart(amOutput)
  let pid = ""
  for (let attempt = 0; attempt < 40 && !pid; attempt += 1) {
    pid = adbText("shell", "pidof", "com.kryvio.app")
    if (!pid) await sleep(50)
  }
  const client = await connectForPid(pid.split(/\s+/)[0])
  try {
    let snapshot = null
    let wallUntilInteractive = null
    let firstInteractive = null
    for (let attempt = 0; attempt < 480; attempt += 1) {
      snapshot = await client.evaluate(`(() => ({
        metrics: window.__KRYVIO_STARTUP_METRICS__ || null,
        source: document.querySelector(".native-shell")?.dataset.bootstrapSource || (document.querySelector(".native-cached-shell") ? "cache" : "network"),
        shellVisible: Boolean(document.querySelector(".native-shell")),
        decisionVisible: Boolean(document.querySelector(".kui-daily-decision")),
      }))()`)
      if (wallUntilInteractive === null && snapshot?.metrics?.time_to_interactive !== undefined) {
        wallUntilInteractive = Math.round(performance.now() - startedAt)
        firstInteractive = {
          source: snapshot.source,
          shellVisible: snapshot.shellVisible,
          decisionVisible: snapshot.decisionVisible,
        }
      }
      if (snapshot?.metrics?.time_to_interactive !== undefined && snapshot?.metrics?.bootstrap_network_duration !== undefined) break
      await sleep(25)
    }
    return {
      run: index,
      measuredAt: new Date().toISOString(),
      wallUntilInteractive,
      wallUntilBootstrap: snapshot?.metrics?.bootstrap_network_duration === undefined ? null : Math.round(performance.now() - startedAt),
      firstInteractive,
      ...activity,
      ...snapshot,
    }
  } finally {
    client.close()
  }
}

const runs = []
for (let index = 1; index <= runCount; index += 1) {
  runs.push(await runOnce(index))
  await sleep(180)
}

function summary(values) {
  const sorted = values.filter(Number.isFinite).slice().sort((a, b) => a - b)
  if (!sorted.length) return null
  return { median: sorted[Math.floor(sorted.length / 2)], slowest: sorted.at(-1) }
}

const result = {
  device: adbText("shell", "getprop", "ro.product.model"),
  buildFingerprint: adbText("shell", "getprop", "ro.build.fingerprint"),
  runCount,
  summary: {
    timeToAppShell: summary(runs.map((run) => run.metrics?.time_to_app_shell)),
    timeToFirstMeaningfulContent: summary(runs.map((run) => run.metrics?.time_to_first_meaningful_content)),
    timeToTodayDecision: summary(runs.map((run) => run.metrics?.time_to_today_decision)),
    timeToInteractive: summary(runs.map((run) => run.metrics?.time_to_interactive)),
    bootstrapNetworkDuration: summary(runs.map((run) => run.metrics?.bootstrap_network_duration)),
    activityTotalTime: summary(runs.map((run) => run.activityTotalTime)),
  },
  runs,
}
const serialized = `${JSON.stringify(result, null, 2)}\n`
if (outputPath) writeFileSync(outputPath, serialized)
process.stdout.write(serialized)
