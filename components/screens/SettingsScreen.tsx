"use client"

import { useEffect, useState, type ReactNode } from "react"
import { Check, Download, Shield, ShieldCheck, Trash2, Watch } from "lucide-react"
import { buildLegalDocument, type LegalDocumentKind } from "@kryvio/core"
import { KryvioSystemIcon, ScreenSection, SectionHeader, type KryvioSystemIconName } from "@kryvio/product-ui"
import { AppShell } from "@/components/layout/AppShell"
import { Button } from "@/components/ui/Button"
import { Input, Select } from "@/components/ui/Input"
import { useFitCore } from "@/components/providers/FitCoreProvider"
import type { Locale, Settings as SettingsType } from "@/lib/types"
import { localeNames, locales, t } from "@/lib/i18n"
import { getSupabaseClient } from "@/lib/supabaseClient"
import { readAnalyticsConsent, writeAnalyticsConsent, type AnalyticsConsent } from "@/lib/analyticsConsent"

const sections = [
  { id: "app", titleKey: "appName", icon: "profile", keys: ["locale", "compactMobileMode", "vibration", "sound", "theme", "morningBriefingEnabled", "morningBriefingTime"] },
  { id: "nutrition", titleKey: "nutrition", icon: "nutrition", keys: ["adaptiveNutrition", "macroAutoAdjust", "microTracking", "halal", "noPork", "allergies"] },
  { id: "training", titleKey: "training", icon: "training", keys: ["restTimerSeconds", "autoProgression", "rpeTracking"] },
  { id: "rewards", titleKey: "rewards", icon: "achievements", keys: ["rewardAnimations", "showScanCredits"] },
  { id: "privacy", titleKey: "privacy", icon: "privacy", keys: [] },
  { id: "legal", titleKey: "legal", icon: "dataSharing", keys: [] },
] satisfies Array<{ id: string; titleKey: string; icon: KryvioSystemIconName; keys: string[] }>

export function SettingsScreen() {
  const { state, dispatch, session, signOut } = useFitCore()
  const [tab, setTab] = useState("app")
  const active = sections.find((section) => section.id === tab) ?? sections[0]
  const locale = state.settings.locale
  function setSetting(key: string, value: any) { dispatch({ type: "updateSettings", settings: { [key]: value } as Partial<SettingsType> }); if (key === "locale") dispatch({ type: "updateProfile", profile: { locale: value as Locale } }) }
  async function exportData() {
    if (!session) throw new Error("missing_session")
    const response = await fetch("/api/privacy/export", { headers: { Authorization: `Bearer ${session.access_token}` } })
    if (!response.ok) throw new Error("privacy_export_failed")
    const url = URL.createObjectURL(await response.blob())
    const link = document.createElement("a")
    link.href = url
    link.download = `kryvio-export-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  return <AppShell title={t(locale, "settings")}><div className="mobile-page settings-page mx-auto max-w-6xl">
    <header className="settings-head"><KryvioSystemIcon name="profile" size={34} /><div><p>{t(locale, "account")}</p><h1>{t(locale, "settings")}</h1><span>{state.user.name} · {state.user.plan.toUpperCase()}</span></div></header>
    <div className="settings-layout">
      <nav className="settings-nav" aria-label={t(locale, "settings")}>{sections.map((section) => <button key={section.id} type="button" aria-current={tab === section.id ? "page" : undefined} onClick={() => setTab(section.id)} className={tab === section.id ? "active" : ""}><KryvioSystemIcon name={section.icon} size={25} /><span>{t(locale, section.titleKey)}</span></button>)}</nav>
      <ScreenSection className="settings-panel" labelledBy="settings-panel-title">
        <SectionHeader id="settings-panel-title" eyebrow={t(locale, "settings")} title={t(locale, active.titleKey)} />
        {active.id === "legal" ? <LegalLinks locale={locale} /> : active.id === "privacy" ? <PrivacyActions locale={locale} sessionToken={session?.access_token ?? null} onExport={exportData} onDeleted={async () => { await signOut(); window.location.href = "/" }} /> : <div className="settings-grid">{active.keys.map((key) => <SettingItem key={key} settingKey={key} locale={locale} value={(state.settings as any)[key]} onChange={(value) => setSetting(key, value)} />)}</div>}
      </ScreenSection>
    </div>
    {state.user.developerAccess === "creator" && <ScreenSection id="developer" className="settings-developer" labelledBy="developer-title"><SectionHeader id="developer-title" eyebrow="Owner" title="Creator tools" /><div><Dev label="User" value={state.user.name}/><Dev label="Storage" value="Supabase"/><Dev label="Status" value="Creator"/></div></ScreenSection>}
  </div></AppShell>
}

function SettingItem({ settingKey, locale, value, onChange }: { settingKey: string; locale: Locale; value: boolean | string | number; onChange: (value: any) => void }) {
  const label = settingKey === "locale" ? t(locale, "language") : t(locale, settingKey)
  if (settingKey === "locale") return <Box title={label}><Select value={String(value)} onChange={(e) => onChange(e.target.value)}>{locales.map((item) => <option key={item} value={item}>{localeNames[item]}</option>)}</Select></Box>
  if (settingKey === "theme") return <Box title={label}><Select value={String(value)} onChange={(e) => onChange(e.target.value)}><option value="dark">{t(locale, "dark")}</option><option value="system">{t(locale, "system")}</option></Select></Box>
  if (settingKey === "restTimerSeconds") return <Box title={label}><Input type="number" min={15} max={900} step={5} inputMode="numeric" value={Number(value)} onChange={(e) => onChange(Number(e.target.value))} /></Box>
  if (settingKey === "morningBriefingTime") return <Box title={label}><Input type="time" value={String(value)} onChange={(e) => onChange(e.target.value)} /></Box>
  if (settingKey === "allergies") return <Box title={label}><Input value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} /></Box>
  const bool = value === true
  return <div className="settings-toggle-row"><div><strong>{label}</strong><small>{bool ? t(locale, "active") : t(locale, "off")}</small></div><button type="button" role="switch" aria-checked={bool} aria-label={label} onClick={() => onChange(!bool)} className={bool ? "active" : ""}><span /></button></div>
}
function Box({ title, children }: { title: string; children: ReactNode }) { return <label className="settings-field"><span>{title}</span>{children}</label> }
function Dev({ label, value }: { label: string; value: string }) { return <div><small>{label}</small><strong>{value}</strong></div> }
function PrivacyActions({ locale, sessionToken, onExport, onDeleted }: { locale: Locale; sessionToken: string | null; onExport: () => Promise<void>; onDeleted: () => Promise<void> }) {
  const [confirming, setConfirming] = useState(false)
  const [confirmation, setConfirmation] = useState("")
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const c = {
    de: { delete: "Konto und Daten löschen", body: "Alle Kryvio-Daten, das Auth-Konto und private Feedback-Screenshots werden unwiderruflich gelöscht. Gib DELETE KRYVIO ein.", failed: "Die Aktion konnte nicht abgeschlossen werden.", reauth: "Melde dich aus Sicherheitsgründen erneut an und wiederhole danach die Kontolöschung.", exported: "Dein vollständiger Datenexport wurde erstellt." },
    en: { delete: "Delete account and data", body: "All Kryvio data, the auth account, and private feedback screenshots will be permanently deleted. Enter DELETE KRYVIO.", failed: "The action could not be completed.", reauth: "For security, sign in again and then repeat account deletion.", exported: "Your complete data export was created." },
    tr: { delete: "Hesabı ve verileri sil", body: "Tüm Kryvio verileri, kimlik hesabı ve özel geri bildirim ekran görüntüleri kalıcı olarak silinir. DELETE KRYVIO yaz.", failed: "İşlem tamamlanamadı.", reauth: "Güvenlik için yeniden giriş yapın ve ardından hesap silme işlemini tekrarlayın.", exported: "Tam veri dışa aktarımın oluşturuldu." },
  }[locale]
  async function runExport() { setBusy(true); setMessage(""); try { await onExport(); setMessage(c.exported) } catch { setMessage(c.failed) } finally { setBusy(false) } }
  async function runDelete() {
    if (!sessionToken || confirmation !== "DELETE KRYVIO") return
    setBusy(true); setMessage("")
    try {
      const response = await fetch("/api/privacy/account", { method: "DELETE", headers: { Authorization: `Bearer ${sessionToken}`, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() }, body: JSON.stringify({ confirmation }) })
      const payload = await response.json().catch(() => null)
      if (!response.ok) throw new Error(payload?.error === "reauthentication_required" ? "reauthentication_required" : "account_delete_failed")
      await onDeleted()
    } catch (error) { setMessage(error instanceof Error && error.message === "reauthentication_required" ? c.reauth : c.failed); setBusy(false) }
  }
  return <div className="mt-4 grid gap-4"><AnalyticsPreference locale={locale} /><RecoveryDataOverview locale={locale} /><HealthConsentSettings locale={locale} /><WearableConsentSettings locale={locale} />{confirming ? <div className="rounded-lg border border-red-400/20 bg-red-400/[0.06] p-4"><p className="font-black text-red-100">{c.delete}</p><p className="mt-2 text-sm leading-6 text-white/48">{c.body}</p><Input className="mt-4" autoComplete="off" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} placeholder="DELETE KRYVIO" /><div className="mt-4 flex flex-wrap gap-2"><Button variant="secondary" disabled={busy} onClick={() => { setConfirming(false); setConfirmation("") }}>{t(locale, "cancel")}</Button><Button disabled={busy || confirmation !== "DELETE KRYVIO"} onClick={() => void runDelete()}><Trash2 className="h-4 w-4" />{c.delete}</Button></div></div> : <div className="grid gap-3 sm:grid-cols-2"><Button variant="secondary" disabled={busy} onClick={() => void runExport()}><Download className="h-4 w-4" />{t(locale, "exportData")}</Button><Button variant="secondary" disabled={busy} onClick={() => setConfirming(true)}><Trash2 className="h-4 w-4" />{c.delete}</Button></div>}{message && <p className="text-xs text-white/48" role="status">{message}</p>}</div>
}

function AnalyticsPreference({ locale }: { locale: Locale }) {
  const [consent, setConsent] = useState<AnalyticsConsent>("unknown")
  const c = {
    de: { title: "Optionale Produktanalyse", body: "Nur datensparsame Nutzungsereignisse. Keine Health-Werte, Fotos, Suchinhalte oder Coach-Texte.", active: "Erlaubt", inactive: "Nur notwendige Verarbeitung", allow: "Erlauben", decline: "Widerrufen" },
    en: { title: "Optional product analytics", body: "Privacy-minimized usage events only. No health values, photos, searches or coach messages.", active: "Allowed", inactive: "Essential processing only", allow: "Allow", decline: "Withdraw" },
    tr: { title: "İsteğe bağlı ürün analizi", body: "Yalnızca veri minimizasyonlu kullanım olayları. Sağlık değerleri, fotoğraflar, aramalar veya koç mesajları yoktur.", active: "İzin verildi", inactive: "Yalnızca gerekli işlemler", allow: "İzin ver", decline: "Geri çek" },
  }[locale]
  useEffect(() => setConsent(readAnalyticsConsent()), [])
  const accepted = consent === "accepted"
  function update(next: "accepted" | "declined") {
    writeAnalyticsConsent(next)
    setConsent(next)
  }
  return <section className="rounded-lg border border-white/10 bg-black p-4"><div className="flex items-start gap-3"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-white/70"/><div><p className="font-black">{c.title}</p><p className="mt-1 text-xs leading-5 text-white/45">{c.body}</p><p className="mt-2 text-xs text-white/60">{accepted ? c.active : c.inactive}</p></div></div><div className="mt-4"><Button variant="secondary" onClick={() => update(accepted ? "declined" : "accepted")}>{accepted ? c.decline : c.allow}</Button></div></section>
}

type RecoveryPrivacySummary = { categories: Array<{ key: string; count: number; latestDate: string | null; retention: string }>; rawWearableRecordsStored: boolean; photosStored: boolean; advertisingUse: boolean }

function RecoveryDataOverview({ locale }: { locale: Locale }) {
  const [summary, setSummary] = useState<RecoveryPrivacySummary | null>(null)
  const [failed, setFailed] = useState(false)
  const c = {
    de: { title: "Gespeicherte Recovery-Daten", loading: "Übersicht wird geladen", failed: "Die Datenübersicht konnte nicht geladen werden.", latest: "Zuletzt", empty: "keine Einträge", labels: { wearable_summaries: "Wearable-Tageszusammenfassungen", manual_checkins: "Manuelle Check-ins", recovery_states: "Berechnete Trainingsbereitschaft", daily_decisions: "Tagesentscheidungen" }, noRaw: "Keine Wearable-Rohdaten und keine Scan-Fotos gespeichert", noAds: "Keine Nutzung für personalisierte Werbung" },
    en: { title: "Stored recovery data", loading: "Loading overview", failed: "The data overview could not be loaded.", latest: "Latest", empty: "no entries", labels: { wearable_summaries: "Wearable daily summaries", manual_checkins: "Manual check-ins", recovery_states: "Calculated training readiness", daily_decisions: "Daily decisions" }, noRaw: "No raw wearable records or scan photos stored", noAds: "Not used for personalized advertising" },
    tr: { title: "Saklanan toparlanma verileri", loading: "Genel bakış yükleniyor", failed: "Veri özeti yüklenemedi.", latest: "Son", empty: "kayıt yok", labels: { wearable_summaries: "Wearable günlük özetleri", manual_checkins: "Manuel check-in'ler", recovery_states: "Hesaplanan antrenman hazırlığı", daily_decisions: "Günlük kararlar" }, noRaw: "Ham wearable kaydı veya tarama fotoğrafı saklanmaz", noAds: "Kişiselleştirilmiş reklam için kullanılmaz" },
  }[locale]
  useEffect(() => {
    let active = true
    void sessionToken().then(async (token) => {
      if (!token) throw new Error("missing_session")
      const response = await fetch("/api/privacy/recovery-summary", { headers: { Authorization: `Bearer ${token}` } })
      const payload = await response.json().catch(() => null)
      if (!response.ok) throw new Error("summary_failed")
      if (active) setSummary(payload as RecoveryPrivacySummary)
    }).catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [])
  return <section className="rounded-lg border border-white/10 bg-black p-4"><div className="flex items-center gap-3"><Shield className="h-5 w-5 text-white/70"/><p className="font-black">{c.title}</p></div>{failed ? <p className="mt-3 text-xs text-red-200/70">{c.failed}</p> : !summary ? <p className="mt-3 text-xs text-white/40">{c.loading}</p> : <><dl className="mt-4 grid gap-2 sm:grid-cols-2">{summary.categories.map((category) => <div className="rounded-lg border border-white/[0.08] bg-white/[0.025] p-3" key={category.key}><dt className="text-xs text-white/48">{c.labels[category.key as keyof typeof c.labels] ?? category.key}</dt><dd className="mt-2 font-black">{category.count}</dd><small className="mt-1 block text-[10px] text-white/32">{category.latestDate ? `${c.latest}: ${category.latestDate}` : c.empty}</small></div>)}</dl><div className="mt-4 grid gap-2 text-xs text-white/45"><p><Check className="mr-2 inline h-3.5 w-3.5"/>{c.noRaw}</p><p><Check className="mr-2 inline h-3.5 w-3.5"/>{c.noAds}</p></div></>}</section>
}

function HealthConsentSettings({ locale }: { locale: Locale }) {
  const copy = {
    de: { title: "Personalisierte Analysen", exact: "Ich willige ausdrücklich ein, dass Kryvio meine Fitness-, Ernährungs- und Körperdaten verarbeitet, um personalisierte Analysen und Ziele zu berechnen. Diese Einwilligung kann ich jederzeit in den Einstellungen widerrufen.", active: "Einwilligung aktiv", inactive: "Einwilligung nicht aktiv", grant: "Einwilligung erteilen", withdraw: "Einwilligung widerrufen", success: "Die Einwilligung wurde aktualisiert.", failed: "Die Einwilligung konnte nicht aktualisiert werden." },
    en: { title: "Personalized analysis", exact: "I expressly consent to Kryvio processing my fitness, nutrition, and body data to calculate personalized analyses and goals. I can withdraw this consent at any time in Settings.", active: "Consent active", inactive: "Consent not active", grant: "Grant consent", withdraw: "Withdraw consent", success: "Consent was updated.", failed: "Consent could not be updated." },
    tr: { title: "Kişiselleştirilmiş analiz", exact: "Kryvio'nun kişiselleştirilmiş analizler ve hedefler hesaplamak için fitness, beslenme ve vücut verilerimi işlemesine açıkça izin veriyorum. Bu izni Ayarlar'dan istediğim zaman geri çekebilirim.", active: "İzin aktif", inactive: "İzin aktif değil", grant: "İzin ver", withdraw: "İzni geri çek", success: "İzin güncellendi.", failed: "İzin güncellenemedi." },
  }[locale]
  return <ConsentSettings endpoint="/api/privacy/health-consent" icon={<ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-white/70"/>} copy={copy} />
}

function WearableConsentSettings({ locale }: { locale: Locale }) {
  const copy = {
    de: { title: "Wearable-Summaries", exact: "Ich willige ausdrücklich ein, dass Kryvio die von mir ausgewählten Fitness- und Recovery-Daten aus Health Connect oder Apple Health liest und daraus tägliche Summaries für meinen Kryvio-Plan verarbeitet. Diese Einwilligung kann ich jederzeit widerrufen.", active: "Wearable-Einwilligung aktiv", inactive: "Wearable-Einwilligung nicht aktiv", grant: "Wearable-Einwilligung erteilen", withdraw: "Wearable-Einwilligung widerrufen", success: "Die Wearable-Einwilligung wurde aktualisiert.", failed: "Die Wearable-Einwilligung konnte nicht aktualisiert werden." },
    en: { title: "Wearable summaries", exact: "I expressly consent to Kryvio reading the fitness and recovery data I select from Health Connect or Apple Health and processing daily summaries for my Kryvio plan. I can withdraw this consent at any time.", active: "Wearable consent active", inactive: "Wearable consent not active", grant: "Grant wearable consent", withdraw: "Withdraw wearable consent", success: "Wearable consent was updated.", failed: "Wearable consent could not be updated." },
    tr: { title: "Wearable özetleri", exact: "Kryvio'nun Health Connect veya Apple Health'ten seçtiğim fitness ve toparlanma verilerini okumasına ve Kryvio planım için günlük özetleri işlemesine açıkça izin veriyorum. Bu izni istediğim zaman geri çekebilirim.", active: "Wearable izni aktif", inactive: "Wearable izni aktif değil", grant: "Wearable izni ver", withdraw: "Wearable iznini geri çek", success: "Wearable izni güncellendi.", failed: "Wearable izni güncellenemedi." },
  }[locale]
  return <ConsentSettings endpoint="/api/privacy/wearable-consent" icon={<Watch className="mt-0.5 h-5 w-5 shrink-0 text-white/70"/>} copy={copy} />
}

function ConsentSettings({ endpoint, icon, copy }: { endpoint: string; icon: ReactNode; copy: { title: string; exact: string; active: string; inactive: string; grant: string; withdraw: string; success: string; failed: string } }) {
  const [granted, setGranted] = useState<boolean | null>(null)
  const [checked, setChecked] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  useEffect(() => {
    let active = true
    void sessionToken().then(async (token) => {
      if (!token) throw new Error("missing_session")
      const response = await fetch(endpoint, { headers: { Authorization: `Bearer ${token}` } })
      const payload = await response.json().catch(() => null)
      if (!response.ok) throw new Error(payload?.error || "consent_read_failed")
      if (active) setGranted(Boolean(payload?.consent?.granted))
    }).catch(() => { if (active) { setGranted(false); setMessage(copy.failed) } })
    return () => { active = false }
  }, [copy.failed, endpoint])
  async function update(accepted: boolean) {
    setBusy(true); setMessage("")
    try {
      const token = await sessionToken()
      if (!token) throw new Error("missing_session")
      const response = await fetch(endpoint, { method: accepted ? "POST" : "DELETE", headers: { Authorization: `Bearer ${token}`, "Idempotency-Key": crypto.randomUUID(), ...(accepted ? { "Content-Type": "application/json" } : {}) }, body: accepted ? JSON.stringify({ accepted: true }) : undefined })
      if (!response.ok) throw new Error("consent_update_failed")
      setGranted(accepted); setChecked(false); setMessage(copy.success)
    } catch { setMessage(copy.failed) }
    finally { setBusy(false) }
  }
  return <section className="rounded-lg border border-white/10 bg-black p-4"><div className="flex items-start gap-3">{icon}<div><p className="font-black">{copy.title}</p><p className="mt-1 text-xs text-white/45">{granted ? copy.active : copy.inactive}</p></div></div>{granted === false && <label className="mt-4 flex items-start gap-3 rounded-lg border border-white/10 bg-white/[0.025] p-3 text-xs leading-5 text-white/58"><input className="mt-0.5 h-4 w-4 shrink-0 accent-white" type="checkbox" checked={checked} onChange={(event) => setChecked(event.target.checked)} /><span>{copy.exact}</span></label>}<div className="mt-4"><Button variant={granted ? "secondary" : "primary"} disabled={busy || granted === null || (granted === false && !checked)} onClick={() => void update(!granted)}>{granted ? copy.withdraw : copy.grant}</Button></div>{message && <p className="mt-3 text-xs text-white/45" aria-live="polite">{message}</p>}</section>
}

async function sessionToken() {
  const supabase = getSupabaseClient()
  if (!supabase) return null
  const { data } = await supabase.auth.getSession()
  return data.session?.access_token ?? null
}

function LegalLinks({ locale }: { locale: Locale }) {
  const routes: Array<{ kind: LegalDocumentKind; href: string }> = [
    { kind: "imprint", href: "/impressum" },
    { kind: "privacy", href: "/datenschutz" },
    { kind: "terms", href: "/agb" },
    { kind: "withdrawal", href: "/widerruf" },
    { kind: "support", href: "/support" },
    { kind: "privacyRequest", href: "/privacy-request" },
    { kind: "security", href: "/security" },
    { kind: "billing", href: "/billing-support" },
    { kind: "accountDeletion", href: "/account-deletion" },
    { kind: "healthAi", href: "/health-ai" },
  ]
  return <div className="mt-4 grid gap-3 sm:grid-cols-2">{routes.map(({ kind, href }) => <a key={href} href={href} className="rounded-lg border border-white/10 bg-white/[0.035] p-4 text-sm font-black text-white/70 hover:bg-white/[0.08]">{buildLegalDocument(kind, locale).title}</a>)}</div>
}
