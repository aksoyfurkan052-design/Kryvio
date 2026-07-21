import { Capacitor, registerPlugin } from "@capacitor/core"
import { Preferences } from "@capacitor/preferences"

type SecureStoragePlugin = {
  get(options: { key: string }): Promise<{ value: string | null }>
  set(options: { key: string; value: string }): Promise<void>
  remove(options: { key: string }): Promise<void>
}

const nativeStorage = registerPlugin<SecureStoragePlugin>("SecureStorage")

export const secureStorage = {
  async getItem(key: string) {
    if (!Capacitor.isNativePlatform()) return (await Preferences.get({ key })).value
    const encrypted = await nativeStorage.get({ key })
    if (encrypted.value !== null) return encrypted.value
    const legacy = await Preferences.get({ key })
    if (legacy.value !== null) {
      await nativeStorage.set({ key, value: legacy.value })
      await Preferences.remove({ key })
    }
    return legacy.value
  },
  async setItem(key: string, value: string) {
    if (!Capacitor.isNativePlatform()) return Preferences.set({ key, value })
    await nativeStorage.set({ key, value })
    await Preferences.remove({ key })
  },
  async removeItem(key: string) {
    if (!Capacitor.isNativePlatform()) return Preferences.remove({ key })
    await nativeStorage.remove({ key })
    await Preferences.remove({ key })
  },
}
