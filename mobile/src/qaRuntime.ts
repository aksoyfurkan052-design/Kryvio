import type { ActionStateEvent } from "./actionState"

const MAX_EVENTS = 500

export type QaRuntimeEvent = {
  sequence: number
  at: number
  kind: "pointer_down" | "click" | "action_state" | "navigation" | "lifecycle"
  route: string | null
  screenId: string | null
  actionId: string | null
  phase?: ActionStateEvent["phase"]
  requestId?: string
  result?: ActionStateEvent["result"]
  navigationTarget?: string
  overlayStack: string[]
  trusted?: boolean
}

export type QaHitTarget = {
  tag: string
  actionId: string | null
  screenId: string | null
  overlayId: string | null
  disabled: boolean
  inert: boolean
  ariaHidden: boolean
  pointerEvents: string
  zIndex: string
  opacity: string
  visibility: string
  display: string
  rect: { x: number; y: number; width: number; height: number }
}

export class QaEventBuffer {
  private sequence = 0
  private events: QaRuntimeEvent[] = []

  append(event: Omit<QaRuntimeEvent, "sequence">) {
    this.sequence += 1
    const next = Object.freeze({ ...event, sequence: this.sequence, overlayStack: [...event.overlayStack] })
    this.events = [...this.events, next].slice(-MAX_EVENTS)
    return next
  }

  snapshot() {
    return this.events.map((event) => ({ ...event, overlayStack: [...event.overlayStack] }))
  }

  clear() {
    this.events = []
  }
}

type QaRuntimeApi = {
  snapshot: () => QaRuntimeEvent[]
  clear: () => void
  hitTest: (x: number, y: number) => { top: QaHitTarget | null; clickable: QaHitTarget | null; stack: QaHitTarget[] }
  offlineQueue: () => Promise<QaOfflineQueueSummary>
  testClock: () => Promise<QaTestClockState>
  setTestClock: (instant: string) => Promise<QaTestClockState>
  clearTestClock: () => Promise<QaTestClockState>
}

export type QaOfflineQueueSummary = {
  count: number
  operations: Array<{
    operationType: string
    ownerScopeMatches: boolean
    environmentScopeMatches: boolean
    projectScopeMatches: boolean
    idempotencyKeyPresent: boolean
    dayKey: string | null
    retryCount: number
    terminal: "pending" | "retry_pending"
  }>
}

export type QaTestClockState = {
  active: boolean
  instant: string | null
}

export type QaRuntimeControls = {
  offlineQueue: () => Promise<QaOfflineQueueSummary>
  testClock: () => Promise<QaTestClockState>
  setTestClock: (instant: string) => Promise<QaTestClockState>
  clearTestClock: () => Promise<QaTestClockState>
}

let activeBuffer: QaEventBuffer | null = null
let activeControls: QaRuntimeControls | null = null

export function configureQaRuntimeControls(controls: QaRuntimeControls | null) {
  activeControls = controls
}

export function installKryvioQaRuntime(enabled: boolean) {
  if (!enabled || typeof window === "undefined" || typeof document === "undefined") return () => undefined
  if (activeBuffer) return () => undefined

  const buffer = new QaEventBuffer()
  activeBuffer = buffer
  const recordPointer = (event: PointerEvent | MouseEvent) => {
    const target = event.target instanceof Element ? event.target : null
    buffer.append(runtimeEvent(event.type === "pointerdown" ? "pointer_down" : "click", target, { trusted: event.isTrusted }))
  }
  document.addEventListener("pointerdown", recordPointer, true)
  document.addEventListener("click", recordPointer, true)

  const api: QaRuntimeApi = Object.freeze({
    snapshot: () => buffer.snapshot(),
    clear: () => buffer.clear(),
    hitTest,
    offlineQueue: () => activeControls?.offlineQueue() ?? Promise.resolve({ count: 0, operations: [] }),
    testClock: () => activeControls?.testClock() ?? Promise.resolve({ active: false, instant: null }),
    setTestClock: (instant) => activeControls?.setTestClock(instant) ?? Promise.reject(new Error("qa_runtime_controls_unavailable")),
    clearTestClock: () => activeControls?.clearTestClock() ?? Promise.resolve({ active: false, instant: null }),
  })
  Object.defineProperty(window, "__KRYVIO_QA_RUNTIME__", {
    configurable: true,
    enumerable: false,
    value: api,
    writable: false,
  })

  return () => {
    document.removeEventListener("pointerdown", recordPointer, true)
    document.removeEventListener("click", recordPointer, true)
    activeBuffer = null
    activeControls = null
    delete window.__KRYVIO_QA_RUNTIME__
  }
}

export function recordQaAction(event: ActionStateEvent) {
  activeBuffer?.append(runtimeEvent("action_state", null, {
    actionId: event.actionId,
    phase: event.phase,
    requestId: event.requestId,
    result: event.result,
  }))
}

export function recordQaNavigation(navigationTarget: string, phase: "pending" | "success" | "cancelled") {
  activeBuffer?.append(runtimeEvent("navigation", null, {
    actionId: "root-navigation",
    navigationTarget,
    phase,
    result: phase === "success" ? "success" : phase === "cancelled" ? "cancelled" : undefined,
  }))
}

export function recordQaLifecycle(actionId: string, phase: ActionStateEvent["phase"], result?: ActionStateEvent["result"]) {
  activeBuffer?.append(runtimeEvent("lifecycle", null, { actionId, phase, result }))
}

function runtimeEvent(
  kind: QaRuntimeEvent["kind"],
  target: Element | null,
  input: Partial<Omit<QaRuntimeEvent, "sequence" | "at" | "kind" | "route" | "overlayStack">> = {},
): Omit<QaRuntimeEvent, "sequence"> {
  const shell = document.querySelector<HTMLElement>(".native-shell")
  const action = target?.closest<HTMLElement>("[data-kryvio-action]")
  const screen = target?.closest<HTMLElement>("[data-screen-id]")
  return {
    at: typeof performance === "undefined" ? Date.now() : performance.now(),
    kind,
    route: shell?.dataset.rootRoute ?? null,
    screenId: input.screenId ?? screen?.dataset.screenId ?? shell?.dataset.screenId ?? null,
    actionId: input.actionId ?? action?.dataset.kryvioAction ?? null,
    phase: input.phase,
    requestId: input.requestId,
    result: input.result,
    navigationTarget: input.navigationTarget,
    overlayStack: overlayStack(),
    trusted: input.trusted,
  }
}

function overlayStack() {
  return Array.from(document.querySelectorAll<HTMLElement>("[data-kryvio-overlay][data-overlay-open='true']"))
    .map((element) => element.dataset.kryvioOverlay)
    .filter((value): value is string => Boolean(value))
}

function hitTest(x: number, y: number) {
  const elements = typeof document.elementsFromPoint === "function" ? document.elementsFromPoint(x, y) : []
  const stack = elements.slice(0, 12).map(describeTarget)
  const clickableElement = elements.find((element) => {
    const target = element.closest<HTMLElement>("button, a[href], input, select, textarea, [role='button'], [role='tab'], [data-kryvio-action]")
    return Boolean(target && !target.matches(":disabled") && target.getAttribute("aria-disabled") !== "true")
  })
  return {
    top: stack[0] ?? null,
    clickable: clickableElement ? describeTarget(clickableElement) : null,
    stack,
  }
}

function describeTarget(element: Element): QaHitTarget {
  const html = element as HTMLElement
  const style = window.getComputedStyle(html)
  const rect = html.getBoundingClientRect()
  return {
    tag: html.tagName.toLowerCase(),
    actionId: html.closest<HTMLElement>("[data-kryvio-action]")?.dataset.kryvioAction ?? null,
    screenId: html.closest<HTMLElement>("[data-screen-id]")?.dataset.screenId ?? null,
    overlayId: html.closest<HTMLElement>("[data-kryvio-overlay]")?.dataset.kryvioOverlay ?? null,
    disabled: html.matches(":disabled") || html.getAttribute("aria-disabled") === "true",
    inert: html.inert || Boolean(html.closest("[inert]")),
    ariaHidden: html.getAttribute("aria-hidden") === "true" || Boolean(html.closest("[aria-hidden='true']")),
    pointerEvents: style.pointerEvents,
    zIndex: style.zIndex,
    opacity: style.opacity,
    visibility: style.visibility,
    display: style.display,
    rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
  }
}

declare global {
  interface Window {
    __KRYVIO_QA_RUNTIME__?: QaRuntimeApi
  }
}
