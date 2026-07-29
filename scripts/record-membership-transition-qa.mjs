import { mkdir, writeFile } from "node:fs/promises"
import { spawn } from "node:child_process"
import path from "node:path"

const cdpPort = process.env.KRYVIO_CDP_PORT || "9334"
const qaPort = process.env.KRYVIO_QA_PORT || "4175"
const transition = process.env.KRYVIO_MEMBERSHIP_TRANSITION || "free-pro"
const [fromPlan, toPlan] = transition.split("-")
const sequence = (process.env.KRYVIO_MEMBERSHIP_SEQUENCE || `${fromPlan},${toPlan}`).split(",").map((plan) => plan.trim()).filter(Boolean)
const initialPlan = sequence[0]
const finalPlan = sequence.at(-1)
const locale = process.env.KRYVIO_LOCALE || "en"
const currentPlan = process.env.KRYVIO_CURRENT_PLAN || "ultra"
const reducedMotion = process.env.KRYVIO_REDUCED_MOTION === "1"
const stepDelayMs = Number(process.env.KRYVIO_TRANSITION_STEP_DELAY || (reducedMotion ? 70 : 360))
const fontScale = ["1.3", "1.5"].includes(process.env.KRYVIO_FONT_SCALE) ? process.env.KRYVIO_FONT_SCALE : "1"
const width = Number(process.env.KRYVIO_VIEWPORT_WIDTH || 390)
const height = Number(process.env.KRYVIO_VIEWPORT_HEIGHT || 844)
const ffmpeg = process.env.KRYVIO_FFMPEG
const outputDir = path.resolve(process.env.KRYVIO_OUTPUT_DIR || "output/playwright/membership-premium-2026-07-26")
const sequenceSlug = sequence.join("-")
const variantSlug = `${reducedMotion ? "reduced" : "motion"}${fontScale === "1" ? "" : `-font-${fontScale.replace(".", "")}`}`
const output = path.join(outputDir, `${sequenceSlug}-${variantSlug}-60fps.mp4`)
const frameDir = path.join(outputDir, "frames", `${sequenceSlug}-${variantSlug}`)

if (sequence.length < 2 || sequence.some((plan) => !["free", "pro", "ultra"].includes(plan))) {
  throw new Error(`Invalid plan sequence: ${sequence.join(",")}`)
}
if (!ffmpeg) throw new Error("KRYVIO_FFMPEG is required")

const pages = await fetch(`http://127.0.0.1:${cdpPort}/json/list`).then((response) => response.json())
const page = pages.find((candidate) => candidate.type === "page" && candidate.webSocketDebuggerUrl)
if (!page?.webSocketDebuggerUrl) throw new Error(`No debuggable Chrome page found on port ${cdpPort}`)

const socket = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((resolve, reject) => {
  socket.addEventListener("open", resolve, { once: true })
  socket.addEventListener("error", reject, { once: true })
})

let requestId = 0
function call(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++requestId
    const receive = (event) => {
      const message = JSON.parse(event.data)
      if (message.id !== id) return
      socket.removeEventListener("message", receive)
      if (message.error) reject(new Error(JSON.stringify(message.error)))
      else resolve(message.result)
    }
    socket.addEventListener("message", receive)
    socket.send(JSON.stringify({ id, method, params }))
  })
}

await mkdir(frameDir, { recursive: true })
await call("Page.enable")
await call("Runtime.enable")
await call("Emulation.setDeviceMetricsOverride", {
  width,
  height,
  deviceScaleFactor: 1,
  mobile: true,
  screenWidth: width,
  screenHeight: height,
})
await call("Emulation.setEmulatedMedia", {
  features: [{ name: "prefers-reduced-motion", value: reducedMotion ? "reduce" : "no-preference" }],
})

const url = `http://127.0.0.1:${qaPort}/membership-visual-qa.html?plan=${initialPlan}&current=${currentPlan}&state=ready&locale=${locale}&font=${fontScale}`
await call("Page.navigate", { url })
for (let attempt = 0; attempt < 100; attempt += 1) {
  const ready = await call("Runtime.evaluate", {
    returnByValue: true,
    expression: `Boolean(document.querySelector('.kui-membership-plan-hero[data-plan="${initialPlan}"]')) && document.fonts.status === "loaded"`,
  })
  if (ready.result.value) break
  await new Promise((resolve) => setTimeout(resolve, 50))
}
await new Promise((resolve) => setTimeout(resolve, reducedMotion ? 80 : 720))

const frames = []
const writes = []
let recording = true
socket.addEventListener("message", (event) => {
  const message = JSON.parse(event.data)
  if (!recording || message.method !== "Page.screencastFrame") return
  const index = frames.length
  const file = path.join(frameDir, `frame-${String(index).padStart(4, "0")}.jpg`)
  const timestamp = Number(message.params.metadata?.timestamp) || index / 60
  frames.push({ file, timestamp })
  writes.push(writeFile(file, Buffer.from(message.params.data, "base64")))
  socket.send(JSON.stringify({
    id: ++requestId,
    method: "Page.screencastFrameAck",
    params: { sessionId: message.params.sessionId },
  }))
})

await call("Page.startScreencast", {
  format: "jpeg",
  quality: 92,
  maxWidth: width,
  maxHeight: height,
  everyNthFrame: 1,
})
await new Promise((resolve) => setTimeout(resolve, 220))

await call("Runtime.evaluate", {
  expression: `(() => {
    window.__membershipTransitionTrace = []
    const startedAt = performance.now()
    let run = 0
    let wasActive = false
    const sample = () => {
      const hero = document.querySelector(".kui-membership-plan-hero")
      const rect = hero?.getBoundingClientRect()
      const active = hero?.getAttribute("data-transitioning") === "true"
      if (active && !wasActive) run += 1
      const animations = document.getAnimations().map((animation) => ({
        pseudoElement: animation.effect?.pseudoElement || null,
        targetClass: animation.effect?.target?.className || null,
        progress: animation.effect?.getComputedTiming?.().progress ?? null,
      })).filter((item) => item.pseudoElement?.includes("kui-membership-plan-hero") || String(item.targetClass).includes("kui-membership-plan-hero-layer"))
      window.__membershipTransitionTrace.push({
        atMs: Number((performance.now() - startedAt).toFixed(2)),
        run,
        active,
        plan: hero?.getAttribute("data-plan") || null,
        selected: document.querySelector('[role="tab"][aria-selected="true"]')?.getAttribute("data-plan") || null,
        textLength: (hero?.textContent || "").trim().length,
        height: rect ? Number(rect.height.toFixed(2)) : 0,
        animations,
      })
      wasActive = active
      if (performance.now() - startedAt < 2400) requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
  })()`,
})

const stepResults = []
for (const targetPlan of sequence.slice(1)) {
  const target = await call("Runtime.evaluate", {
    returnByValue: true,
    expression: `(() => {
      const element = document.querySelector('[role="tab"][data-plan="${targetPlan}"]')
      if (!element) return null
      const rect = element.getBoundingClientRect()
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
    })()`,
  })
  if (!target.result.value) throw new Error(`Target tab not found: ${targetPlan}`)
  await call("Input.dispatchMouseEvent", { type: "mousePressed", x: target.result.value.x, y: target.result.value.y, button: "left", clickCount: 1 })
  await call("Input.dispatchMouseEvent", { type: "mouseReleased", x: target.result.value.x, y: target.result.value.y, button: "left", clickCount: 1 })
  await new Promise((resolve) => setTimeout(resolve, stepDelayMs))
  const stepState = await call("Runtime.evaluate", {
    returnByValue: true,
    expression: `(() => ({
      target: "${targetPlan}",
      selected: document.querySelector('[role="tab"][aria-selected="true"]')?.getAttribute("data-plan") || null,
      hero: document.querySelector(".kui-membership-plan-hero")?.getAttribute("data-plan") || null,
      transitionActive: document.querySelector(".kui-membership-plan-hero")?.getAttribute("data-transitioning") === "true",
    }))()`,
  })
  stepResults.push(stepState.result.value)
}
await new Promise((resolve) => setTimeout(resolve, reducedMotion ? 260 : 520))
await call("Page.stopScreencast")
recording = false
await Promise.all(writes)

const finalState = await call("Runtime.evaluate", {
  returnByValue: true,
  expression: `(() => ({
    selected: document.querySelector('[role="tab"][aria-selected="true"]')?.getAttribute("data-plan") || null,
    hero: document.querySelector(".kui-membership-plan-hero")?.getAttribute("data-plan") || null,
    trace: window.__membershipTransitionTrace || [],
  }))()`,
})
if (finalState.result.value.selected !== finalPlan || finalState.result.value.hero !== finalPlan) {
  throw new Error(`Transition did not settle on ${finalPlan}: ${JSON.stringify({
    selected: finalState.result.value.selected,
    hero: finalState.result.value.hero,
    stepResults,
  })}`)
}
if (frames.length < 2) throw new Error(`Screencast produced only ${frames.length} frame(s)`)

const concat = frames.map((frame, index) => {
  const next = frames[index + 1]
  const duration = next ? Math.max(1 / 120, Math.min(0.25, next.timestamp - frame.timestamp)) : 0.25
  return `file '${ffmpegPath(frame.file)}'\nduration ${duration.toFixed(6)}`
})
concat.push(`file '${ffmpegPath(frames.at(-1).file)}'`)
const concatFile = path.join(frameDir, "frames.txt")
await writeFile(concatFile, `${concat.join("\n")}\n`, "utf8")

await run(ffmpeg, [
  "-y",
  "-f", "concat",
  "-safe", "0",
  "-i", concatFile,
  "-vf", "fps=60,format=yuv420p",
  "-c:v", "libx264",
  "-preset", "medium",
  "-crf", "20",
  "-movflags", "+faststart",
  output,
])

const trace = finalState.result.value.trace
const activeRuns = new Map()
for (const sample of trace.filter((entry) => entry.active)) {
  const samples = activeRuns.get(sample.run) || []
  samples.push(sample)
  activeRuns.set(sample.run, samples)
}
const runHeightDeltas = [...activeRuns.entries()].map(([run, samples]) => ({
  run,
  samples: samples.length,
  heightDelta: Number((Math.max(...samples.map((sample) => sample.height)) - Math.min(...samples.map((sample) => sample.height))).toFixed(2)),
  settleHeightDelta: (() => {
    const lastActiveIndex = trace.findLastIndex((sample) => sample.run === run && sample.active)
    const settled = trace.slice(lastActiveIndex + 1).find((sample) => sample.run === run && !sample.active)
    return settled ? Number(Math.abs(settled.height - samples.at(-1).height).toFixed(2)) : null
  })(),
}))
const report = {
  transition,
  sequence,
  stepResults,
  reducedMotion,
  fontScale,
  output,
  frameCount: frames.length,
  sourceDurationSeconds: Number((frames.at(-1).timestamp - frames[0].timestamp).toFixed(3)),
  outputFrameRate: 60,
  finalState: {
    selected: finalState.result.value.selected,
    hero: finalState.result.value.hero,
  },
  transitionTrace: {
    samples: trace.length,
    activeSamples: trace.filter((sample) => sample.active).length,
    blankHeroSamples: trace.filter((sample) => sample.active && sample.textLength < 24).length,
    selectedHeroMismatchSamples: trace.filter((sample) => sample.selected !== sample.plan).length,
    runHeightDeltas,
    maxHeightDelta: runHeightDeltas.length ? Math.max(...runHeightDeltas.map((item) => item.heightDelta)) : 0,
    maxSettleHeightDelta: runHeightDeltas.some((item) => item.settleHeightDelta !== null)
      ? Math.max(...runHeightDeltas.map((item) => item.settleHeightDelta ?? 0))
      : 0,
  },
}
await writeFile(`${output}.json`, `${JSON.stringify(report, null, 2)}\n`, "utf8")
console.log(JSON.stringify(report, null, 2))
socket.close()

function ffmpegPath(value) {
  return value.replaceAll("\\", "/").replaceAll("'", "'\\''")
}

function run(file, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(file, args, { stdio: ["ignore", "pipe", "pipe"] })
    let stderr = ""
    child.stderr.on("data", (chunk) => { stderr += chunk })
    child.on("error", reject)
    child.on("close", (code) => {
      if (code === 0) resolve()
      else reject(new Error(`FFmpeg exited ${code}: ${stderr.slice(-1200)}`))
    })
  })
}
