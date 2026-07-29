import type { ProductLocale } from "@kryvio/core"

export function formatCoachActionValue(value: string | number | boolean, unit: string | number | boolean | undefined, locale: ProductLocale) {
  if (typeof value === "number") return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value)}${typeof unit === "string" && unit ? ` ${unit}` : ""}`
  const labels: Record<ProductLocale, Record<string, string>> = {
    de: { none: "Nicht geplant", planned: "Geplant", active: "Aktiv", completed: "Abgeschlossen", missing: "Fehlt", open: "Ablauf öffnen", recalculate: "Neu berechnen" },
    en: { none: "Not planned", planned: "Planned", active: "Active", completed: "Completed", missing: "Missing", open: "Open flow", recalculate: "Recalculate" },
    tr: { none: "Planlanmadı", planned: "Planlandı", active: "Aktif", completed: "Tamamlandı", missing: "Eksik", open: "Akışı aç", recalculate: "Yeniden hesapla" },
  }
  return labels[locale][String(value)] ?? String(value)
}
