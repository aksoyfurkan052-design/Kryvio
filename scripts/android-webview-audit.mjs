import process from "node:process"

const expression = process.argv.slice(2).join(" ")

if (!expression) {
  console.error("Usage: node scripts/android-webview-audit.mjs '<JavaScript expression>'")
  process.exit(1)
}

const targets = await fetch("http://127.0.0.1:9222/json/list").then((response) => response.json())
const target = targets.find((candidate) => candidate.type === "page")

if (!target?.webSocketDebuggerUrl) {
  throw new Error("No inspectable Android WebView page is available on port 9222.")
}

const socket = new WebSocket(target.webSocketDebuggerUrl)
let nextId = 1
const pending = new Map()

socket.addEventListener("message", (event) => {
  const message = JSON.parse(String(event.data))
  const resolve = pending.get(message.id)
  if (!resolve) return
  pending.delete(message.id)
  resolve(message)
})

await new Promise((resolve, reject) => {
  socket.addEventListener("open", resolve, { once: true })
  socket.addEventListener("error", reject, { once: true })
})

const response = await new Promise((resolve) => {
  const id = nextId++
  pending.set(id, resolve)
  socket.send(JSON.stringify({
    id,
    method: "Runtime.evaluate",
    params: { expression, returnByValue: true, awaitPromise: true },
  }))
})

socket.close()

if (response.error || response.result?.exceptionDetails) {
  console.error(JSON.stringify(response, null, 2))
  process.exit(1)
}

console.log(JSON.stringify(response.result.result.value, null, 2))
