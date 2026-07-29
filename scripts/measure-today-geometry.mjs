const port = process.env.KRYVIO_CDP_PORT || "9222"
const viewportWidthOverride = Number.parseInt(process.env.KRYVIO_VIEWPORT_WIDTH || "", 10)
const viewportHeightOverride = Number.parseInt(process.env.KRYVIO_VIEWPORT_HEIGHT || "780", 10)
const pages = await fetch(`http://127.0.0.1:${port}/json/list`).then((response) => response.json())
const page = pages.find((candidate) => candidate.type === "page" && candidate.webSocketDebuggerUrl)

if (!page) throw new Error(`No debuggable WebView found on port ${port}`)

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

await call("Runtime.enable")
if (Number.isFinite(viewportWidthOverride)) {
  await call("Emulation.setDeviceMetricsOverride", {
    width: viewportWidthOverride,
    height: viewportHeightOverride,
    deviceScaleFactor: 3,
    mobile: true,
  })
}
let ready = false
for (let attempt = 0; attempt < 60; attempt += 1) {
  const readiness = await call("Runtime.evaluate", {
    returnByValue: true,
    expression: `Boolean(document.querySelector(".kui-root-content") && document.querySelector(".kui-screen-transition") && document.querySelector(".kui-time-aware-greeting h1"))`,
  })
  ready = readiness.result.value === true
  if (ready) break
  await new Promise((resolve) => setTimeout(resolve, 250))
}
if (!ready) throw new Error("Today root did not become measurable within 15 seconds")
const result = await call("Runtime.evaluate", {
  returnByValue: true,
  expression: `(() => {
    const selectors = [
      ".kui-root-topbar .kui-topbar-copy h1",
      ".kui-time-aware-greeting h1",
      ".kui-daily-decision-copy > p",
      ".kui-daily-decision h2",
      ".kui-daily-decision-copy > strong",
      ".kui-daily-decision-actions .kui-button:first-child",
      ".kui-readiness-compact",
      ".kui-daily-plan",
    ]
    const viewportWidth = document.documentElement.clientWidth
    const read = (selector) => {
      const element = document.querySelector(selector)
      if (!element) return { selector, missing: true }
      const rect = element.getBoundingClientRect()
      const style = getComputedStyle(element)
      return {
        selector,
        text: (element.textContent || "").trim().replace(/\s+/g, " ").slice(0, 100),
        top: Number(rect.top.toFixed(2)),
        bottom: Number(rect.bottom.toFixed(2)),
        height: Number(rect.height.toFixed(2)),
        left: Number(rect.left.toFixed(2)),
        right: Number(rect.right.toFixed(2)),
        width: Number(rect.width.toFixed(2)),
        lineHeight: Number.parseFloat(style.lineHeight) || null,
        lineCount: Number.parseFloat(style.lineHeight) > 0
          ? Number((rect.height / Number.parseFloat(style.lineHeight)).toFixed(2))
          : null,
        transform: style.transform,
        overflow: rect.left < 0 || rect.right > viewportWidth,
      }
    }
    const root = document.querySelector(".kui-root-content")
    const rootStyle = root ? getComputedStyle(root) : null
    const nativeContent = document.querySelector(".native-content")
    const nativeContentRect = nativeContent?.getBoundingClientRect() ?? null
    const greeting = document.querySelector(".kui-time-aware-greeting h1")
    const greetingRect = greeting?.getBoundingClientRect() ?? null
    const screenTransition = document.querySelector(".kui-screen-transition")
    const items = selectors.map(read)
    const expectedContentLeft = root && rootStyle
      ? root.getBoundingClientRect().left + Number.parseFloat(rootStyle.paddingLeft)
      : null
    const contentItems = items.slice(1).filter((item) => !item.missing)
    return {
      viewportWidth,
      devicePixelRatio,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      bodyScrollWidth: document.body.scrollWidth,
      transitionClassActive: document.documentElement.classList.contains("kui-briefing-transition-active"),
      screenTransitionTransform: screenTransition ? getComputedStyle(screenTransition).transform : null,
      rootPaddingLeft: rootStyle?.paddingLeft ?? null,
      rootPaddingRight: rootStyle?.paddingRight ?? null,
      expectedContentLeft: expectedContentLeft === null ? null : Number(expectedContentLeft.toFixed(2)),
      nativeContent: nativeContent && nativeContentRect ? {
        top: Number(nativeContentRect.top.toFixed(2)),
        bottom: Number(nativeContentRect.bottom.toFixed(2)),
        scrollTop: Number(nativeContent.scrollTop.toFixed(2)),
        scrollHeight: nativeContent.scrollHeight,
        clientHeight: nativeContent.clientHeight,
      } : null,
      rootTop: root ? Number(root.getBoundingClientRect().top.toFixed(2)) : null,
      greetingVertical: greeting && greetingRect ? {
        top: Number(greetingRect.top.toFixed(2)),
        bottom: Number(greetingRect.bottom.toFixed(2)),
        height: Number(greetingRect.height.toFixed(2)),
        clientHeight: greeting.clientHeight,
        scrollHeight: greeting.scrollHeight,
        overflow: nativeContentRect
          ? greetingRect.top < nativeContentRect.top || greetingRect.bottom > nativeContentRect.bottom
          : false,
      } : null,
      hero: (() => {
        const hero = document.querySelector(".kui-daily-decision")?.getBoundingClientRect()
        const primary = document.querySelector(".kui-daily-decision-actions .kui-button:first-child")?.getBoundingClientRect()
        const readiness = document.querySelector(".kui-readiness-compact")?.getBoundingClientRect()
        return hero && primary && readiness ? {
          top: Number(hero.top.toFixed(2)),
          bottom: Number(hero.bottom.toFixed(2)),
          height: Number(hero.height.toFixed(2)),
          primaryTop: Number(primary.top.toFixed(2)),
          primaryHeight: Number(primary.height.toFixed(2)),
          readinessTop: Number(readiness.top.toFixed(2)),
        } : null
      })(),
      items,
      pass: root !== null
        && expectedContentLeft !== null
        && nativeContent !== null
        && nativeContentRect !== null
        && greetingRect !== null
        && greetingRect.top >= nativeContentRect.top - 0.75
        && document.documentElement.scrollWidth === document.documentElement.clientWidth
        && !document.documentElement.classList.contains("kui-briefing-transition-active")
        && contentItems.every((item) => !item.overflow && item.left >= 0 && Math.abs(item.left - expectedContentLeft) <= 0.75),
    }
  })()`,
})

console.log(JSON.stringify(result.result.value, null, 2))
if (Number.isFinite(viewportWidthOverride)) await call("Emulation.clearDeviceMetricsOverride")
socket.close()
