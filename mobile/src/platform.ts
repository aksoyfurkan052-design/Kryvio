import { App as CapacitorApp } from "@capacitor/app"
import { Browser } from "@capacitor/browser"
import { Camera, MediaTypeSelection } from "@capacitor/camera"
import { Capacitor } from "@capacitor/core"
import { LocalNotifications } from "@capacitor/local-notifications"
import { formatSupplementDose, type PlatformCapabilities, type ProductLocale, type SupplementRoutine } from "@kryvio/core"
import { secureStorage } from "./secureStorage"

const briefingCopy = {
  de: { title: "Dein Kryvio Briefing ist bereit", body: "Öffne deine Daily Decision für Training, Ernährung und Recovery." },
  en: { title: "Your Kryvio briefing is ready", body: "Open your Daily Decision for training, nutrition and recovery." },
  tr: { title: "Kryvio özetin hazır", body: "Antrenman, beslenme ve toparlanma kararını görüntüle." },
} as const

const supplementCopy = {
  de: { title: (name: string) => `Zeit für ${name}`, body: (dose: string) => dose ? `${dose} · In Kryvio als genommen markieren.` : "In Kryvio als genommen oder übersprungen markieren." },
  en: { title: (name: string) => `Time for ${name}`, body: (dose: string) => dose ? `${dose} · Mark it as taken in Kryvio.` : "Mark it as taken or skipped in Kryvio." },
  tr: { title: (name: string) => `${name} zamanı`, body: (dose: string) => dose ? `${dose} · Kryvio'da alındı olarak işaretle.` : "Kryvio'da alındı veya atlandı olarak işaretle." },
} as const

const supplementNotificationIdsKey = "kryvio-supplement-notification-ids:v40"

export const platformCapabilities: PlatformCapabilities = {
  platform: Capacitor.getPlatform() === "ios" ? "ios" : Capacitor.getPlatform() === "android" ? "android" : "web",
  camera: {
    async captureFood(source = "camera") {
      try {
        const photo = source === "gallery"
          ? (await Camera.chooseFromGallery({
              mediaType: MediaTypeSelection.Photo,
              allowMultipleSelection: false,
              limit: 1,
              includeMetadata: true,
              quality: 82,
              targetWidth: 1600,
              targetHeight: 1600,
              correctOrientation: true,
              editable: "no",
            })).results[0]
          : await Camera.takePhoto({
              quality: 82,
              targetWidth: 1600,
              targetHeight: 1600,
              correctOrientation: true,
              saveToGallery: false,
              editable: "no",
            })
        if (!photo) throw new Error("camera_cancelled")
        const dataUrl = await cameraResultDataUrl(photo.webPath, photo.thumbnail)
        const format = imageFormat(photo.metadata?.format, dataUrl)
        return { dataUrl, format }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : ""
        const reason = `${code} ${message}`
        if (/cancel|no.picture.taken/i.test(reason)) throw new Error("camera_cancelled")
        if (/permission|denied/i.test(reason)) throw new Error("camera_denied")
        if (/no.camera|camera.available|unavailable/i.test(reason)) throw new Error("camera_unavailable")
        throw new Error("camera_capture_failed")
      }
    },
  },
  browser: {
    async open(url) { await Browser.open({ url, presentationStyle: "popover" }) },
    async close() { await Browser.close().catch(() => undefined) },
  },
  notifications: {
    async permission() {
      const result = await LocalNotifications.checkPermissions()
      return result.display === "granted" ? "granted" : result.display === "denied" ? "denied" : "prompt"
    },
    async scheduleMorningBriefing(time, locale) {
      const current = await LocalNotifications.checkPermissions()
      const permission = current.display === "granted" ? current : await LocalNotifications.requestPermissions()
      if (permission.display !== "granted") throw new Error("notification_denied")
      const [hour, minute] = parseTime(time)
      const copy = briefingCopy[locale]
      if (Capacitor.getPlatform() === "android") {
        await LocalNotifications.createChannel({ id: "morning-briefing", name: "Morning Briefing", description: "Kryvio Daily Decision", importance: 3, visibility: 1 })
      }
      await LocalNotifications.cancel({ notifications: [{ id: 7310 }] }).catch(() => undefined)
      await LocalNotifications.schedule({ notifications: [{
        id: 7310,
        title: copy.title,
        body: copy.body,
        channelId: "morning-briefing",
        schedule: { on: { hour, minute }, repeats: true },
        extra: { route: "today" },
      }] })
    },
    async cancelMorningBriefing() {
      await LocalNotifications.cancel({ notifications: [{ id: 7310 }] })
    },
    async scheduleSupplementReminders(routines, locale) {
      const enabled = routines.filter((routine) => routine.active && routine.reminderEnabled)
      if (!enabled.length) { await cancelSupplementNotifications(); return }
      const current = await LocalNotifications.checkPermissions()
      const permission = current.display === "granted" ? current : await LocalNotifications.requestPermissions()
      if (permission.display !== "granted") throw new Error("notification_denied")
      if (Capacitor.getPlatform() === "android") await LocalNotifications.createChannel({ id: "supplements", name: "Kryvio Supplements", description: "Daily supplement reminders", importance: 3, visibility: 1 })
      await cancelSupplementNotifications()
      const ids = uniqueNotificationIds(enabled)
      const content = supplementCopy[locale]
      await LocalNotifications.schedule({ notifications: enabled.map((routine, index) => {
        const [hour, minute] = parseTime(routine.reminderTime)
        return { id: ids[index], title: content.title(routine.name), body: content.body(formatSupplementDose(routine.doseAmount, routine.doseUnit) || routine.doseLabel), channelId: "supplements", schedule: { on: { hour, minute }, repeats: true }, extra: { route: "supplements", routineId: routine.id } }
      }) })
      await secureStorage.setItem(supplementNotificationIdsKey, JSON.stringify(ids))
    },
    async cancelSupplementReminders() { await cancelSupplementNotifications() },
    async onAction(handler) {
      const listener = await LocalNotifications.addListener("localNotificationActionPerformed", (event) => handler(String(event.notification.extra?.route || "today")))
      return () => { void listener.remove() }
    },
  },
  lifecycle: {
    async onDeepLink(handler) {
      const listener = await CapacitorApp.addListener("appUrlOpen", ({ url }) => handler(url))
      return () => { void listener.remove() }
    },
    async onResume(handler) {
      const listener = await CapacitorApp.addListener("appStateChange", ({ isActive }) => { if (isActive) handler() })
      return () => { void listener.remove() }
    },
  },
  storage: {
    async get(key) { return secureStorage.getItem(key) },
    async set(key, value) { await secureStorage.setItem(key, value) },
    async remove(key) { await secureStorage.removeItem(key) },
  },
}

async function cameraResultDataUrl(webPath?: string, thumbnail?: string) {
  if (webPath) {
    const response = await fetch(webPath)
    if (!response.ok) throw new Error("camera_read_failed")
    const blob = await response.blob()
    if (!blob.size) throw new Error("camera_read_failed")
    return blobToDataUrl(blob)
  }

  if (thumbnail) {
    return thumbnail.startsWith("data:") ? thumbnail : `data:image/jpeg;base64,${thumbnail}`
  }

  throw new Error("camera_read_failed")
}

function blobToDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error("camera_read_failed"))
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("camera_read_failed"))
    reader.readAsDataURL(blob)
  })
}

function imageFormat(metadataFormat: string | undefined, dataUrl: string): "jpeg" | "png" | "webp" {
  const candidate = (metadataFormat || dataUrl.slice(5, dataUrl.indexOf(";"))).toLowerCase()
  if (candidate.includes("png")) return "png"
  if (candidate.includes("webp")) return "webp"
  return "jpeg"
}

export async function requestMorningBriefing(time: string, locale: ProductLocale) {
  await platformCapabilities.notifications.scheduleMorningBriefing(time, locale)
}

function parseTime(value: string): [number, number] {
  const match = /^(\d{2}):(\d{2})$/.exec(value)
  const hour = match ? Number(match[1]) : 7
  const minute = match ? Number(match[2]) : 30
  return [Math.min(23, Math.max(0, hour)), Math.min(59, Math.max(0, minute))]
}

async function cancelSupplementNotifications() {
  const raw = await secureStorage.getItem(supplementNotificationIdsKey)
  let ids: number[] = []
  try { ids = raw ? JSON.parse(raw).filter((value: unknown) => Number.isInteger(value)) : [] } catch { ids = [] }
  if (ids.length) await LocalNotifications.cancel({ notifications: ids.map((id) => ({ id })) }).catch(() => undefined)
  await secureStorage.removeItem(supplementNotificationIdsKey)
}

function uniqueNotificationIds(routines: SupplementRoutine[]) {
  const used = new Set<number>()
  return routines.map((routine) => {
    let id = 10_000 + (hash(routine.id) % 1_000_000)
    while (used.has(id)) id += 1
    used.add(id)
    return id
  })
}

function hash(value: string) {
  let result = 2166136261
  for (let index = 0; index < value.length; index += 1) result = Math.imul(result ^ value.charCodeAt(index), 16777619)
  return result >>> 0
}
