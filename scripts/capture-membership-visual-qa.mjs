import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"

const port = process.env.KRYVIO_CDP_PORT || "9334"
const qaPort = process.env.KRYVIO_QA_PORT || "4175"
const qaCase = process.env.KRYVIO_MEMBERSHIP_CASE || "ultra-ready-en"
const width = Number(process.env.KRYVIO_VIEWPORT_WIDTH || 390)
const height = Number(process.env.KRYVIO_VIEWPORT_HEIGHT || 844)
const deviceScaleFactor = Number(process.env.KRYVIO_DEVICE_SCALE_FACTOR || 1)
const reducedMotion = process.env.KRYVIO_REDUCED_MOTION === "1"
const font = ["1.3", "1.5"].includes(process.env.KRYVIO_FONT_SCALE) ? process.env.KRYVIO_FONT_SCALE : "1"
const scrollTarget = process.env.KRYVIO_SCROLL_TARGET || ""
const output = path.resolve(
  process.env.KRYVIO_SCREENSHOT_OUTPUT
    || `output/playwright/membership-premium-2026-07-26/${qaCase}-${width}x${height}.png`,
)

const [plan = "ultra", state = "ready", locale = "en", current = plan] = qaCase.split("-")
const pages = await fetch(`http://127.0.0.1:${port}/json/list`).then((response) => response.json())
const page = pages.find((candidate) => candidate.type === "page" && candidate.webSocketDebuggerUrl)

if (!page?.webSocketDebuggerUrl) throw new Error(`No debuggable Chrome page found on port ${port}`)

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

const url = `http://127.0.0.1:${qaPort}/membership-visual-qa.html?plan=${encodeURIComponent(plan)}&current=${encodeURIComponent(current)}&state=${encodeURIComponent(state)}&locale=${encodeURIComponent(locale)}&font=${encodeURIComponent(font)}`
await call("Page.navigate", { url })

for (let attempt = 0; attempt < 100; attempt += 1) {
  const ready = await call("Runtime.evaluate", {
    returnByValue: true,
    expression: `document.readyState === "complete"
      && Boolean(document.querySelector(".kui-membership-plan-hero"))
      && document.fonts.status === "loaded"`,
  })
  if (ready.result.value) break
  await new Promise((resolve) => setTimeout(resolve, 50))
}

const metrics = await call("Runtime.evaluate", {
  returnByValue: true,
  expression: `(() => {
    const root = document.querySelector(".membership-visual-qa")
    const hero = document.querySelector(".kui-membership-plan-hero")
    const heroSurface = hero?.querySelector(".kui-membership-plan-hero-layer.is-active") || hero
    const tabs = [...document.querySelectorAll('[role="tab"]')]
    const controls = [...document.querySelectorAll("button, a, summary")]
    const rectOf = (element) => {
      const rect = element.getBoundingClientRect()
      return {
        left: Number(rect.left.toFixed(2)),
        right: Number(rect.right.toFixed(2)),
        top: Number(rect.top.toFixed(2)),
        bottom: Number(rect.bottom.toFixed(2)),
        width: Number(rect.width.toFixed(2)),
        height: Number(rect.height.toFixed(2)),
      }
    }
    const pointerChecks = controls.slice(0, 16).map((element) => {
      const rect = element.getBoundingClientRect()
      const x = Math.max(0, Math.min(innerWidth - 1, rect.left + rect.width / 2))
      const y = Math.max(0, Math.min(innerHeight - 1, rect.top + Math.min(rect.height / 2, 12)))
      const hit = document.elementsFromPoint(x, y)
      return {
        label: (element.getAttribute("aria-label") || element.textContent || element.tagName).trim().replace(/\\s+/g, " ").slice(0, 80),
        visible: rect.bottom > 0 && rect.top < innerHeight && rect.width > 0 && rect.height > 0,
        reachable: hit.includes(element) || hit.some((candidate) => element.contains(candidate)),
        topElement: hit[0]?.className || hit[0]?.tagName || null,
      }
    })
    const animations = document.getAnimations().map((animation) => {
      const timing = animation.effect?.getComputedTiming?.()
      return {
        playState: animation.playState,
        duration: timing?.duration ?? null,
        iterations: timing?.iterations ?? null,
      }
    })
    const overflowingElements = [...document.querySelectorAll("body *")]
      .filter((element) => {
        const rect = element.getBoundingClientRect()
        return rect.width > 0 && (rect.left < -0.5 || rect.right > document.documentElement.clientWidth + 0.5)
      })
      .slice(0, 20)
      .map((element) => ({
        tag: element.tagName,
        className: typeof element.className === "string" ? element.className : "",
        rect: rectOf(element),
        text: (element.textContent || "").trim().replace(/\s+/g, " ").slice(0, 100),
      }))
    const heroStyle = heroSurface ? getComputedStyle(heroSurface) : null
    return {
      url: location.href,
      viewport: { width: document.documentElement.clientWidth, height: document.documentElement.clientHeight, devicePixelRatio },
      document: {
        clientWidth: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
        scrollHeight: document.documentElement.scrollHeight,
      },
      selectedTabs: tabs.filter((tab) => tab.getAttribute("aria-selected") === "true").length,
      tabs: tabs.map((tab) => ({
        plan: tab.getAttribute("data-plan"),
        selected: tab.getAttribute("aria-selected"),
        rect: rectOf(tab),
      })),
      hero: hero ? {
        plan: hero.getAttribute("data-plan"),
        rect: rectOf(hero),
        borderColor: heroStyle?.borderColor,
        backgroundImage: heroStyle?.backgroundImage,
        text: (hero.textContent || "").trim().replace(/\\s+/g, " ").slice(0, 260),
      } : null,
      current: document.querySelector(".kui-membership-current")?.getAttribute("data-plan") || null,
      preparedVisible: Boolean(document.querySelector(".kui-membership-prepared")),
      fairUseVisible: Boolean(document.querySelector(".kui-membership-plan-fair-use")),
      providerPriceVisible: Boolean(document.querySelector(".kui-membership-plan-price")),
      reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
      animations,
      infiniteAnimationCount: animations.filter((animation) => animation.iterations === Infinity).length,
      root: root ? rectOf(root) : null,
      horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      overflowingElements,
      pointerChecks,
      pointerChecksPass: pointerChecks.filter((item) => item.visible).every((item) => item.reachable),
    }
  })()`,
})

const selectedTarget = plan === "free" ? "pro" : plan === "pro" ? "ultra" : "free"
const target = await call("Runtime.evaluate", {
  returnByValue: true,
  expression: `(() => {
    const element = document.querySelector('[role="tab"][data-plan="${selectedTarget}"]')
    if (!element) return null
    const rect = element.getBoundingClientRect()
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
  })()`,
})

let interaction = { target: selectedTarget, passed: false }
if (target.result.value) {
  await call("Input.dispatchMouseEvent", { type: "mousePressed", x: target.result.value.x, y: target.result.value.y, button: "left", clickCount: 1 })
  await call("Input.dispatchMouseEvent", { type: "mouseReleased", x: target.result.value.x, y: target.result.value.y, button: "left", clickCount: 1 })
  await new Promise((resolve) => setTimeout(resolve, reducedMotion ? 20 : 220))
  const afterClick = await call("Runtime.evaluate", {
    returnByValue: true,
    expression: `(() => ({
      selected: document.querySelector('[role="tab"][aria-selected="true"]')?.getAttribute("data-plan") || null,
      hero: document.querySelector(".kui-membership-plan-hero")?.getAttribute("data-plan") || null,
    }))()`,
  })
  interaction = {
    target: selectedTarget,
    selected: afterClick.result.value.selected,
    hero: afterClick.result.value.hero,
    passed: afterClick.result.value.selected === selectedTarget && afterClick.result.value.hero === selectedTarget,
  }
}

await call("Page.navigate", { url })
for (let attempt = 0; attempt < 100; attempt += 1) {
  const ready = await call("Runtime.evaluate", {
    returnByValue: true,
    expression: `Boolean(document.querySelector('.kui-membership-plan-hero[data-plan="${plan}"]'))`,
  })
  if (ready.result.value) break
  await new Promise((resolve) => setTimeout(resolve, 40))
}
if (scrollTarget) {
  const selectors = {
    commerce: ".kui-membership-plan-commerce",
    comparison: ".kui-membership-comparison",
    account: ".kui-membership-account-actions",
    paywalls: ".membership-visual-qa-paywalls",
  }
  const selector = selectors[scrollTarget]
  if (!selector) throw new Error(`Unknown KRYVIO_SCROLL_TARGET: ${scrollTarget}`)
  await call("Runtime.evaluate", {
    expression: `document.querySelector(${JSON.stringify(selector)})?.scrollIntoView({ block: "center" })`,
  })
}
await new Promise((resolve) => setTimeout(resolve, reducedMotion ? 40 : 720))

const screenshot = await call("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false })
const report = {
  case: qaCase,
  output,
  interaction,
  ...metrics.result.value,
  passed: metrics.result.value.selectedTabs === 1
    && !metrics.result.value.horizontalOverflow
    && metrics.result.value.pointerChecksPass
    && metrics.result.value.infiniteAnimationCount === 0
    && interaction.passed,
}

await mkdir(path.dirname(output), { recursive: true })
await writeFile(output, Buffer.from(screenshot.data, "base64"))
await writeFile(`${output}.json`, `${JSON.stringify(report, null, 2)}\n`, "utf8")
console.log(JSON.stringify(report, null, 2))
socket.close()
