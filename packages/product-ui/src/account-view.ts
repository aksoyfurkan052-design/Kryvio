import { formatMetric, type ProductLocale, type ProductPlan } from "@kryvio/core"

type WeightEntryLike = {
  weightKg?: number | null
  measuredAt?: string | null
  dateKey?: string | null
}

export type WeightSummaryViewModel = {
  state: "empty" | "single" | "trend"
  value: string
  detail: string
}

export type GoalSummaryViewModel = {
  state: "empty" | "available"
  value: string
  target: string
  userDetail: string | null
}

const copy = {
  de: {
    account: "Account", currentPlan: "Aktueller Plan", openMembership: "Mitgliedschaft öffnen", profile: "Profil", weight: "Gewicht", goal: "Ziel", bodyAndGoals: "Gewicht und Ziele", edit: "Bearbeiten",
    sections: { profile: "Profil", membership: "Mitgliedschaft", healthData: "Gesundheit und Daten", privacySupport: "Datenschutz und Support", more: "Weitere Bereiche" },
    rows: {
      weightGoals: "Gewicht und Ziele", weightGoalsDetail: "Messwerte, Zielgewicht und persönliche Angaben", bodyComposition: "Körperzusammensetzung", bodyCompositionDetail: "Messwerte, Verlauf und persönliche Einordnung", unitsLanguage: "Einheiten und Sprache", unitsLanguageDetail: "Regionale Formate und App-Sprache",
      currentPlan: "Aktueller Plan", managePlan: "Plan verwalten", managePlanDetail: "Storestatus, Angebote und Käufe", devices: "Geräte", devicesDetail: "Health Connect und verbundene Quellen",
      permissions: "Berechtigungen", permissionsDetail: "Einwilligungen und Datenzugriff", syncStatus: "Sync-Status", connected: "Verbunden", notConnected: "Nicht verbunden", permissionRequired: "Berechtigung erforderlich",
      exportData: "Daten exportieren", exportDataDetail: "Eine Kopie deiner Kryvio-Daten anfordern", deleteAccount: "Account löschen", deleteAccountDetail: "Account und Daten dauerhaft entfernen",
      support: "Support", supportDetail: "Hilfe oder ein Problem melden", legal: "Rechtliches", legalDetail: "Datenschutz und Nutzungsbedingungen", supplements: "Supplements", feedback: "Beta-Feedback", community: "Community", signOut: "Abmelden",
    },
    noWeight: "Noch kein Gewicht erfasst", oneWeight: "Wochenvergleich nach einer weiteren Messung", stableWeight: "Keine Veränderung diese Woche",
    weightUp: (value: string) => `${value} mehr diese Woche`, weightDown: (value: string) => `${value} weniger diese Woche`, noGoal: "Noch kein Ziel festgelegt", noTarget: "Kein Zielgewicht festgelegt", target: (value: string) => `Ziel: ${value}`,
    goals: { "Fettabbau": "Fettabbau", "Muskelaufbau": "Muskelaufbau", "Recomp": "Rekomposition", "Performance": "Performance", "Gewicht halten": "Gewicht halten" },
  },
  en: {
    account: "Account", currentPlan: "Current plan", openMembership: "Open membership", profile: "Profile", weight: "Weight", goal: "Goal", bodyAndGoals: "Weight and goals", edit: "Edit",
    sections: { profile: "Profile", membership: "Membership", healthData: "Health and data", privacySupport: "Privacy and support", more: "More" },
    rows: {
      weightGoals: "Weight and goals", weightGoalsDetail: "Measurements, target weight, and personal details", bodyComposition: "Body composition", bodyCompositionDetail: "Measurements, history, and personal context", unitsLanguage: "Units and language", unitsLanguageDetail: "Regional formats and app language",
      currentPlan: "Current plan", managePlan: "Manage plan", managePlanDetail: "Store status, offers, and purchases", devices: "Devices", devicesDetail: "Health Connect and connected sources",
      permissions: "Permissions", permissionsDetail: "Consent and data access", syncStatus: "Sync status", connected: "Connected", notConnected: "Not connected", permissionRequired: "Permission required",
      exportData: "Export data", exportDataDetail: "Request a copy of your Kryvio data", deleteAccount: "Delete account", deleteAccountDetail: "Permanently remove your account and data",
      support: "Support", supportDetail: "Get help or report a problem", legal: "Legal", legalDetail: "Privacy and terms of use", supplements: "Supplements", feedback: "Beta feedback", community: "Community", signOut: "Sign out",
    },
    noWeight: "No weight recorded yet", oneWeight: "A weekly comparison needs another measurement", stableWeight: "No change this week",
    weightUp: (value: string) => `${value} higher this week`, weightDown: (value: string) => `${value} lower this week`, noGoal: "No goal set yet", noTarget: "No target weight set", target: (value: string) => `Target: ${value}`,
    goals: { "Fettabbau": "Fat loss", "Muskelaufbau": "Muscle gain", "Recomp": "Recomposition", "Performance": "Performance", "Gewicht halten": "Maintain weight" },
  },
  tr: {
    account: "Hesap", currentPlan: "Mevcut plan", openMembership: "Üyeliği aç", profile: "Profil", weight: "Kilo", goal: "Hedef", bodyAndGoals: "Kilo ve hedefler", edit: "Düzenle",
    sections: { profile: "Profil", membership: "Üyelik", healthData: "Sağlık ve veriler", privacySupport: "Gizlilik ve destek", more: "Diğer" },
    rows: {
      weightGoals: "Kilo ve hedefler", weightGoalsDetail: "Ölçümler, hedef kilo ve kişisel bilgiler", bodyComposition: "Vücut kompozisyonu", bodyCompositionDetail: "Ölçümler, geçmiş ve kişisel bağlam", unitsLanguage: "Birimler ve dil", unitsLanguageDetail: "Bölgesel biçimler ve uygulama dili",
      currentPlan: "Mevcut plan", managePlan: "Planı yönet", managePlanDetail: "Mağaza durumu, teklifler ve satın alımlar", devices: "Cihazlar", devicesDetail: "Health Connect ve bağlı kaynaklar",
      permissions: "İzinler", permissionsDetail: "Rızalar ve veri erişimi", syncStatus: "Senkronizasyon durumu", connected: "Bağlı", notConnected: "Bağlı değil", permissionRequired: "İzin gerekli",
      exportData: "Verileri dışa aktar", exportDataDetail: "Kryvio verilerinin bir kopyasını iste", deleteAccount: "Hesabı sil", deleteAccountDetail: "Hesabı ve verileri kalıcı olarak kaldır",
      support: "Destek", supportDetail: "Yardım al veya sorun bildir", legal: "Yasal", legalDetail: "Gizlilik ve kullanım koşulları", supplements: "Takviyeler", feedback: "Beta geri bildirimi", community: "Topluluk", signOut: "Çıkış yap",
    },
    noWeight: "Henüz kilo kaydı yok", oneWeight: "Haftalık karşılaştırma için bir ölçüm daha gerekli", stableWeight: "Bu hafta değişiklik yok",
    weightUp: (value: string) => `Bu hafta ${value} arttı`, weightDown: (value: string) => `Bu hafta ${value} azaldı`, noGoal: "Henüz hedef belirlenmedi", noTarget: "Hedef kilo belirlenmedi", target: (value: string) => `Hedef: ${value}`,
    goals: { "Fettabbau": "Yağ kaybı", "Muskelaufbau": "Kas kazanımı", "Recomp": "Vücut kompozisyonu", "Performance": "Performans", "Gewicht halten": "Kiloyu koruma" },
  },
} as const

export function getAccountCopy(locale: ProductLocale) {
  return copy[locale]
}

export function createWeightSummary(input: { locale: ProductLocale; currentWeightKg?: number | null; entries?: WeightEntryLike[] | null }): WeightSummaryViewModel {
  const c = copy[input.locale]
  const dated = (input.entries ?? [])
    .map((entry) => ({ weightKg: Number(entry.weightKg), timestamp: weightTimestamp(entry) }))
    .filter((entry) => Number.isFinite(entry.weightKg) && entry.weightKg > 0)
    .sort((left, right) => right.timestamp - left.timestamp)
  const current = dated[0]?.weightKg ?? Number(input.currentWeightKg)
  if (!Number.isFinite(current) || current <= 0) return { state: "empty", value: "—", detail: c.noWeight }

  const value = formatMetric(current, "kg", input.locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  if (dated.length < 2 || !Number.isFinite(dated[0].timestamp)) return { state: "single", value, detail: c.oneWeight }
  const latestTimestamp = dated[0].timestamp
  const weekly = dated.filter((entry) => Number.isFinite(entry.timestamp) && latestTimestamp - entry.timestamp <= 7 * 24 * 60 * 60 * 1_000)
  if (weekly.length < 2) return { state: "single", value, detail: c.oneWeight }

  const delta = current - weekly[weekly.length - 1].weightKg
  if (Math.abs(delta) < 0.05) return { state: "trend", value, detail: c.stableWeight }
  const formattedDelta = formatMetric(Math.abs(delta), "kg", input.locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  return { state: "trend", value, detail: delta > 0 ? c.weightUp(formattedDelta) : c.weightDown(formattedDelta) }
}

export function createGoalSummary(input: { locale: ProductLocale; goal?: string | null; targetWeightKg?: number | null; userDetail?: string | null }): GoalSummaryViewModel {
  const c = copy[input.locale]
  const goal = String(input.goal ?? "").trim()
  const target = Number(input.targetWeightKg)
  const targetLabel = Number.isFinite(target) && target > 0 ? c.target(formatMetric(target, "kg", input.locale, { maximumFractionDigits: 1 })) : c.noTarget
  return { state: goal ? "available" : "empty", value: goal ? c.goals[goal as keyof typeof c.goals] ?? goal : c.noGoal, target: targetLabel, userDetail: String(input.userDetail ?? "").trim() || null }
}

export function accountPlanName(plan: ProductPlan) {
  return plan === "ultra" ? "Ultra" : plan === "pro" ? "Pro" : "Free"
}

function weightTimestamp(entry: WeightEntryLike) {
  const raw = entry.measuredAt ?? entry.dateKey
  if (!raw) return Number.NaN
  const value = new Date(raw).getTime()
  return Number.isFinite(value) ? value : Number.NaN
}
