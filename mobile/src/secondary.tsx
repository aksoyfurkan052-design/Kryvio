import { useEffect, useState, type FormEvent } from "react"
import type { Session } from "@supabase/supabase-js"
import { useCallback } from "react"
import { createDefaultOnboardingDraft, isKryvioApiError, resolveProductCapabilities, unavailableBillingCatalog, type BillingCatalog, type BillingCatalogItem, type BillingPurchaseState, type LegalDocumentKind, type OnboardingDraft, type ProductLocale } from "@kryvio/core"
import { CalibrationFlow, KryvioSystemIcon, SupplementsPanel, getFoundationCopy, type KryvioSystemIconName } from "@kryvio/product-ui"
import { ArrowRight, Check, ChevronRight, HeartPulse, ImagePlus, Loader2, LockKeyhole, Send, Trash2, User, Users } from "lucide-react"
import { addBodyWeight, addCommunityFriend, completeMobileOnboarding, createSupplementRoutine, deleteMobileAccount, deleteSupplementRoutine, loadCommunity, loadMobilePrivacyExport, loadMobileRecoveryPrivacySummary, logSupplementRoutine, recordMobileDailyEvent, restoreGooglePlayPurchases, setMobileHealthConsent, setMobileWearableConsent, submitBetaFeedback, updateMobileProfile, updateMobileSettings, updateSupplementRoutine, verifyGooglePlayPurchase, type MobileData } from "./api"
import { platformCapabilities, requestMorningBriefing } from "./platform"
import { sanitizeFeedbackScreenshot } from "../../lib/feedbackImage"
import { loadNativeBillingCatalog, restoreNativePurchases, startNativePurchase } from "./billing"
import { accountStorageKey, currentAccountStorageScope } from "./accountScope"

export type MoreRoute = "hub" | "devices" | "community" | "premium" | "profile" | "feedback" | "supplements" | LegalDocumentKind

const legalLinkCopy: Record<ProductLocale, Array<{ kind: LegalDocumentKind; label: string; icon: KryvioSystemIconName }>> = {
  de: [
    { kind: "imprint", label: "Impressum", icon: "about" },
    { kind: "privacy", label: "Datenschutz", icon: "privacy" },
    { kind: "terms", label: "Nutzungsbedingungen", icon: "dataSharing" },
    { kind: "healthAi", label: "Health- und AI-Hinweise", icon: "healthInsights" },
    { kind: "support", label: "Support", icon: "support" },
    { kind: "privacyRequest", label: "Datenschutzanfrage", icon: "privacy" },
    { kind: "security", label: "Sicherheitsmeldung", icon: "privacy" },
    { kind: "billing", label: "Billing-Support", icon: "membership" },
    { kind: "accountDeletion", label: "Informationen zur Kontolöschung", icon: "export" },
  ],
  en: [
    { kind: "imprint", label: "Imprint", icon: "about" },
    { kind: "privacy", label: "Privacy", icon: "privacy" },
    { kind: "terms", label: "Terms of Use", icon: "dataSharing" },
    { kind: "healthAi", label: "Health and AI notices", icon: "healthInsights" },
    { kind: "support", label: "Support", icon: "support" },
    { kind: "privacyRequest", label: "Privacy request", icon: "privacy" },
    { kind: "security", label: "Security report", icon: "privacy" },
    { kind: "billing", label: "Billing support", icon: "membership" },
    { kind: "accountDeletion", label: "Account deletion information", icon: "export" },
  ],
  tr: [
    { kind: "imprint", label: "Künye", icon: "about" },
    { kind: "privacy", label: "Gizlilik", icon: "privacy" },
    { kind: "terms", label: "Kullanım Koşulları", icon: "dataSharing" },
    { kind: "healthAi", label: "Sağlık ve AI bildirimleri", icon: "healthInsights" },
    { kind: "support", label: "Destek", icon: "support" },
    { kind: "privacyRequest", label: "Gizlilik talebi", icon: "privacy" },
    { kind: "security", label: "Güvenlik bildirimi", icon: "privacy" },
    { kind: "billing", label: "Ödeme desteği", icon: "membership" },
    { kind: "accountDeletion", label: "Hesap silme bilgileri", icon: "export" },
  ],
}

const copy = {
  de: {
    more: "Kryvio System", moreBody: "Dein Konto, deine Datenquellen und deine Mitgliedschaft an einem Ort.", devices: "Devices & Sync", devicesBody: "Health Connect, Signale und Datenaktualität", community: "Community", communityBody: "Freunde und ruhige Challenges", premium: "Membership", premiumBody: "Ultra-Testzugang ohne Zahlungsdaten", profile: "Profil & Einstellungen", profileBody: "Sprache, Briefing und Datenschutz", feedback: "Beta-Feedback", feedbackBody: "Fehler, Ideen oder unklare Abläufe melden", back: "Zurück", current: "Aktueller Tarif", language: "Sprache", reminder: "Morning Briefing", reminderBody: "Eine lokale Erinnerung. Keine Gesundheitsdaten verlassen das Gerät.", time: "Uhrzeit", save: "Speichern", saved: "Gespeichert", privacy: "Datenschutz öffnen", friends: "Freunde", challenges: "Challenges", addFriend: "Freund hinzufügen", friendName: "Name", noFriends: "Noch keine Freunde hinzugefügt.", calibration: "Coach-Kalibrierung", calibrationBody: "Vier Angaben reichen für deinen ersten Tagesplan.", name: "Name", goal: "Ziel", trainingDays: "Trainingstage pro Woche", sleepGoal: "Schlafziel", finish: "Ersten Plan erstellen", fatLoss: "Fettabbau", muscle: "Muskelaufbau", performance: "Performance", onboardingError: "Kalibrierung konnte nicht gespeichert werden.", notificationError: "Benachrichtigung wurde nicht erlaubt.", active: "aktiv", unlocked: "Freigeschaltet", cookbookModule: "Pro-Kochbuch", deviceModule: "Device Sync", mobilityModule: "Adaptive Mobility", logout: "Abmelden", open: "Öffnen", betaTitle: "Ultra Closed Beta", betaBody: "Dein Testzugang ist freigeschaltet. Es werden keine Zahlungsdaten benötigt und während der Beta nichts berechnet.", betaPayment: "Kaufen wird erst nach der Beta und nach vollständiger rechtlicher Prüfung aktiviert.", feedbackTitle: "Hilf Kryvio besser zu werden", feedbackPrivacy: "Kryvio fügt keine Health-Werte, Coach-Texte oder Suchinhalte automatisch hinzu.", message: "Nachricht", screenshot: "Optionaler Screenshot", send: "Feedback senden", sent: "Feedback wurde privat gesendet.", categoryBug: "Fehler", categoryIdea: "Idee", categoryConfusing: "Unklar", categoryPraise: "Gefällt mir", feedbackError: "Feedback konnte nicht gesendet werden.",
  },
  en: {
    more: "Kryvio System", moreBody: "Your account, data sources and membership in one place.", devices: "Devices & Sync", devicesBody: "Health Connect, signals and freshness", community: "Community", communityBody: "Friends and quiet challenges", premium: "Membership", premiumBody: "Ultra test access without payment details", profile: "Profile & Settings", profileBody: "Language, briefing and privacy", feedback: "Beta feedback", feedbackBody: "Report bugs, ideas or confusing flows", back: "Back", current: "Current plan", language: "Language", reminder: "Morning Briefing", reminderBody: "A local reminder. No health values leave the device.", time: "Time", save: "Save", saved: "Saved", privacy: "Open privacy", friends: "Friends", challenges: "Challenges", addFriend: "Add friend", friendName: "Name", noFriends: "No friends added yet.", calibration: "Coach calibration", calibrationBody: "Four details are enough for your first daily plan.", name: "Name", goal: "Goal", trainingDays: "Training days per week", sleepGoal: "Sleep target", finish: "Create first plan", fatLoss: "Fat loss", muscle: "Muscle gain", performance: "Performance", onboardingError: "Calibration could not be saved.", notificationError: "Notification permission was not granted.", active: "active", unlocked: "Unlocked", cookbookModule: "Pro Cookbook", deviceModule: "Device Sync", mobilityModule: "Adaptive Mobility", logout: "Sign out", open: "Open", betaTitle: "Ultra Closed Beta", betaBody: "Your test access is active. No payment details are required and nothing is charged during beta.", betaPayment: "Purchasing will only open after beta feedback and legal review are complete.", feedbackTitle: "Help improve Kryvio", feedbackPrivacy: "Kryvio never attaches health values, coach text or search content automatically.", message: "Message", screenshot: "Optional screenshot", send: "Send feedback", sent: "Feedback was sent privately.", categoryBug: "Bug", categoryIdea: "Idea", categoryConfusing: "Confusing", categoryPraise: "Works well", feedbackError: "Feedback could not be sent.",
  },
  tr: {
    more: "Kryvio Sistemi", moreBody: "Hesabın, veri kaynakların ve üyeliğin tek yerde.", devices: "Cihazlar ve Sync", devicesBody: "Health Connect, sinyaller ve güncellik", community: "Topluluk", communityBody: "Arkadaşlar ve sakin görevler", premium: "Üyelik", premiumBody: "Ödeme bilgisi olmadan Ultra test erişimi", profile: "Profil ve Ayarlar", profileBody: "Dil, sabah özeti ve gizlilik", feedback: "Beta geri bildirimi", feedbackBody: "Hata, fikir veya anlaşılmayan akışları bildir", back: "Geri", current: "Mevcut plan", language: "Dil", reminder: "Sabah Özeti", reminderBody: "Yerel bir hatırlatma. Sağlık değerleri cihazdan çıkmaz.", time: "Saat", save: "Kaydet", saved: "Kaydedildi", privacy: "Gizliliği aç", friends: "Arkadaşlar", challenges: "Görevler", addFriend: "Arkadaş ekle", friendName: "Ad", noFriends: "Henüz arkadaş eklenmedi.", calibration: "Koç kalibrasyonu", calibrationBody: "İlk günlük planın için dört bilgi yeterli.", name: "Ad", goal: "Hedef", trainingDays: "Haftalık antrenman günü", sleepGoal: "Uyku hedefi", finish: "İlk planı oluştur", fatLoss: "Yağ kaybı", muscle: "Kas kazanımı", performance: "Performans", onboardingError: "Kalibrasyon kaydedilemedi.", notificationError: "Bildirim izni verilmedi.", active: "aktif", unlocked: "Açık", cookbookModule: "Pro Yemek Kitabı", deviceModule: "Cihaz Senkronizasyonu", mobilityModule: "Adaptif Mobilite", logout: "Çıkış yap", open: "Aç", betaTitle: "Ultra Kapalı Beta", betaBody: "Test erişimin açık. Ödeme bilgisi gerekmez ve beta boyunca ücret alınmaz.", betaPayment: "Satın alma yalnızca beta geri bildirimi ve yasal inceleme tamamlandıktan sonra açılır.", feedbackTitle: "Kryvio'yu geliştirmemize yardım et", feedbackPrivacy: "Kryvio sağlık değerlerini, koç metinlerini veya arama içeriklerini otomatik eklemez.", message: "Mesaj", screenshot: "İsteğe bağlı ekran görüntüsü", send: "Geri bildirim gönder", sent: "Geri bildirim gizli olarak gönderildi.", categoryBug: "Hata", categoryIdea: "Fikir", categoryConfusing: "Anlaşılmıyor", categoryPraise: "Beğendim", feedbackError: "Geri bildirim gönderilemedi.",
  },
} as const

const membershipCopy = {
  de: { store: "Google Play", monthly: "Monatlich", yearly: "Jährlich", choose: "Auswählen", restore: "Käufe wiederherstellen", loading: "Store-Produkte werden geladen.", verifying: "Kauf wird sicher geprüft.", pending: "Zahlung ist noch ausstehend.", active: "Mitgliedschaft wurde aktualisiert.", canceled: "Kauf wurde abgebrochen.", failed: "Kauf konnte nicht abgeschlossen werden.", none: "Kein wiederherstellbarer Kauf gefunden.", restored: "Mitgliedschaft wurde wiederhergestellt." },
  en: { store: "Google Play", monthly: "Monthly", yearly: "Yearly", choose: "Choose", restore: "Restore purchases", loading: "Loading store products.", verifying: "Securely verifying purchase.", pending: "Payment is still pending.", active: "Membership was updated.", canceled: "Purchase was canceled.", failed: "Purchase could not be completed.", none: "No restorable purchase was found.", restored: "Membership was restored." },
  tr: { store: "Google Play", monthly: "Aylık", yearly: "Yıllık", choose: "Seç", restore: "Satın alımları geri yükle", loading: "Mağaza ürünleri yükleniyor.", verifying: "Satın alım güvenli biçimde doğrulanıyor.", pending: "Ödeme hâlâ beklemede.", active: "Üyelik güncellendi.", canceled: "Satın alım iptal edildi.", failed: "Satın alım tamamlanamadı.", none: "Geri yüklenecek satın alım bulunamadı.", restored: "Üyelik geri yüklendi." },
} as const

export function MoreHub({ locale, data, onOpen, onLogout }: { locale: ProductLocale; data: MobileData | null; onOpen: (route: MoreRoute) => void; onLogout: () => void }) {
  const c = copy[locale]
  const foundation = getFoundationCopy(locale)
  const plan = data?.entitlement?.plan ?? data?.plan ?? "free"
  const modules: Array<{ icon: KryvioSystemIconName; label: string; enabled: boolean }> = [
    { icon: "cookbook", label: c.cookbookModule, enabled: Boolean(data?.entitlement?.cookbook) },
    { icon: "devices", label: c.deviceModule, enabled: Boolean(data?.entitlement?.deviceSync) },
    { icon: "mobility", label: c.mobilityModule, enabled: Boolean(data?.entitlement?.adaptiveMobility) },
  ]
  const rows: Array<{ route: MoreRoute; icon: KryvioSystemIconName; title: string; body: string }> = [
    { route: "supplements", icon: "supplements", title: foundation.common.supplements, body: foundation.common.supplementsDetail },
    { route: "devices", icon: "devices", title: c.devices, body: c.devicesBody },
    { route: "premium", icon: "membership", title: c.premium, body: c.premiumBody },
    { route: "profile", icon: "profile", title: c.profile, body: c.profileBody },
    { route: "feedback", icon: "feedback", title: c.feedback, body: c.feedbackBody },
    { route: "community", icon: "community", title: c.community, body: c.communityBody },
  ]
  return <section className="screen secondary-screen"><header className="screen-intro"><p className="eyebrow"><KryvioSystemIcon name="privacy" size={18} />Kryvio OS</p><h1>{c.more}</h1><p>{c.moreBody}</p></header><div className="current-plan more-plan"><span><small>{c.current}</small><strong>{plan.toUpperCase()} {plan !== "free" ? c.active : ""}</strong></span><button type="button" aria-label={`${c.open} ${c.premium}`} onClick={() => onOpen("premium")}><KryvioSystemIcon name="membership" size={28} /><ChevronRight /></button></div><div className="module-status-list">{modules.map(({ icon, label, enabled }) => <div key={label}><KryvioSystemIcon name={icon} size={30} /><span><strong>{label}</strong><small>{enabled ? c.unlocked : c.premium}</small></span>{enabled ? <Check /> : <LockKeyhole />}</div>)}</div><div className="system-list">{rows.map(({ route, icon, title, body }) => <button key={route} onClick={() => onOpen(route)}><span><KryvioSystemIcon name={icon} size={30} /></span><span><strong>{title}</strong><small>{body}</small></span><ChevronRight /></button>)}</div><button className="account-action" type="button" onClick={onLogout}><KryvioSystemIcon name="logout" size={22} />{c.logout}</button></section>
}

function MembershipOverview({ data, locale }: { data: MobileData | null; locale: ProductLocale }) {
  const c = copy[locale]
  const plan = data?.entitlement?.plan ?? data?.plan ?? "free"
  const capabilities = resolveProductCapabilities({
    plan,
    cookbook: data?.entitlement?.cookbook,
    deviceSync: data?.entitlement?.deviceSync,
    adaptiveMobility: data?.entitlement?.adaptiveMobility,
    aiRecipes: data?.entitlement?.aiRecipes,
  })
  const modules = [
    { icon: "cookbook" as const, label: c.cookbookModule, enabled: capabilities.cookbook },
    { icon: "devices" as const, label: c.deviceModule, enabled: capabilities.deviceSync },
    { icon: "mobility" as const, label: c.mobilityModule, enabled: capabilities.adaptiveMobility },
  ]
  return <section className="screen secondary-screen"><header className="screen-intro compact-intro"><p className="eyebrow"><KryvioSystemIcon name="membership" size={18} />Kryvio Membership</p><h1>{c.betaTitle}</h1><p>{c.betaBody}</p></header><div className="current-plan"><small>{c.current}</small><strong>{plan.toUpperCase()}{plan !== "free" ? ` · ${c.active}` : ""}</strong></div><div className="module-status-list">{modules.map((module) => <div key={module.label}><KryvioSystemIcon name={module.icon} size={30} /><span><strong>{module.label}</strong><small>{module.enabled ? c.unlocked : c.premium}</small></span>{module.enabled ? <Check /> : <LockKeyhole />}</div>)}</div><p className="trust-copy"><LockKeyhole />{c.betaPayment}</p></section>
}

export function MembershipScreen({ session, data, locale, onRefresh }: { session: Session; data: MobileData | null; locale: ProductLocale; onRefresh: () => void }) {
  const billingText = membershipCopy[locale]
  const [catalog, setCatalog] = useState<BillingCatalog>(() => data?.billingCatalog ?? unavailableBillingCatalog("google_play", "native_catalog_required"))
  const [purchaseState, setPurchaseState] = useState<BillingPurchaseState>("idle")
  const [status, setStatus] = useState("")

  useEffect(() => {
    let active = true
    setPurchaseState("loading")
    void loadNativeBillingCatalog().then((nativeCatalog) => {
      if (!active) return
      const policy = data?.billingCatalog
      const purchasingEnabled = Boolean(policy?.provider === "google_play" && policy.productionPurchasesEnabled)
      setCatalog({
        ...nativeCatalog,
        status: purchasingEnabled && nativeCatalog.products.length > 0 ? "ready" : purchasingEnabled ? "unavailable" : "locked",
        productionPurchasesEnabled: purchasingEnabled,
        errorCode: purchasingEnabled ? nativeCatalog.errorCode : "closed_beta_locked",
        products: nativeCatalog.products.map((product) => ({ ...product, available: purchasingEnabled })),
      })
      setPurchaseState("idle")
    }).catch(() => {
      if (!active) return
      setCatalog(unavailableBillingCatalog("google_play", "store_unavailable"))
      setPurchaseState("unavailable")
    })
    return () => { active = false }
  }, [data?.billingCatalog])

  async function buy(item: BillingCatalogItem) {
    if (!item.available || purchaseState === "loading" || purchaseState === "verifying") return
    setPurchaseState("loading")
    setStatus("")
    try {
      const nativeResult = await startNativePurchase(item, session.user.id)
      if (!("purchaseToken" in nativeResult)) {
        setPurchaseState(nativeResult.state)
        setStatus(nativeResult.state === "canceled" ? billingText.canceled : billingText.failed)
        return
      }
      setPurchaseState("verifying")
      setStatus(billingText.verifying)
      const verified = await verifyGooglePlayPurchase(session, nativeResult)
      setPurchaseState(verified.status === "pending" ? "pending" : verified.entitlementUpdated ? "active" : "failed")
      setStatus(verified.status === "pending" ? billingText.pending : verified.entitlementUpdated ? billingText.active : billingText.failed)
      if (verified.entitlementUpdated) onRefresh()
    } catch {
      setPurchaseState("failed")
      setStatus(billingText.failed)
    }
  }

  async function restore() {
    if (purchaseState === "loading" || purchaseState === "verifying") return
    setPurchaseState("loading")
    setStatus("")
    try {
      const purchases = await restoreNativePurchases()
      if (!purchases.length) {
        setPurchaseState("idle")
        setStatus(billingText.none)
        return
      }
      setPurchaseState("verifying")
      setStatus(billingText.verifying)
      const result = await restoreGooglePlayPurchases(session, purchases)
      setPurchaseState(result.restored ? "active" : "idle")
      setStatus(result.restored ? billingText.restored : billingText.none)
      if (result.restored) onRefresh()
    } catch {
      setPurchaseState("failed")
      setStatus(billingText.failed)
    }
  }

  const busy = purchaseState === "loading" || purchaseState === "verifying"
  return <>
    <MembershipOverview data={data} locale={locale} />
    <section className="screen secondary-screen membership-store" aria-label={billingText.store}>
      {catalog.products.length > 0 && <div className="module-status-list">{catalog.products.map((item) => <div key={`${item.productId}:${item.basePlanId}:${item.offerToken}`}><KryvioSystemIcon name="membership" size={30} /><span><strong>{item.plan === "pro" ? "Kryvio Pro" : "Kryvio Ultra"}</strong><small>{item.formattedPrice} / {item.billingPeriod === "P1Y" ? billingText.yearly : billingText.monthly}</small></span><button className="secondary" type="button" disabled={!item.available || busy} onClick={() => void buy(item)}>{billingText.choose}</button></div>)}</div>}
      <button className="secondary full" type="button" disabled={busy || catalog.provider !== "google_play"} onClick={() => void restore()}>{busy && <Loader2 className="spin" />}{billingText.restore}</button>
      {status && <p className="inline-status" aria-live="polite">{status}</p>}
      {purchaseState === "loading" && !status && <p className="inline-status" aria-live="polite">{billingText.loading}</p>}
    </section>
  </>
}

export function FeedbackMobileScreen({ session, locale, reviewMode = false, reviewDay = 0, onSubmitted }: { session: Session; locale: ProductLocale; reviewMode?: boolean; reviewDay?: number; onSubmitted?: () => void }) {
  const c = copy[locale]
  const foundation = getFoundationCopy(locale)
  const [category, setCategory] = useState<"bug" | "idea" | "confusing" | "praise">("bug")
  const [message, setMessage] = useState("")
  const [screenshot, setScreenshot] = useState<Blob | null>(null)
  const [status, setStatus] = useState("")
  const [busy, setBusy] = useState(false)
  async function selectScreenshot(file?: File) {
    if (!file) { setScreenshot(null); return }
    try { setScreenshot(await sanitizeFeedbackScreenshot(file)); setStatus("") } catch { setScreenshot(null); setStatus(c.feedbackError) }
  }
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (message.trim().length < 3) return
    setBusy(true); setStatus("")
    try {
      await submitBetaFeedback(session, { category, message: message.trim(), route: reviewMode ? "/more/feedback?review=1" : "/more/feedback", locale, screenshot })
      if (reviewMode) await recordMobileDailyEvent(session, { event: "beta_review_submitted", locale, day: reviewDay })
      setMessage(""); setScreenshot(null); setStatus(c.sent); onSubmitted?.()
    }
    catch { setStatus(c.feedbackError) } finally { setBusy(false) }
  }
  const categories = [{ value: "bug" as const, label: c.categoryBug }, { value: "idea" as const, label: c.categoryIdea }, { value: "confusing" as const, label: c.categoryConfusing }, { value: "praise" as const, label: c.categoryPraise }]
  const reviewKicker = `${foundation.common.review.title} / ${foundation.common.review.day} ${reviewDay}`
  return <section className="screen secondary-screen"><header className="screen-intro compact-intro"><p className="eyebrow"><KryvioSystemIcon name="feedback" size={18} />{reviewMode ? reviewKicker : "Closed Beta"}</p><h1>{c.feedbackTitle}</h1><p>{c.feedbackPrivacy}</p></header><form className="feedback-form" onSubmit={submit}><div className="feedback-categories">{categories.map((item) => <button type="button" key={item.value} className={category === item.value ? "active" : ""} onClick={() => setCategory(item.value)}>{item.label}</button>)}</div><label>{c.message}<textarea value={message} minLength={3} maxLength={2000} required onChange={(event) => setMessage(event.target.value)} /></label><label className="feedback-file"><ImagePlus />{c.screenshot}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => void selectScreenshot(event.target.files?.[0])} /><small>{screenshot ? `${Math.ceil(screenshot.size / 1024)} KB` : "PNG / JPG / WebP"}</small></label><button className="primary full" disabled={busy || message.trim().length < 3}>{busy ? <Loader2 className="spin" /> : <Send />}{c.send}</button>{status && <p className="inline-status" aria-live="polite">{status}</p>}</form></section>
}

export function ProfileSettingsScreen({ session, data, locale, onLocale, onRefresh, onOpenLegal, onLogout }: { session: Session; data: MobileData | null; locale: ProductLocale; onLocale: (locale: ProductLocale) => void; onRefresh: () => void; onOpenLegal: (route: LegalDocumentKind) => void; onLogout: () => void }) {
  const c = copy[locale]
  const foundation = getFoundationCopy(locale)
  const allergyCopy = {
    de: { title: "Allergien und Unverträglichkeiten", warning: "Kryvio filtert Vorschläge, garantiert aber keine Allergenfreiheit.", labels: ["Milch", "Ei", "Erdnuss", "Schalenfrüchte", "Soja", "Gluten", "Fisch", "Krustentiere", "Sesam"] },
    en: { title: "Allergies and intolerances", warning: "Kryvio filters suggestions but never guarantees allergen safety.", labels: ["Milk", "Egg", "Peanut", "Tree nuts", "Soy", "Gluten", "Fish", "Shellfish", "Sesame"] },
    tr: { title: "Alerjiler ve intoleranslar", warning: "Kryvio önerileri filtreler ancak alerjen güvenliği garantisi vermez.", labels: ["Süt", "Yumurta", "Yer fıstığı", "Sert kabuklu yemiş", "Soya", "Gluten", "Balık", "Kabuklu deniz ürünü", "Susam"] },
  }[locale]
  const allergyKeys = ["milk", "egg", "peanut", "tree_nuts", "soy", "gluten", "fish", "shellfish", "sesame"]
  const [time, setTime] = useState(String(data?.settings?.morning_briefing_time || "07:30").slice(0, 5))
  const [enabled, setEnabled] = useState(Boolean(data?.settings?.morning_briefing_enabled))
  const [allergies, setAllergies] = useState<string[]>(Array.isArray(data?.profile?.food_allergies) ? data.profile.food_allergies : [])
  const [status, setStatus] = useState("")
  const [consentChecked, setConsentChecked] = useState(false)
  const [consentBusy, setConsentBusy] = useState(false)
  const [wearableChecked, setWearableChecked] = useState(false)
  const [wearableBusy, setWearableBusy] = useState(false)
  const [privacyBusy, setPrivacyBusy] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteConfirmation, setDeleteConfirmation] = useState("")
  const [weight, setWeight] = useState(() => String(data?.weightHistory?.[0]?.weightKg ?? data?.profile?.weight_kg ?? ""))
  const [weightBusy, setWeightBusy] = useState(false)
  const consentGranted = Boolean(data?.healthConsent?.granted)
  const wearableGranted = Boolean(data?.wearableConsent?.granted)
  const consentCopy = {
    de: { title: "Personalisierte Analysen", exact: "Ich willige ausdrücklich ein, dass Kryvio meine Fitness-, Ernährungs- und Körperdaten verarbeitet, um personalisierte Analysen und Ziele zu berechnen. Diese Einwilligung kann ich jederzeit in den Einstellungen widerrufen.", grant: "Einwilligung erteilen", granted: "Einwilligung aktiv", withdraw: "Einwilligung widerrufen", withdrawn: "Einwilligung wurde widerrufen. Health-Sync und personalisierte Analysen sind gestoppt.", failed: "Einwilligung konnte nicht aktualisiert werden.", legal: ["Impressum", "Datenschutz", "Nutzungsbedingungen (AGB)"] },
    en: { title: "Personalized analysis", exact: "I expressly consent to Kryvio processing my fitness, nutrition, and body data to calculate personalized analyses and goals. I can withdraw this consent at any time in Settings.", grant: "Grant consent", granted: "Consent active", withdraw: "Withdraw consent", withdrawn: "Consent was withdrawn. Health sync and personalized analysis are stopped.", failed: "Consent could not be updated.", legal: ["Imprint", "Privacy", "Terms of Use"] },
    tr: { title: "Kişiselleştirilmiş analiz", exact: "Kryvio'nun kişiselleştirilmiş analizler ve hedefler hesaplamak için fitness, beslenme ve vücut verilerimi işlemesine açıkça izin veriyorum. Bu izni Ayarlar'dan istediğim zaman geri çekebilirim.", grant: "İzin ver", granted: "İzin aktif", withdraw: "İzni geri çek", withdrawn: "İzin geri çekildi. Sağlık senkronizasyonu ve kişiselleştirilmiş analiz durduruldu.", failed: "İzin güncellenemedi.", legal: ["Künye", "Gizlilik", "Kullanım Koşulları"] },
  }[locale]
  const wearableCopy = {
    de: { title: "Wearable-Summaries", exact: "Ich willige ausdrücklich ein, dass Kryvio die von mir ausgewählten Fitness- und Recovery-Daten aus Health Connect oder Apple Health liest und daraus tägliche Summaries für meinen Kryvio-Plan verarbeitet. Diese Einwilligung kann ich jederzeit widerrufen.", grant: "Wearable-Einwilligung erteilen", granted: "Wearable-Einwilligung aktiv", withdraw: "Wearable-Einwilligung widerrufen", withdrawn: "Wearable-Daten und daraus abgeleitete Recovery-Zustände wurden entfernt.", failed: "Wearable-Einwilligung konnte nicht aktualisiert werden." },
    en: { title: "Wearable summaries", exact: "I expressly consent to Kryvio reading the fitness and recovery data I select from Health Connect or Apple Health and processing daily summaries for my Kryvio plan. I can withdraw this consent at any time.", grant: "Grant wearable consent", granted: "Wearable consent active", withdraw: "Withdraw wearable consent", withdrawn: "Wearable data and derived recovery states were removed.", failed: "Wearable consent could not be updated." },
    tr: { title: "Wearable özetleri", exact: "Kryvio'nun Health Connect veya Apple Health'ten seçtiğim fitness ve toparlanma verilerini okumasına ve Kryvio planım için günlük özetleri işlemesine açıkça izin veriyorum. Bu izni istediğim zaman geri çekebilirim.", grant: "Wearable izni ver", granted: "Wearable izni aktif", withdraw: "Wearable iznini geri çek", withdrawn: "Wearable verileri ve türetilmiş toparlanma durumları silindi.", failed: "Wearable izni güncellenemedi." },
  }[locale]
  const privacyCopy = {
    de: { title: "Deine Daten", export: "Daten exportieren", exported: "Dein Kryvio-Datenexport wurde erstellt.", delete: "Konto und Daten löschen", deleteBody: "Diese Aktion löscht dein Auth-Konto, alle Kryvio-Daten und private Feedback-Screenshots unwiderruflich. Gib DELETE KRYVIO ein.", cancel: "Abbrechen", failed: "Die Datenschutzaktion konnte nicht abgeschlossen werden.", reauth: "Melde dich aus Sicherheitsgründen erneut an und wiederhole danach die Kontolöschung." },
    en: { title: "Your data", export: "Export data", exported: "Your Kryvio data export was created.", delete: "Delete account and data", deleteBody: "This permanently deletes your auth account, all Kryvio data, and private feedback screenshots. Enter DELETE KRYVIO.", cancel: "Cancel", failed: "The privacy action could not be completed.", reauth: "For security, sign in again and then repeat account deletion." },
    tr: { title: "Verilerin", export: "Verileri dışa aktar", exported: "Kryvio veri dışa aktarımın oluşturuldu.", delete: "Hesabı ve verileri sil", deleteBody: "Bu işlem kimlik hesabını, tüm Kryvio verilerini ve özel geri bildirim ekran görüntülerini kalıcı olarak siler. DELETE KRYVIO yaz.", cancel: "İptal", failed: "Gizlilik işlemi tamamlanamadı.", reauth: "Güvenlik için yeniden giriş yapın ve ardından hesap silme işlemini tekrarlayın." },
  }[locale]
  async function saveReminder(nextEnabled = enabled) {
    setStatus("")
    try {
      if (nextEnabled) await requestMorningBriefing(time, locale)
      else await platformCapabilities.notifications.cancelMorningBriefing()
      await updateMobileSettings(session, { morning_briefing_enabled: nextEnabled, morning_briefing_time: time, locale })
      setEnabled(nextEnabled); setStatus(c.saved); onRefresh()
    } catch { setStatus(c.notificationError) }
  }
  async function changeLocale(next: ProductLocale) {
    onLocale(next)
    await Promise.all([
      updateMobileSettings(session, { locale: next }),
      updateMobileProfile(session, { locale: next }),
    ])
    onRefresh()
  }
  async function saveAllergies() {
    setStatus("")
    try { await updateMobileProfile(session, { food_allergies: allergies }); setStatus(c.saved); onRefresh() }
    catch { setStatus(c.notificationError) }
  }
  function toggleAllergy(key: string) { setAllergies((current) => current.includes(key) ? current.filter((item) => item !== key) : [...current, key]) }
  async function updateConsent(accepted: boolean) {
    setConsentBusy(true); setStatus("")
    try {
      await setMobileHealthConsent(session, accepted)
      setConsentChecked(false)
      setStatus(accepted ? consentCopy.granted : consentCopy.withdrawn)
      onRefresh()
    } catch { setStatus(consentCopy.failed) }
    finally { setConsentBusy(false) }
  }
  async function updateWearableConsent(accepted: boolean) {
    setWearableBusy(true); setStatus("")
    try {
      await setMobileWearableConsent(session, accepted)
      setWearableChecked(false)
      setStatus(accepted ? wearableCopy.granted : wearableCopy.withdrawn)
      onRefresh()
    } catch { setStatus(wearableCopy.failed) }
    finally { setWearableBusy(false) }
  }
  async function exportData() {
    setPrivacyBusy(true); setStatus("")
    try {
      const payload = await loadMobilePrivacyExport(session)
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" })
      const file = new File([blob], `kryvio-data-${new Date().toISOString().slice(0, 10)}.json`, { type: "application/json" })
      const sharing = navigator as Navigator & { canShare?: (data: ShareData) => boolean; share?: (data: ShareData) => Promise<void> }
      if (sharing.share && (!sharing.canShare || sharing.canShare({ files: [file] }))) await sharing.share({ files: [file], title: "Kryvio data export" })
      else {
        const url = URL.createObjectURL(blob)
        const link = document.createElement("a")
        link.href = url; link.download = file.name; link.click()
        setTimeout(() => URL.revokeObjectURL(url), 1_000)
      }
      setStatus(privacyCopy.exported)
    } catch { setStatus(privacyCopy.failed) }
    finally { setPrivacyBusy(false) }
  }
  async function deleteAccount() {
    if (deleteConfirmation !== "DELETE KRYVIO") return
    setPrivacyBusy(true); setStatus("")
    try {
      await deleteMobileAccount(session, "DELETE KRYVIO")
      onLogout()
    } catch (error) { setStatus(isKryvioApiError(error) && error.serverCode === "reauthentication_required" ? privacyCopy.reauth : privacyCopy.failed); setPrivacyBusy(false) }
  }
  async function saveWeight() {
    const value = Number(weight.replace(",", "."))
    if (!Number.isFinite(value) || value < 30 || value > 350 || weightBusy) {
      setStatus(foundation.common.weight.invalid)
      return
    }
    setWeightBusy(true); setStatus("")
    try {
      await addBodyWeight(session, Math.round(value * 10) / 10)
      setStatus(foundation.common.weight.saved)
      onRefresh()
    } catch { setStatus(foundation.common.weight.failed) }
    finally { setWeightBusy(false) }
  }
  const weightCopy = foundation.common.weight
  return <section className="screen secondary-screen">
    <header className="screen-intro compact-intro"><p className="eyebrow"><KryvioSystemIcon name="profile" size={18} />Kryvio Account</p><h1>{c.profile}</h1><p>{String(data?.profile?.email || session.user.email || "")}</p></header>
    <div className="profile-identity"><span>{String(data?.profile?.name || "K").slice(0, 1).toUpperCase()}</span><div><strong>{String(data?.profile?.name || "Athlete")}</strong><small>{String(data?.profile?.goal || "Performance")}</small></div></div>
    <div className="current-plan profile-plan"><small>{c.current}</small><strong>{String(data?.entitlement?.plan || data?.plan || "free").toUpperCase()} {data?.plan && data.plan !== "free" ? c.active : ""}</strong></div>
    <section className="weight-settings"><header><KryvioSystemIcon name="weight" size={38} /><div><strong>{weightCopy.title}</strong><small>{weightCopy.body}</small></div></header><div className="weight-snapshot"><span><small>{weightCopy.current}</small><strong>{data?.weightHistory?.[0]?.weightKg ? `${data.weightHistory[0].weightKg.toFixed(1)} kg` : "-"}</strong></span><span><small>{weightCopy.trend}</small><strong>{data?.energyExpenditure?.trendWeightKg ? `${data.energyExpenditure.trendWeightKg.toFixed(1)} kg` : "-"}</strong></span></div><label><span>{weightCopy.current}</span><div><input type="number" inputMode="decimal" min="30" max="350" step="0.1" value={weight} onChange={(event) => setWeight(event.target.value)} /><b>kg</b></div></label><button type="button" className="primary full" disabled={!consentGranted || weightBusy} onClick={() => void saveWeight()}>{weightBusy ? <Loader2 className="spin" /> : <KryvioSystemIcon name="weight" size={20} />}{weightCopy.save}</button>{!consentGranted && <p>{weightCopy.consent}</p>}</section>
    <div className="settings-block"><div className="settings-section-title"><KryvioSystemIcon name="language" size={28} /><strong>{c.language}</strong></div><label>{c.language}<select value={locale} onChange={(event) => void changeLocale(event.target.value as ProductLocale)}><option value="en">English</option><option value="de">Deutsch</option><option value="tr">Türkçe</option></select></label><div className="reminder-row"><div><KryvioSystemIcon name="reminders" size={30} /><span><strong>{c.reminder}</strong><small>{c.reminderBody}</small></span></div><button className={enabled ? "toggle active" : "toggle"} aria-pressed={enabled} onClick={() => void saveReminder(!enabled)}><span /></button></div><label>{c.time}<input type="time" value={time} onChange={(event) => setTime(event.target.value)} /></label><button className="primary full" onClick={() => void saveReminder()}><Check />{c.save}</button></div>
    <fieldset className="mobile-allergies"><legend>{allergyCopy.title}</legend><div>{allergyKeys.map((key, index) => <label key={key}><input type="checkbox" checked={allergies.includes(key)} onChange={() => toggleAllergy(key)} /><span>{allergyCopy.labels[index]}</span></label>)}</div><p>{allergyCopy.warning}</p><button className="primary full" onClick={() => void saveAllergies()}><Check />{c.save}</button></fieldset>
    <section className="mobile-consent-settings"><header><KryvioSystemIcon name="healthInsights" size={28} /><div><strong>{consentCopy.title}</strong><small>{consentGranted ? consentCopy.granted : foundation.common.notActive}</small></div></header>{!consentGranted && <label><input type="checkbox" checked={consentChecked} onChange={(event) => setConsentChecked(event.target.checked)} /><span>{consentCopy.exact}</span></label>}<button type="button" className={consentGranted ? "secondary full" : "primary full"} disabled={consentBusy || (!consentGranted && !consentChecked)} onClick={() => void updateConsent(!consentGranted)}>{consentBusy ? <Loader2 className="spin" /> : <KryvioSystemIcon name="healthInsights" size={20} />}{consentGranted ? consentCopy.withdraw : consentCopy.grant}</button></section>
    <section className="mobile-consent-settings"><header><KryvioSystemIcon name="devices" size={28} /><div><strong>{wearableCopy.title}</strong><small>{wearableGranted ? wearableCopy.granted : foundation.common.notActive}</small></div></header>{!wearableGranted && <label><input type="checkbox" checked={wearableChecked} onChange={(event) => setWearableChecked(event.target.checked)} /><span>{wearableCopy.exact}</span></label>}<button type="button" className={wearableGranted ? "secondary full" : "primary full"} disabled={wearableBusy || (!wearableGranted && (!wearableChecked || !consentGranted))} onClick={() => void updateWearableConsent(!wearableGranted)}>{wearableBusy ? <Loader2 className="spin" /> : <KryvioSystemIcon name="devices" size={20} />}{wearableGranted ? wearableCopy.withdraw : wearableCopy.grant}</button></section>
    <section className="mobile-data-controls"><header><KryvioSystemIcon name="privacy" size={28} /><strong>{privacyCopy.title}</strong></header><MobileRecoveryDataOverview session={session} locale={locale} /><button type="button" className="secondary full" disabled={privacyBusy} onClick={() => void exportData()}>{privacyBusy ? <Loader2 className="spin" /> : <KryvioSystemIcon name="export" size={20} />}{privacyCopy.export}</button>{deleteOpen ? <div className="mobile-delete-confirm"><p>{privacyCopy.deleteBody}</p><input autoComplete="off" value={deleteConfirmation} onChange={(event) => setDeleteConfirmation(event.target.value)} placeholder="DELETE KRYVIO" /><div><button type="button" className="secondary" disabled={privacyBusy} onClick={() => { setDeleteOpen(false); setDeleteConfirmation("") }}>{privacyCopy.cancel}</button><button type="button" className="danger" disabled={privacyBusy || deleteConfirmation !== "DELETE KRYVIO"} onClick={() => void deleteAccount()}><Trash2 />{privacyCopy.delete}</button></div></div> : <button type="button" className="danger full" disabled={privacyBusy} onClick={() => setDeleteOpen(true)}><Trash2 />{privacyCopy.delete}</button>}</section>
    {status && <p className="inline-status">{status}</p>}
    <div className="mobile-legal-links">{legalLinkCopy[locale].map((link) => <button key={link.kind} type="button" onClick={() => onOpenLegal(link.kind)}><span><KryvioSystemIcon name={link.icon} size={22} />{link.label}</span><ArrowRight /></button>)}</div>
    <button className="account-action" type="button" onClick={onLogout}><KryvioSystemIcon name="logout" size={22} />{c.logout}</button>
  </section>
}

function MobileRecoveryDataOverview({ session, locale }: { session: Session; locale: ProductLocale }) {
  const [summary, setSummary] = useState<Awaited<ReturnType<typeof loadMobileRecoveryPrivacySummary>> | null>(null)
  const [failed, setFailed] = useState(false)
  const c = {
    de: { loading: "Recovery-Daten werden geladen", failed: "Datenübersicht nicht verfügbar", latest: "Zuletzt", labels: { wearable_summaries: "Wearable-Summaries", manual_checkins: "Manuelle Check-ins", recovery_states: "Trainingsbereitschaft", daily_decisions: "Tagesentscheidungen" }, trust: "Keine Rohdaten, Scan-Fotos oder Werbenutzung" },
    en: { loading: "Loading recovery data", failed: "Data overview unavailable", latest: "Latest", labels: { wearable_summaries: "Wearable summaries", manual_checkins: "Manual check-ins", recovery_states: "Training readiness", daily_decisions: "Daily decisions" }, trust: "No raw records, scan photos, or advertising use" },
    tr: { loading: "Toparlanma verileri yükleniyor", failed: "Veri özeti kullanılamıyor", latest: "Son", labels: { wearable_summaries: "Wearable özetleri", manual_checkins: "Manuel check-in'ler", recovery_states: "Antrenman hazırlığı", daily_decisions: "Günlük kararlar" }, trust: "Ham kayıt, tarama fotoğrafı veya reklam kullanımı yok" },
  }[locale]
  useEffect(() => {
    let active = true
    void loadMobileRecoveryPrivacySummary(session).then((value) => { if (active) setSummary(value) }).catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [session])
  if (failed) return <p className="mobile-data-state">{c.failed}</p>
  if (!summary) return <p className="mobile-data-state">{c.loading}</p>
  return <div className="mobile-recovery-data"><dl>{summary.categories.map((category) => <div key={category.key}><dt>{c.labels[category.key as keyof typeof c.labels] ?? category.key}</dt><dd>{category.count}</dd><small>{category.latestDate ? `${c.latest}: ${category.latestDate}` : "-"}</small></div>)}</dl><p><Check />{c.trust}</p></div>
}

export function CommunityMobileScreen({ session, locale }: { session: Session; locale: ProductLocale }) {
  const c = copy[locale]
  const [data, setData] = useState<{ friends: Array<Record<string, any>>; challenges: Array<Record<string, any>> }>({ friends: [], challenges: [] })
  const [name, setName] = useState("")
  const [busy, setBusy] = useState(true)
  const refresh = useCallback(async () => { setBusy(true); try { setData(await loadCommunity(session)) } finally { setBusy(false) } }, [session])
  useEffect(() => { void refresh() }, [refresh])
  async function add(event: FormEvent) { event.preventDefault(); if (!name.trim()) return; await addCommunityFriend(session, name); setName(""); await refresh() }
  return <section className="screen secondary-screen"><header className="screen-intro compact-intro"><p className="eyebrow"><Users />Kryvio Community</p><h1>{c.community}</h1><p>{c.communityBody}</p></header><form className="search-form friend-form" onSubmit={add}><Users /><input value={name} onChange={(event) => setName(event.target.value)} placeholder={c.friendName} /><button aria-label={c.addFriend}><ArrowRight /></button></form><div className="section-heading spaced"><span>{c.friends}</span><small>{data.friends.length}</small></div>{busy ? <Loader2 className="spin" /> : data.friends.length ? <div className="community-list">{data.friends.map((friend) => <div key={friend.id}><User /><span><strong>{friend.name}</strong><small>Level {friend.level} · {friend.streak}x</small></span></div>)}</div> : <p className="empty-copy">{c.noFriends}</p>}<div className="section-heading spaced"><span>{c.challenges}</span><small>{data.challenges.length}</small></div><div className="community-list">{data.challenges.map((challenge) => <div key={challenge.id}><HeartPulse /><span><strong>{challenge.title}</strong><small>{challenge.progress}% · {challenge.goal}</small></span></div>)}</div></section>
}

export function MobileOnboarding({ session, locale, onDone }: { session: Session; locale: ProductLocale; onDone: () => void }) {
  const legacyStorageKey = `kryvio:onboarding:v40:${session.user.id}`
  const storageKey = accountStorageKey("kryvio-onboarding-v41", currentAccountStorageScope(session.user.id))
  const [initial, setInitial] = useState<OnboardingDraft | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  useEffect(() => {
    const fallback = createDefaultOnboardingDraft(locale, { name: session.user.user_metadata?.name || "" })
    void platformCapabilities.storage.get(storageKey).then((value) => {
      try { setInitial(value ? { ...fallback, ...JSON.parse(value), locale } : fallback) }
      catch { setInitial(fallback) }
    }).finally(() => platformCapabilities.storage.remove(legacyStorageKey).catch(() => undefined))
  }, [legacyStorageKey, locale, session.user.user_metadata?.name, storageKey])
  async function complete(draft: OnboardingDraft) {
    setBusy(true); setError("")
    try { await completeMobileOnboarding(session, draft); await platformCapabilities.storage.remove(storageKey); onDone() }
    catch (reason) { setError(mobileOnboardingError(locale, reason)) }
    finally { setBusy(false) }
  }
  if (!initial) return <main className="centered"><Loader2 className="spin" /></main>
  return <CalibrationFlow locale={locale} initial={initial} busy={busy} error={error} onDraftChange={(draft) => void platformCapabilities.storage.set(storageKey, JSON.stringify(draft))} onComplete={(draft) => void complete(draft)} />
}

function mobileOnboardingError(locale: ProductLocale, reason: unknown) {
  const localized = getFoundationCopy(locale).common.onboarding
  const serverCode = isKryvioApiError(reason) ? reason.serverCode : reason instanceof Error ? reason.message : ""
  if (serverCode === "invalid_calibration") return localized.invalid
  if (serverCode === "unauthorized") return localized.unauthorized
  if (isKryvioApiError(reason) && reason.code === "timeout") return localized.timeout
  return copy[locale].onboardingError
}

export function SupplementsMobileScreen({ session, data, locale, onRefresh }: { session: Session; data: MobileData; locale: ProductLocale; onRefresh: () => void }) {
  const localized = getFoundationCopy(locale).common.onboarding
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const run = async (action: () => Promise<unknown>) => {
    setBusy(true); setError("")
    try { await action(); onRefresh() }
    catch { setError(localized.supplementSaveError) }
    finally { setBusy(false) }
  }
  return <section className="screen secondary-screen"><SupplementsPanel locale={locale} routines={data.supplements} today={data.supplementToday} busy={busy} onCreate={(routine) => void run(() => createSupplementRoutine(session, routine))} onUpdate={(id, values) => void run(() => updateSupplementRoutine(session, id, values))} onDelete={(id) => void run(() => deleteSupplementRoutine(session, id))} onLog={(id, status) => void run(() => logSupplementRoutine(session, id, status))} />{error && <p className="inline-status error" role="alert">{error}</p>}</section>
}
