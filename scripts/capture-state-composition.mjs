import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"

const port = process.env.KRYVIO_CDP_PORT || "9333"
const qaCase = process.env.KRYVIO_STATE_CASE || "cold_offline-en"
const width = Number(process.env.KRYVIO_VIEWPORT_WIDTH || 390)
const height = Number(process.env.KRYVIO_VIEWPORT_HEIGHT || 844)
const deviceScaleFactor = Number(process.env.KRYVIO_DEVICE_SCALE_FACTOR || 1)
const reducedMotion = process.env.KRYVIO_REDUCED_MOTION === "1"
const output = path.resolve(process.env.KRYVIO_SCREENSHOT_OUTPUT || `state-${qaCase}-${width}x${height}.png`)

const pages = await fetch(`http://127.0.0.1:${port}/json/list`).then((response) => response.json())
const page = pages.find((candidate) => candidate.type === "page" && candidate.url.includes("state-visual-qa.html"))

if (!page?.webSocketDebuggerUrl) throw new Error(`No state composition page found on port ${port}`)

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

await call("Page.enable")
await call("Runtime.enable")
await call("Emulation.setDeviceMetricsOverride", {
  width,
  height,
  deviceScaleFactor,
  mobile: true,
  screenWidth: width,
  screenHeight: height,
})
await call("Emulation.setEmulatedMedia", {
  features: [{ name: "prefers-reduced-motion", value: reducedMotion ? "reduce" : "no-preference" }],
})

const url = `http://127.0.0.1:4173/state-visual-qa.html?case=${encodeURIComponent(qaCase)}`
await call("Page.navigate", { url })

for (let attempt = 0; attempt < 80; attempt += 1) {
  const ready = await call("Runtime.evaluate", {
    returnByValue: true,
    expression: `document.readyState === "complete" && Boolean(document.querySelector(".kui-product-state")) && document.fonts.status === "loaded"`,
  })
  if (ready.result.value) break
  await new Promise((resolve) => setTimeout(resolve, 50))
}

const metrics = await call("Runtime.evaluate", {
  returnByValue: true,
  expression: `(() => {
    const state = document.querySelector(".kui-product-state")
    const primary = document.querySelector(".kui-state-actions button:first-child")
    const rect = state?.getBoundingClientRect()
    const primaryRect = primary?.getBoundingClientRect()
    return {
      url: location.href,
      viewport: { width: document.documentElement.clientWidth, height: document.documentElement.clientHeight, devicePixelRatio },
      document: { clientWidth: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth, scrollHeight: document.documentElement.scrollHeight },
      state: rect ? { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: rect.width, height: rect.height, scrollWidth: state.scrollWidth, clientWidth: state.clientWidth } : null,
      primary: primaryRect ? { top: primaryRect.top, bottom: primaryRect.bottom, width: primaryRect.width, height: primaryRect.height, disabled: primary.disabled } : null,
      reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
      horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    }
  })()`,
})

const screenshot = await call("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false })
await mkdir(path.dirname(output), { recursive: true })
await writeFile(output, Buffer.from(screenshot.data, "base64"))
await writeFile(`${output}.json`, `${JSON.stringify(metrics.result.value, null, 2)}\n`, "utf8")

console.log(JSON.stringify({ output, ...metrics.result.value }, null, 2))
socket.close()
