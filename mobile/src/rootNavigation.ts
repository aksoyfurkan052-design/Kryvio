export const ROOT_TAB_IDS = ["today", "nutrition", "training", "recovery", "coach"] as const

export type RootTabId = (typeof ROOT_TAB_IDS)[number]
export type RootTitleKey = "today" | "nutrition" | "training" | "recoveryNav" | "coach"

export type RootNavigationSnapshot = {
  surface: "root"
  route: `/root/${RootTabId}`
  tabId: RootTabId
  titleKey: RootTitleKey
  contentKey: `root:${RootTabId}`
}

export type AccountNavigationSnapshot = {
  surface: "account"
  route: "/account"
  tabId: null
  titleKey: "account"
  contentKey: "account"
  returnTabId: RootTabId
}

export type AppNavigationSnapshot = RootNavigationSnapshot | AccountNavigationSnapshot

const ROOT_NAVIGATION: Record<RootTabId, RootNavigationSnapshot> = {
  today: root("today", "today"),
  nutrition: root("nutrition", "nutrition"),
  training: root("training", "training"),
  recovery: root("recovery", "recoveryNav"),
  coach: root("coach", "coach"),
}

export function rootNavigation(tabId: RootTabId): RootNavigationSnapshot {
  return ROOT_NAVIGATION[tabId]
}

export function accountNavigation(returnTabId: RootTabId = "today"): AccountNavigationSnapshot {
  return Object.freeze({
    surface: "account",
    route: "/account",
    tabId: null,
    titleKey: "account",
    contentKey: "account",
    returnTabId,
  })
}

export function selectRootNavigation(current: AppNavigationSnapshot, tabId: RootTabId): AppNavigationSnapshot {
  return current.surface === "root" && current.tabId === tabId ? current : rootNavigation(tabId)
}

type FrameScheduler = (callback: FrameRequestCallback) => number
type FrameCanceller = (handle: number) => void

// Android WebView requires the Window receiver for these native methods. Passing
// the methods directly makes the scheduler its receiver and throws "Illegal invocation".
const scheduleBrowserFrame: FrameScheduler = (callback) => globalThis.requestAnimationFrame(callback)
const cancelBrowserFrame: FrameCanceller = (handle) => globalThis.cancelAnimationFrame(handle)

export class RootNavigationScheduler {
  private handle: number | null = null
  private pending: RootTabId | null = null

  constructor(
    private readonly schedule: FrameScheduler = scheduleBrowserFrame,
    private readonly cancelFrame: FrameCanceller = cancelBrowserFrame,
  ) {}

  request(tabId: RootTabId, commit: (tabId: RootTabId) => void) {
    this.pending = tabId
    if (this.handle !== null) return
    this.handle = this.schedule(() => {
      this.handle = null
      const next = this.pending
      this.pending = null
      if (next) commit(next)
    })
  }

  cancel() {
    if (this.handle !== null) this.cancelFrame(this.handle)
    this.handle = null
    this.pending = null
  }
}

function root<TTab extends RootTabId, TTitle extends RootTitleKey>(tabId: TTab, titleKey: TTitle) {
  return Object.freeze({
    surface: "root" as const,
    route: `/root/${tabId}` as const,
    tabId,
    titleKey,
    contentKey: `root:${tabId}` as const,
  })
}
