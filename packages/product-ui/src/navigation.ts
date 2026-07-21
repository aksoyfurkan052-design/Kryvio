export const rootDestinations = ["today", "nutrition", "training", "recovery", "coach"] as const

export type RootDestination = (typeof rootDestinations)[number]

export const webRootRoutes: Record<RootDestination, string> = {
  today: "/dashboard",
  nutrition: "/nutrition",
  training: "/workouts",
  recovery: "/recovery",
  coach: "/ai",
}

export function isRootDestination(value: string): value is RootDestination {
  return rootDestinations.includes(value as RootDestination)
}

export function isWebRootRoute(pathname: string) {
  return Object.values(webRootRoutes).includes(normalizePathname(pathname))
}

export function rootDestinationForPath(pathname: string): RootDestination | null {
  const normalized = normalizePathname(pathname)
  const match = rootDestinations.find((destination) => webRootRoutes[destination] === normalized)
  return match ?? null
}

export function shouldShowRootNavigation(input: { pathname?: string; destination?: string; immersive?: boolean; overlayOpen?: boolean }) {
  if (input.immersive || input.overlayOpen) return false
  if (input.destination) return isRootDestination(input.destination)
  return Boolean(input.pathname && isWebRootRoute(input.pathname))
}

function normalizePathname(pathname: string) {
  const clean = pathname.split(/[?#]/, 1)[0].replace(/\/+$/, "")
  return clean || "/"
}

