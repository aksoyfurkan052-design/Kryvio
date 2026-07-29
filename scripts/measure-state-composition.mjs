const port = process.env.KRYVIO_CDP_PORT || "9333"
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

await call("Runtime.enable")
const result = await call("Runtime.evaluate", {
  returnByValue: true,
  expression: `(() => {
    const selectors = [
      ".kui-product-state",
      ".kui-product-state > div",
      ".kui-product-state strong",
      ".kui-product-state p",
      ".kui-state-actions",
      ".kui-state-actions button:first-child",
    ]
    const viewportWidth = document.documentElement.clientWidth
    const items = selectors.map((selector) => {
      const element = document.querySelector(selector)
      if (!element) return { selector, missing: true }
      const rect = element.getBoundingClientRect()
      const style = getComputedStyle(element)
      return {
        selector,
        left: Number(rect.left.toFixed(2)),
        right: Number(rect.right.toFixed(2)),
        top: Number(rect.top.toFixed(2)),
        bottom: Number(rect.bottom.toFixed(2)),
        width: Number(rect.width.toFixed(2)),
        height: Number(rect.height.toFixed(2)),
        minWidth: style.minWidth,
        overflowWrap: style.overflowWrap,
        overflow: rect.left < 0 || rect.right > viewportWidth || element.scrollWidth > element.clientWidth,
        clientWidth: element.clientWidth,
        scrollWidth: element.scrollWidth,
      }
    })
    return {
      viewportWidth,
      viewportHeight: document.documentElement.clientHeight,
      devicePixelRatio,
      documentClientWidth: document.documentElement.clientWidth,
      documentScrollWidth: document.documentElement.scrollWidth,
      bodyClientWidth: document.body.clientWidth,
      bodyScrollWidth: document.body.scrollWidth,
      items,
      pass: document.documentElement.scrollWidth === document.documentElement.clientWidth && items.every((item) => item.missing || !item.overflow),
    }
  })()`,
})

console.log(JSON.stringify(result.result.value, null, 2))
socket.close()
