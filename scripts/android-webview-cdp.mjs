const endpoint = process.env.KRYVIO_CDP_ENDPOINT || "http://127.0.0.1:9223/json"
const command = process.argv[2] || "inspect"
const argument = process.argv.slice(3).join(" ").trim()

const targets = await fetch(endpoint).then((response) => response.json())
const target = targets.find((candidate) => candidate.title === "Kryvio") || targets[0]
if (!target?.webSocketDebuggerUrl) throw new Error("No debuggable Kryvio WebView found")

const socket = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((resolve, reject) => {
  socket.addEventListener("open", resolve, { once: true })
  socket.addEventListener("error", reject, { once: true })
})

let requestId = 0
const pending = new Map()
socket.addEventListener("message", (event) => {
  const message = JSON.parse(event.data)
  if (!message.id || !pending.has(message.id)) return
  pending.get(message.id)(message)
  pending.delete(message.id)
})

function send(method, params = {}) {
  return new Promise((resolve) => {
    const id = ++requestId
    pending.set(id, resolve)
    socket.send(JSON.stringify({ id, method, params }))
  })
}

async function evaluate(expression) {
  const response = await send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
    userGesture: true,
  })
  if (response.result?.exceptionDetails) {
    throw new Error(response.result.exceptionDetails.text || "WebView evaluation failed")
  }
  return response.result?.result?.value
}

if (command === "eval") {
  if (!argument) throw new Error("eval requires a JavaScript expression")
  const result = await evaluate(argument)
  console.log(typeof result === "string" ? result : JSON.stringify(result))
} else if (command === "inspect") {
  const snapshot = await evaluate(`JSON.stringify({
    title: document.title,
    url: location.href,
    text: document.body.innerText.slice(0, 8000),
    buttons: [...document.querySelectorAll("button")].map((element, index) => ({
      index,
      text: element.innerText.trim(),
      ariaLabel: element.getAttribute("aria-label"),
      disabled: element.disabled,
    })),
    links: [...document.querySelectorAll("a")].map((element, index) => ({
      index,
      text: element.innerText.trim(),
      href: element.getAttribute("href"),
    })),
    inputs: [...document.querySelectorAll("input, textarea, select")].map((element, index) => ({
      index,
      type: element.getAttribute("type") || element.tagName.toLowerCase(),
      name: element.getAttribute("name"),
      ariaLabel: element.getAttribute("aria-label"),
      placeholder: element.getAttribute("placeholder"),
    })),
  })`)
  console.log(snapshot)
} else if (command === "click-text" || command === "click-contains") {
  if (!argument) throw new Error(`${command} requires visible text or an aria-label`)
  const contains = command === "click-contains"
  const clicked = await evaluate(`(() => {
    const expected = ${JSON.stringify(argument)}.trim().toLocaleLowerCase()
    const contains = ${JSON.stringify(contains)}
    const elements = [...document.querySelectorAll("button, a, [role=button], [role=tab]")]
    const target = elements.find((element) => {
      const text = (element.innerText || "").trim().toLocaleLowerCase()
      const aria = (element.getAttribute("aria-label") || "").trim().toLocaleLowerCase()
      return contains ? text.includes(expected) || aria.includes(expected) : text === expected || aria === expected
    })
    if (!target) return false
    target.click()
    return true
  })()`)
  if (!clicked) throw new Error(`No interactive element found for: ${argument}`)
  await new Promise((resolve) => setTimeout(resolve, 800))
  console.log(`Clicked: ${argument}`)
} else if (command === "fill-input") {
  const inputIndex = Number(process.argv[3])
  const value = process.argv.slice(4).join(" ")
  if (!Number.isInteger(inputIndex) || inputIndex < 0) throw new Error("fill-input requires a valid input index")
  const filled = await evaluate(`(() => {
    const element = [...document.querySelectorAll("input, textarea, select")][${inputIndex}]
    if (!element) return false
    const prototype = element instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : element instanceof HTMLSelectElement
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype
    const setter = Object.getOwnPropertyDescriptor(prototype, "value")?.set
    setter?.call(element, ${JSON.stringify(value)})
    element.dispatchEvent(new Event("input", { bubbles: true }))
    element.dispatchEvent(new Event("change", { bubbles: true }))
    return true
  })()`)
  if (!filled) throw new Error(`No input found at index ${inputIndex}`)
  console.log(`Filled input ${inputIndex}`)
} else {
  throw new Error(`Unknown command: ${command}`)
}

socket.close()
