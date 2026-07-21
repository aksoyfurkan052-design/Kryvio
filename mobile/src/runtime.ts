import { Capacitor } from "@capacitor/core"

export function apiBase() {
  return __KRYVIO_API_URL__.replace(/\/$/, "")
}

export function apiPlatform() {
  const platform = Capacitor.getPlatform()
  return platform === "android" || platform === "ios" ? platform : "web"
}
