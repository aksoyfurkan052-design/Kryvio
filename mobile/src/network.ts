import { Capacitor, registerPlugin } from "@capacitor/core"

type NativeConnectivityStatus = {
  connected: boolean
}

type KryvioNetworkPlugin = {
  getStatus(): Promise<NativeConnectivityStatus>
}

const nativeNetwork = registerPlugin<KryvioNetworkPlugin>("KryvioNetwork")

export async function isDeviceOffline() {
  if (Capacitor.getPlatform() === "android") {
    try {
      const status = await nativeNetwork.getStatus()
      return !status.connected
    } catch {
      // Keep iOS and browser compatibility until an equivalent native adapter exists.
    }
  }
  return typeof navigator !== "undefined" && !navigator.onLine
}
