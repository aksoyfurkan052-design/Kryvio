import { execFileSync } from "node:child_process"
import { readFileSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"

const command = process.argv[2] || "inspect"
const outputFlag = process.argv.indexOf("--output")
const outputPath = outputFlag >= 0 ? process.argv[outputFlag + 1] : ""
const adb = process.env.ANDROID_HOME
  ? join(process.env.ANDROID_HOME, "platform-tools", "adb.exe")
  : join(process.env.LOCALAPPDATA || "", "Android", "Sdk", "platform-tools", "adb.exe")

function adbText(...args) {
  return execFileSync(adb, args, { encoding: "utf8" }).trim()
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function connect() {
  const pid = adbText("shell", "pidof", "com.kryvio.app").split(/\s+/)[0]
  if (!pid) throw new Error("kryvio_process_not_running")
  const socketName = `localabstract:webview_devtools_remote_${pid}`
  try { adbText("forward", "--remove", "tcp:9222") } catch {}
  adbText("forward", "tcp:9222", socketName)
  const targets = await fetch("http://127.0.0.1:9222/json").then((response) => response.json())
  const target = targets.find((item) => item.url === "https://localhost/" && item.webSocketDebuggerUrl)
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
    if (!payload.id) return
    const waiter = pending.get(payload.id)
    if (!waiter) return
    pending.delete(payload.id)
    if (payload.error) waiter.reject(new Error(payload.error.message))
    else waiter.resolve(payload.result)
  })
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    id += 1
    pending.set(id, { resolve, reject })
    socket.send(JSON.stringify({ id, method, params }))
  })
  await send("Runtime.enable")
  const evaluate = async (expression) => {
    const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || "runtime_evaluation_failed")
    return result.result.value
  }
  return { evaluate, close: () => socket.close() }
}

function parseEnv(contents) {
  const values = {}
  for (const rawLine of contents.replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith("#")) continue
    const separator = line.indexOf("=")
    if (separator < 1) continue
    const key = line.slice(0, separator).trim()
    let value = line.slice(separator + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    values[key] = value
  }
  return values
}

async function assertPreviewRuntime(client) {
  const response = await fetch("http://127.0.0.1:3010/api/env-check", { cache: "no-store" })
  const payload = await response.json().catch(() => null)
  if (!response.ok || payload?.previewTargetConfirmed !== true) {
    throw new Error("BLOCKED_TARGET_IS_NOT_CONFIRMED_PREVIEW")
  }
  const marker = await client.evaluate(
    "document.documentElement.dataset.kryvioEnvironment ?? document.body.dataset.kryvioEnvironment ?? null",
  )
  if (marker !== "preview") throw new Error("BLOCKED_ANDROID_BUILD_IS_NOT_PREVIEW")
}

const structuralSnapshotExpression = `(() => {
  const shell = document.querySelector(".native-shell");
  const tabs = [...document.querySelectorAll("[data-kryvio-action^='root-tab:']")].map((element) => {
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return {
      actionId: element.dataset.kryvioAction,
      active: element.getAttribute("aria-current") === "page",
      disabled: element.matches(":disabled") || element.getAttribute("aria-disabled") === "true",
      pointerEvents: style.pointerEvents,
      visibility: style.visibility,
      opacity: style.opacity,
      rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
    };
  });
  return {
    qaAvailable: Boolean(window.__KRYVIO_QA_RUNTIME__),
    route: shell?.dataset.rootRoute || null,
    tabId: shell?.dataset.rootTab || null,
    screenId: shell?.dataset.screenId || null,
    contentKey: shell?.dataset.navigationKey || null,
    locale: shell?.dataset.kryvioLocale || null,
    bootstrapSource: shell?.dataset.bootstrapSource || null,
    navigatorOnline: navigator.onLine,
    cachedTodayVisible: Boolean(document.querySelector(".native-cached-today")),
    decisionVisible: Boolean(document.querySelector(".kui-daily-decision")),
    bootstrapFailureVisible: Boolean(document.querySelector(".native-bootstrap-failure")),
    devicePixelRatio: window.devicePixelRatio,
    overlays: [...document.querySelectorAll("[data-kryvio-overlay][data-overlay-open='true']")].map((element) => element.dataset.kryvioOverlay),
    productStates: [...document.querySelectorAll(".kui-product-state")].map((element) => [...element.classList].find((name) => name.startsWith("kui-state-")) || "unknown"),
    tabs,
  };
})()`

function rootCycle() {
  const tabs = ["today", "nutrition", "training", "recovery", "coach"]
  const adjacency = new Map(tabs.map((from) => [from, tabs.filter((to) => to !== from).slice().reverse()]))
  const stack = ["today"]
  const circuit = []
  while (stack.length) {
    const current = stack.at(-1)
    const next = adjacency.get(current)?.pop()
    if (next) stack.push(next)
    else circuit.push(stack.pop())
  }
  return circuit.reverse()
}

async function inspect(client) {
  return client.evaluate(structuralSnapshotExpression)
}

async function listActions(client) {
  return client.evaluate(`(() => [...document.querySelectorAll("[data-kryvio-action]")].map((element) => {
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return {
      actionId: element.dataset.kryvioAction,
      screenId: element.closest("[data-screen-id]")?.dataset.screenId || null,
      overlayId: element.closest("[data-kryvio-overlay]")?.dataset.kryvioOverlay || null,
      disabled: element.matches(":disabled") || element.getAttribute("aria-disabled") === "true",
      pointerEvents: style.pointerEvents,
      visibility: style.visibility,
      opacity: style.opacity,
      rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
    };
  }).filter((item) => item.rect.width > 0 && item.rect.height > 0))()`)
}

async function listEvents(client) {
  return client.evaluate("window.__KRYVIO_QA_RUNTIME__?.snapshot() ?? []")
}

async function inspectDom(client) {
  return client.evaluate(`(() => ({
    title: document.title,
    environment: document.documentElement.dataset.kryvioEnvironment
      ?? document.body.dataset.kryvioEnvironment
      ?? null,
    headings: [...document.querySelectorAll("h1, h2, h3")]
      .filter((element) => element.getClientRects().length > 0)
      .map((element) => element.textContent?.trim())
      .filter(Boolean),
    inputs: [...document.querySelectorAll("input")]
      .filter((element) => element.getClientRects().length > 0)
      .map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          type: element.type,
          name: element.name,
          autocomplete: element.autocomplete,
          hasValue: Boolean(element.value),
          rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
        };
      }),
    buttons: [...document.querySelectorAll("button")]
      .filter((element) => element.getClientRects().length > 0)
      .map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          text: element.textContent?.trim() || null,
          disabled: element.disabled,
          rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
        };
      })
      .filter((item) => item.text),
  }))()` )
}

async function previewLogin(client, account = "A") {
  await assertPreviewRuntime(client)
  const env = parseEnv(
    readFileSync(resolve(import.meta.dirname, "../../.env.qa.local"), "utf8"),
  )
  const normalizedAccount = String(account).toUpperCase()
  const email = env[`KRYVIO_QA_${normalizedAccount}_EMAIL`]
  const password = env[`KRYVIO_QA_${normalizedAccount}_PASSWORD`]
  if (!email || !password || !["A", "B"].includes(normalizedAccount)) {
    throw new Error("QA_ACCOUNT_CREDENTIALS_NOT_AVAILABLE")
  }

  const result = await client.evaluate(`(async () => {
    const setValue = (element, value) => {
      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        "value",
      )?.set;
      setter?.call(element, value);
      element.dispatchEvent(new Event("input", { bubbles: true }));
      element.dispatchEvent(new Event("change", { bubbles: true }));
    };
    const emailInput = document.querySelector("input[type='email']");
    const passwordInput = document.querySelector("input[type='password']");
    const form = emailInput?.closest("form") ?? passwordInput?.closest("form");
    if (!emailInput || !passwordInput || !form) return { submitted: false, reason: "login_form_missing" };
    setValue(emailInput, ${JSON.stringify(email)});
    setValue(passwordInput, ${JSON.stringify(password)});
    const submit = form.querySelector("button[type='submit']")
      ?? [...form.querySelectorAll("button")].find((button) => /sign in|anmelden|giriş/i.test(button.textContent ?? ""))
      ?? form.querySelector("button");
    if (!submit || submit.disabled) return { submitted: false, reason: "submit_unavailable" };
    if (submit.type === "submit") form.requestSubmit(submit);
    else submit.click();
    return { submitted: true };
  })()`)
  if (!result?.submitted) throw new Error(result?.reason || "preview_login_submit_failed")

  for (let attempt = 0; attempt < 30; attempt += 1) {
    await sleep(500)
    const snapshot = await inspect(client)
    if (snapshot.route || snapshot.screenId || snapshot.bootstrapFailureVisible) {
      return {
        account: normalizedAccount,
        authenticated: Boolean(snapshot.route || snapshot.screenId),
        snapshot,
      }
    }
  }
  throw new Error("preview_login_timed_out")
}

async function tapText(client, text) {
  if (!text) throw new Error("visible_text_required")
  const before = await inspect(client)
  const target = await client.evaluate(`(() => {
    const expected = ${JSON.stringify(text)}.trim().replace(/\\s+/g, " ").toLocaleLowerCase();
    const candidates = [...document.querySelectorAll("button, a, [role='button']")]
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return rect.width > 0
          && rect.height > 0
          && rect.bottom > 0
          && rect.top < innerHeight
          && style.visibility === "visible"
          && style.pointerEvents !== "none";
      });
    const element = candidates.find((candidate) => (
      candidate.textContent?.trim().replace(/\\s+/g, " ").toLocaleLowerCase() === expected
    ));
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    return {
      disabled: element.matches(":disabled") || element.getAttribute("aria-disabled") === "true",
      rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
    };
  })()`)
  if (!target || target.disabled) throw new Error(`visible_action_not_found:${text}`)
  const cssX = target.rect.x + target.rect.width / 2
  const cssY = target.rect.y + target.rect.height / 2
  const hit = await client.evaluate(`window.__KRYVIO_QA_RUNTIME__.hitTest(${cssX}, ${cssY})`)
  adbText(
    "shell",
    "input",
    "tap",
    String(Math.round(cssX * before.devicePixelRatio)),
    String(Math.round(cssY * before.devicePixelRatio)),
  )
  await sleep(700)
  return {
    text,
    hitTag: hit?.clickable?.tag ?? null,
    hitText: hit?.clickable?.text ?? null,
    rect: target.rect,
    before,
    after: await inspect(client),
  }
}

async function invokeText(client, text) {
  if (!text) throw new Error("visible_text_required")
  const result = await client.evaluate(`(() => {
    const expected = ${JSON.stringify(text)}.trim().replace(/\\s+/g, " ").toLocaleLowerCase();
    const element = [...document.querySelectorAll("button, a, [role='button']")].find((candidate) => (
      candidate.getClientRects().length > 0
      && candidate.textContent?.trim().replace(/\\s+/g, " ").toLocaleLowerCase() === expected
    ));
    if (!element) return false;
    element.click();
    return true;
  })()`)
  if (!result) throw new Error(`visible_action_not_found:${text}`)
  await sleep(500)
  return { text, invoked: true, after: await inspectDom(client) }
}

async function tapAction(client, actionId) {
  if (!actionId) throw new Error("action_id_required")
  const before = await inspect(client)
  const actions = await listActions(client)
  const action = actions.find((item) => item.actionId === actionId)
  if (!action) throw new Error(`action_not_found:${actionId}`)
  const cssX = action.rect.x + action.rect.width / 2
  const cssY = action.rect.y + action.rect.height / 2
  const hit = await client.evaluate(`window.__KRYVIO_QA_RUNTIME__.hitTest(${cssX}, ${cssY})`)
  const tapX = Math.round(cssX * before.devicePixelRatio)
  const tapY = Math.round(cssY * before.devicePixelRatio)
  adbText("shell", "input", "tap", String(tapX), String(tapY))
  await sleep(300)
  return {
    actionId,
    hitAction: hit?.clickable?.actionId ?? null,
    before: { route: before.route, tabId: before.tabId, overlays: before.overlays },
    after: await inspect(client),
  }
}

async function tapStatePrimary(client) {
  const before = await inspect(client)
  const target = await client.evaluate(`(() => {
    const element = document.querySelector(".kui-product-state .kui-state-actions button:first-of-type");
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    return {
      disabled: element.matches(":disabled") || element.getAttribute("aria-disabled") === "true",
      rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
    };
  })()`)
  if (!target || target.disabled || target.rect.width <= 0 || target.rect.height <= 0) {
    throw new Error("product_state_primary_not_available")
  }
  const cssX = target.rect.x + target.rect.width / 2
  const cssY = target.rect.y + target.rect.height / 2
  const hit = await client.evaluate(`window.__KRYVIO_QA_RUNTIME__.hitTest(${cssX}, ${cssY})`)
  adbText("shell", "input", "tap", String(Math.round(cssX * before.devicePixelRatio)), String(Math.round(cssY * before.devicePixelRatio)))
  await sleep(300)
  return {
    actionId: "product-state:primary",
    hitTag: hit?.clickable?.tag ?? null,
    before,
    after: await inspect(client),
  }
}

async function runRootTransitions(client) {
  const initial = await inspect(client)
  if (!initial.qaAvailable) throw new Error("qa_runtime_not_enabled")
  if (initial.overlays.length) throw new Error(`overlay_blocks_root_navigation:${initial.overlays.join(",")}`)

  const cycle = rootCycle()
  const targets = [...cycle.slice(1), ...cycle.slice(1), ...cycle.slice(1, 11)]
  if (targets.length !== 50) throw new Error(`invalid_transition_count:${targets.length}`)
  const setup = initial.tabs.find((tab) => tab.actionId === "root-tab:today")
  if (!setup) throw new Error("today_tab_not_found")
  adbText("shell", "input", "tap", String(Math.round((setup.rect.x + setup.rect.width / 2) * initial.devicePixelRatio)), String(Math.round((setup.rect.y + setup.rect.height / 2) * initial.devicePixelRatio)))
  await sleep(250)

  const transitions = []
  for (let index = 0; index < targets.length; index += 1) {
    const target = targets[index]
    const before = await inspect(client)
    const tab = before.tabs.find((item) => item.actionId === `root-tab:${target}`)
    if (!tab) throw new Error(`tab_not_found:${target}`)
    const cssX = tab.rect.x + tab.rect.width / 2
    const cssY = tab.rect.y + tab.rect.height / 2
    const hit = await client.evaluate(`window.__KRYVIO_QA_RUNTIME__.hitTest(${cssX}, ${cssY})`)
    const hitAction = hit?.clickable?.actionId ?? null
    const tapX = Math.round(cssX * before.devicePixelRatio)
    const tapY = Math.round(cssY * before.devicePixelRatio)
    adbText("shell", "input", "tap", String(tapX), String(tapY))
    await sleep(220)
    const after = await inspect(client)
    const active = after.tabs.filter((item) => item.active).map((item) => item.actionId)
    const expectedAction = `root-tab:${target}`
    const coherent = hitAction === expectedAction
      && after.route === `/root/${target}`
      && after.tabId === target
      && after.screenId === target
      && after.contentKey === `root:${target}`
      && active.length === 1
      && active[0] === expectedAction
      && after.overlays.length === 0
    transitions.push({
      index: index + 1,
      from: before.tabId,
      to: target,
      hitAction,
      route: after.route,
      tabId: after.tabId,
      screenId: after.screenId,
      contentKey: after.contentKey,
      active,
      overlays: after.overlays,
      coherent,
    })
  }
  return {
    device: adbText("shell", "getprop", "ro.product.model"),
    buildFingerprint: adbText("shell", "getprop", "ro.build.fingerprint"),
    runAt: new Date().toISOString(),
    requested: targets.length,
    passed: transitions.filter((item) => item.coherent).length,
    failed: transitions.filter((item) => !item.coherent).length,
    transitions,
  }
}

const client = await connect()
try {
  const result = command === "root-tabs"
    ? await runRootTransitions(client)
    : command === "dom"
      ? await inspectDom(client)
      : command === "preview-login"
      ? await previewLogin(client, process.argv[3] || "A")
      : command === "tap-text"
        ? await tapText(client, process.argv[3])
        : command === "invoke-text"
          ? await invokeText(client, process.argv[3])
    : command === "actions"
      ? await listActions(client)
      : command === "events"
        ? await listEvents(client)
      : command === "tap-state-primary"
        ? await tapStatePrimary(client)
      : command === "tap-action"
        ? await tapAction(client, process.argv[3])
        : await inspect(client)
  const serialized = `${JSON.stringify(result, null, 2)}\n`
  if (outputPath) writeFileSync(outputPath, serialized)
  process.stdout.write(serialized)
  if (command === "root-tabs" && result.failed) process.exitCode = 1
} finally {
  client.close()
}
