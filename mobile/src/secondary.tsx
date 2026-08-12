import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import type { Session } from "@supabase/supabase-js"
import { createDefaultOnboardingDraft, createOnboardingResumeSnapshot, isKryvioApiError, normalizeProductCapabilities, parseOnboardingResumeSnapshot, resolveProductCapabilities, unavailableBillingCatalog, type BillingCatalog, type BillingCatalogItem, type BillingPurchaseState, type BodyCompositionMeasurement, type LegalDocumentKind, type OnboardingDraft, type OnboardingResumeSnapshot, type ProductLocale } from "@kryvio/core"
import { AccountHeader, AccountProfileSummary, AccountRow, AccountSection, BodyCompositionPanel, CalibrationFlow, KryvioSystemIcon, MembershipAccountActions, MembershipCurrentPlan, MembershipLegalLinks, MembershipOfferList, MembershipPlanComparison, MembershipPlanHero, MembershipPlanSelector, MembershipPreparedToday, ProductState, SupplementsPanel, bodyCompositionErrorMessage, buildDailyIntelligenceView, createGoalSummary, createWeightSummary, getAccountCopy, getFoundationCopy, membershipOfferKey, type BodyCompositionSaveInput, type KryvioSystemIconName } from "@kryvio/product-ui"
import { PersonalizationIntelligence, getPersonalizationCopy, type PersonalizationDecision, type PersonalizationMemoryItem, type PersonalizationPendingConfirmation, type PersonalizationTypedValue } from "@kryvio/product-ui"
import { ArrowRight, Check, ChevronDown, HeartPulse, ImagePlus, Loader2, Send, Trash2, User, Users } from "lucide-react"
import { addBodyWeight, addCommunityFriend, completeMobileOnboarding, createSupplementRoutine, deleteMobileAccount, deleteSupplementRoutine, loadCommunity, loadMobileBodyComposition, loadMobilePrivacyExport, loadMobileRecoveryPrivacySummary, logSupplementRoutine, recordMobileDailyEvent, removeMobileBodyComposition, restoreGooglePlayPurchases, saveMobileBodyComposition, setMobileHealthConsent, setMobileWearableConsent, submitBetaFeedback, updateMobileProfile, updateMobileSettings, updateSupplementRoutine, verifyGooglePlayPurchase, type MobileBodyCompositionResponse, type MobileData } from "./api"
import { correctMobilePersonalMemory, forgetMobilePersonalMemory, loadMobilePersonalization, resetMobilePersonalization, setMobilePersonalizationEnabled, type MobilePersonalizationOverview } from "./api"
import { confirmMobileIntelligenceDecision } from "./intelligenceConfirmationApi"
import { platformCapabilities, requestMorningBriefing } from "./platform"
import { sanitizeFeedbackScreenshot } from "../../lib/feedbackImage"
import { loadNativeBillingCatalog, restoreNativePurchases, startNativePurchase } from "./billing"
import { accountStorageKey, currentAccountStorageScope } from "./accountScope"
import { ActionGate } from "./actionState"
import { recordQaAction } from "./qaRuntime"
import { pendingIntelligenceConfirmations } from "./offline"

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
    { kind: "fairUse", label: "Fair Use", icon: "membership" },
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
    { kind: "fairUse", label: "Fair Use", icon: "membership" },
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
    { kind: "fairUse", label: "Adil Kullanım", icon: "membership" },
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
  de: { store: "Google Play", comparison: "Planvergleich", monthly: "Monatlich", yearly: "Jährlich", choose: "Auswählen", restore: "Käufe wiederherstellen", loading: "Store-Produkte werden geladen.", verifying: "Kauf wird sicher geprüft.", pending: "Zahlung ist noch ausstehend.", active: "Mitgliedschaft wurde aktualisiert.", canceled: "Kauf wurde abgebrochen.", failed: "Kauf konnte nicht abgeschlossen werden.", none: "Kein wiederherstellbarer Kauf gefunden.", restored: "Mitgliedschaft wurde wiederhergestellt.", locked: "Käufe bleiben während der Closed Beta deaktiviert. Storepreise werden erst bei freigegebenem Billing angezeigt.", unavailable: "Google Play ist derzeit nicht erreichbar. Dein bestehender Zugang bleibt unverändert." },
  en: { store: "Google Play", comparison: "Plan comparison", monthly: "Monthly", yearly: "Yearly", choose: "Choose", restore: "Restore purchases", loading: "Loading store products.", verifying: "Securely verifying purchase.", pending: "Payment is still pending.", active: "Membership was updated.", canceled: "Purchase was canceled.", failed: "Purchase could not be completed.", none: "No restorable purchase was found.", restored: "Membership was restored.", locked: "Purchases remain disabled during the closed beta. Store prices appear only after billing is approved.", unavailable: "Google Play is currently unavailable. Your existing access remains unchanged." },
  tr: { store: "Google Play", comparison: "Plan karşılaştırması", monthly: "Aylık", yearly: "Yıllık", choose: "Seç", restore: "Satın alımları geri yükle", loading: "Mağaza ürünleri yükleniyor.", verifying: "Satın alım güvenli biçimde doğrulanıyor.", pending: "Ödeme hâlâ beklemede.", active: "Üyelik güncellendi.", canceled: "Satın alım iptal edildi.", failed: "Satın alım tamamlanamadı.", none: "Geri yüklenecek satın alım bulunamadı.", restored: "Üyelik geri yüklendi.", locked: "Kapalı beta boyunca satın alımlar devre dışıdır. Mağaza fiyatları yalnızca billing onayından sonra gösterilir.", unavailable: "Google Play'e şu anda ulaşılamıyor. Mevcut erişimin değişmedi." },
} as const

export function MoreHub({ locale, data, onOpen, onLogout }: { locale: ProductLocale; data: MobileData | null; onOpen: (route: MoreRoute) => void; onLogout: () => void }) {
  const c = copy[locale]
  const foundation = getFoundationCopy(locale)
  const account = getAccountCopy(locale)
  if (!data) return <section className="screen secondary-screen account-hub"><ProductState kind="loading" compact title={foundation.states.loading} body={foundation.states.loading} /></section>
  const plan = data.truth.currentPlan ?? data.entitlement?.plan ?? data.plan ?? "free"
  const accountName = String(data?.profile?.name || "").trim()
  const planLabel = `Kryvio ${plan === "ultra" ? "Ultra" : plan === "pro" ? "Pro" : "Free"}`
  const syncValue = !data.healthConsent.granted ? account.rows.permissionRequired : data.wearableConsent.granted ? account.rows.connected : account.rows.notConnected
  return <section className="screen secondary-screen account-hub">
    <AccountHeader locale={locale} name={accountName} plan={plan} onMembership={() => onOpen("premium")} />
    <AccountSection title={account.sections.profile}>
      <AccountRow icon="weight" label={account.rows.weightGoals} detail={account.rows.weightGoalsDetail} onClick={() => onOpen("profile")} />
      <AccountRow icon="language" label={account.rows.unitsLanguage} detail={account.rows.unitsLanguageDetail} onClick={() => onOpen("profile")} />
    </AccountSection>
    <AccountSection title={account.sections.membership}>
      <AccountRow icon="membership" label={account.rows.currentPlan} value={planLabel} onClick={() => onOpen("premium")} />
      <AccountRow icon="membership" label={account.rows.managePlan} detail={account.rows.managePlanDetail} onClick={() => onOpen("premium")} />
    </AccountSection>
    <AccountSection title={account.sections.healthData}>
      <AccountRow icon="devices" label={account.rows.devices} detail={account.rows.devicesDetail} onClick={() => onOpen("devices")} />
      <AccountRow icon="healthInsights" label={account.rows.permissions} detail={account.rows.permissionsDetail} value={data.healthConsent.granted ? account.rows.connected : account.rows.permissionRequired} onClick={() => onOpen("profile")} />
      <AccountRow icon="cloudBackup" label={account.rows.syncStatus} value={syncValue} onClick={() => onOpen("devices")} />
    </AccountSection>
    <AccountSection title={account.sections.privacySupport}>
      <AccountRow icon="export" label={account.rows.exportData} detail={account.rows.exportDataDetail} onClick={() => onOpen("profile")} />
      <AccountRow icon="privacy" label={account.rows.deleteAccount} detail={account.rows.deleteAccountDetail} onClick={() => onOpen("profile")} destructive />
      <AccountRow icon="support" label={account.rows.support} detail={account.rows.supportDetail} onClick={() => onOpen("support")} />
      <AccountRow icon="dataSharing" label={account.rows.legal} detail={account.rows.legalDetail} onClick={() => onOpen("privacy")} />
    </AccountSection>
    <AccountSection title={account.sections.more}>
      <AccountRow icon="supplements" label={foundation.common.supplements} detail={foundation.common.supplementsDetail} onClick={() => onOpen("supplements")} />
      <AccountRow icon="feedback" label={c.feedback} detail={c.feedbackBody} onClick={() => onOpen("feedback")} />
      <AccountRow icon="community" label={c.community} detail={c.communityBody} onClick={() => onOpen("community")} />
    </AccountSection>
    <div className="profile-signout"><AccountRow icon="logout" label={account.rows.signOut} onClick={onLogout} destructive /></div>
  </section>
}

export function MembershipScreen({ session, data, locale, onRefresh, onOpenLegal }: { session: Session; data: MobileData | null; locale: ProductLocale; onRefresh: () => void; onOpenLegal: (kind: LegalDocumentKind) => void }) {
  const billingText = membershipCopy[locale]
  const [catalog, setCatalog] = useState<BillingCatalog>(() => data?.billingCatalog ?? unavailableBillingCatalog("google_play", "native_catalog_required"))
  const [purchaseState, setPurchaseState] = useState<BillingPurchaseState>("idle")
  const [status, setStatus] = useState("")
  const [activeOffer, setActiveOffer] = useState("")
  const plan = data?.truth.currentPlan ?? data?.entitlement?.plan ?? data?.plan ?? "free"
  const subscriptionStatus = data?.truth.subscriptionState ?? data?.entitlement?.status ?? "inactive"
  const [selectedPlan, setSelectedPlan] = useState<typeof plan>(() => plan)
  const capabilities = data?.truth.capabilities ?? normalizeProductCapabilities({
    plan,
    cookbook: data?.entitlement?.cookbook,
    deviceSync: data?.entitlement?.deviceSync,
    adaptiveMobility: data?.entitlement?.adaptiveMobility,
    aiRecipes: data?.entitlement?.aiRecipes,
  }, data?.capabilities)
  const capabilitiesByPlan = useMemo(() => ({
    free: resolveProductCapabilities({ plan: "free" }),
    pro: resolveProductCapabilities({ plan: "pro" }),
    ultra: resolveProductCapabilities({ plan: "ultra" }),
  }), [])
  const selectedCapabilities = selectedPlan === plan ? capabilities : capabilitiesByPlan[selectedPlan]
  const dailyView = useMemo(() => data?.truth ? buildDailyIntelligenceView({
    truth: data.truth,
    presentationLocale: locale,
    dashboard: data.dashboard,
    workoutTemplates: data.templates,
    workoutDisplayLocale: locale,
    supplements: {
      completed: data.supplementToday.filter((item) => item.log !== null).length,
      total: data.supplementToday.length,
    },
    intelligenceActivity: data.intelligenceActivity,
    now: data.truth.lastUpdatedAt,
  }) : null, [data, locale])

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
    setActiveOffer(membershipOfferKey(item))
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
    } finally {
      setActiveOffer("")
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

  async function manage() {
    try {
      await platformCapabilities.browser.open("https://play.google.com/store/account/subscriptions?package=com.kryvio.app")
    } catch {
      setStatus(billingText.unavailable)
    }
  }

  const busy = purchaseState === "loading" || purchaseState === "verifying"
  const currentOffer = catalog.products.find((item) => item.plan === plan && item.billingPeriod === "P1M")
    ?? catalog.products.find((item) => item.plan === plan)
    ?? null
  const selectedOffer = catalog.products.find((item) => item.plan === selectedPlan && item.billingPeriod === "P1M")
    ?? catalog.products.find((item) => item.plan === selectedPlan)
    ?? null
  const selectedProducts = catalog.products.filter((item) => item.plan === selectedPlan)
  return <section className="screen secondary-screen membership-native-page">
    <MembershipCurrentPlan locale={locale} plan={plan} status={subscriptionStatus} formattedPrice={currentOffer?.formattedPrice} billingPeriod={currentOffer?.billingPeriod} />

    <MembershipPlanSelector locale={locale} selectedPlan={selectedPlan} currentPlan={plan} onSelect={setSelectedPlan} />

    <MembershipPlanHero
      locale={locale}
      plan={selectedPlan}
      currentPlan={plan}
      status={subscriptionStatus}
      capabilities={selectedCapabilities}
      quota={selectedPlan === plan ? data?.aiQuota : null}
      offer={selectedOffer}
      catalogStatus={purchaseState === "loading" && catalog.products.length === 0 ? "loading" : catalog.status}
      purchaseState={purchaseState}
      busy={Boolean(selectedOffer && activeOffer === membershipOfferKey(selectedOffer))}
      onFairUse={() => onOpenLegal("fairUse")}
      onChoose={(item) => void buy(item)}
    />

    {selectedPlan === plan && <MembershipPreparedToday locale={locale} plan={plan} capabilities={capabilities} items={dailyView?.prepared ?? []} />}

    <MembershipPlanComparison locale={locale} selectedPlan={selectedPlan} capabilitiesByPlan={capabilitiesByPlan} onFairUse={() => onOpenLegal("fairUse")} />

    {selectedPlan !== "free" && <section className="membership-store" aria-label={billingText.store}>
      <div className="section-heading"><span>{billingText.store}</span></div>
      {selectedProducts.length > 0 && <MembershipOfferList locale={locale} items={selectedProducts} activeKey={activeOffer} disabled={busy} onChoose={(item) => void buy(item)} />}
      {selectedProducts.length === 0 && purchaseState === "loading" && <ProductState compact kind="loading" title={billingText.loading} body={billingText.verifying} />}
      {selectedProducts.length === 0 && purchaseState !== "loading" && <ProductState compact kind={catalog.status === "unavailable" ? "error" : "empty"} title={catalog.status === "unavailable" ? billingText.unavailable : billingText.locked} body={catalog.status === "unavailable" ? billingText.failed : copy[locale].betaPayment} />}
    </section>}

    <MembershipAccountActions
      locale={locale}
      manageLoading={false}
      restoreLoading={busy}
      restoreDisabled={busy || catalog.provider !== "google_play"}
      onManage={() => void manage()}
      onRestore={() => void restore()}
      status={status || (purchaseState === "loading" ? billingText.loading : null)}
    />

    <MembershipLegalLinks locale={locale} onTerms={() => onOpenLegal("subscriptionTerms")} onFairUse={() => onOpenLegal("fairUse")} />
  </section>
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

export function ProfileSettingsScreen({ session, data, locale, onLocale, onRefresh, onOpenLegal, onMembership, onDevices, onLogout }: { session: Session; data: MobileData | null; locale: ProductLocale; onLocale: (locale: ProductLocale) => void; onRefresh: () => void; onOpenLegal: (route: LegalDocumentKind) => void; onMembership: () => void; onDevices: () => void; onLogout: () => void }) {
  const c = copy[locale]
  const foundation = getFoundationCopy(locale)
  const account = getAccountCopy(locale)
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
  const [weightEditorOpen, setWeightEditorOpen] = useState(false)
  const [bodyData, setBodyData] = useState<MobileBodyCompositionResponse | null>(null)
  const [bodyBusy, setBodyBusy] = useState(false)
  const [bodyError, setBodyError] = useState("")
  const [personalization, setPersonalization] = useState<MobilePersonalizationOverview | null>(null)
  const [personalizationUnavailable, setPersonalizationUnavailable] = useState(false)
  const [personalizationError, setPersonalizationError] = useState("")
  const [personalizationStatus, setPersonalizationStatus] = useState("")
  const [personalizationBusy, setPersonalizationBusy] = useState(false)
  const [pendingConfirmations, setPendingConfirmations] = useState<PersonalizationPendingConfirmation[]>([])
  const consentGranted = Boolean(data?.healthConsent?.granted)
  const wearableGranted = Boolean(data?.wearableConsent?.granted)
  const plan = data?.truth.currentPlan ?? data?.entitlement?.plan ?? data?.plan ?? "free"
  const planLabel = `Kryvio ${plan === "ultra" ? "Ultra" : plan === "pro" ? "Pro" : "Free"}`
  const weightSummary = useMemo(() => createWeightSummary({ locale, currentWeightKg: Number(data?.profile?.weight_kg), entries: data?.weightHistory }), [data?.profile?.weight_kg, data?.weightHistory, locale])
  const goalSummary = useMemo(() => createGoalSummary({ locale, goal: data?.profile?.goal, targetWeightKg: Number(data?.profile?.target_weight_kg), userDetail: data?.profile?.goal_detail }), [data?.profile?.goal, data?.profile?.goal_detail, data?.profile?.target_weight_kg, locale])
  const bodySnapshot = bodyData?.snapshot ?? data?.truth.bodyComposition ?? null
  const personalizationCopy = getPersonalizationCopy(locale)
  const reloadPersonalization = useCallback(async () => {
    try {
      const [overview, pending] = await Promise.all([
        loadMobilePersonalization(session),
        pendingIntelligenceConfirmations(session.user.id),
      ])
      setPersonalization(overview)
      setPendingConfirmations(pending)
      setPersonalizationUnavailable(false)
      setPersonalizationError("")
    } catch (error) {
      if (isKryvioApiError(error) && error.status === 503 && (error.serverCode === "intelligence_v1_unavailable" || error.serverCode === "intelligence_schema_unavailable")) {
        setPersonalization(null)
        setPersonalizationUnavailable(true)
        setPersonalizationError("")
        return
      }
      setPersonalizationError(personalizationCopy.failed)
    }
  }, [personalizationCopy.failed, session])
  useEffect(() => {
    let activeRequest = true
    void loadMobileBodyComposition(session).then((snapshot) => {
      if (activeRequest) { setBodyData(snapshot); setBodyError("") }
    }).catch(() => {
      if (activeRequest) setBodyError(bodyCompositionErrorMessage(locale))
    })
    return () => { activeRequest = false }
  }, [locale, session])
  useEffect(() => { void reloadPersonalization() }, [data?.truth.lastUpdatedAt, reloadPersonalization])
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
    if (next === locale) return
    setStatus("")
    onLocale(next)
    await Promise.all([
      updateMobileSettings(session, { locale: next }),
      updateMobileProfile(session, { locale: next }),
    ])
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
      setBodyData(await loadMobileBodyComposition(session))
      setStatus(foundation.common.weight.saved)
      onRefresh()
    } catch { setStatus(foundation.common.weight.failed) }
    finally { setWeightBusy(false) }
  }
  async function saveBodyComposition(input: BodyCompositionSaveInput) {
    if (bodyBusy) return
    setBodyBusy(true); setBodyError("")
    try {
      await saveMobileBodyComposition(session, input)
      setBodyData(await loadMobileBodyComposition(session))
      onRefresh()
    } catch {
      setBodyError(bodyCompositionErrorMessage(locale))
      throw new Error("body_composition_save_failed")
    } finally {
      setBodyBusy(false)
    }
  }
  async function removeBodyComposition(measurement: BodyCompositionMeasurement) {
    if (bodyBusy) return
    setBodyBusy(true); setBodyError("")
    try {
      await removeMobileBodyComposition(session, measurement.id)
      setBodyData(await loadMobileBodyComposition(session))
      onRefresh()
    } catch {
      setBodyError(bodyCompositionErrorMessage(locale))
    } finally {
      setBodyBusy(false)
    }
  }
  async function runPersonalizationMutation(operation: () => Promise<unknown>) {
    if (personalizationBusy) return
    setPersonalizationBusy(true)
    setPersonalizationStatus(personalizationCopy.loading)
    try {
      await operation()
      await reloadPersonalization()
      setPersonalizationStatus(personalizationCopy.saved)
    } catch {
      setPersonalizationStatus(personalizationCopy.failed)
    } finally {
      setPersonalizationBusy(false)
    }
  }
  async function correctMemory(item: PersonalizationMemoryItem, value: PersonalizationTypedValue) {
    await runPersonalizationMutation(() => correctMobilePersonalMemory(session, item.stableId, item.resultVersion, value))
  }
  async function forgetMemory(item: PersonalizationMemoryItem) {
    await runPersonalizationMutation(() => forgetMobilePersonalMemory(session, item.stableId, item.resultVersion))
  }
  async function confirmProgression(decision: PersonalizationDecision, requestId: string) {
    const result = await confirmMobileIntelligenceDecision(session, decision, requestId)
    await reloadPersonalization()
    if (!result.queued) onRefresh()
    return { queued: result.queued, replayed: result.result?.replayed === true }
  }
  const weightCopy = foundation.common.weight
  return <section className="screen secondary-screen account-profile-mobile">
    <AccountHeader locale={locale} name={String(data?.profile?.name || "")} plan={plan} onMembership={onMembership} />
    <AccountProfileSummary locale={locale} weight={weightSummary} goal={goalSummary} onEdit={() => setWeightEditorOpen((current) => !current)} />

    {weightEditorOpen && <section className="account-inline-editor" aria-label={weightCopy.title}>
      <p>{weightCopy.body}</p>
      <label><span>{weightCopy.current}</span><div><input type="number" inputMode="decimal" min="30" max="350" step="0.1" value={weight} onChange={(event) => setWeight(event.target.value)} /><b>kg</b></div></label>
      <button type="button" className="secondary full" disabled={!consentGranted || weightBusy} onClick={() => void saveWeight()}>{weightBusy ? <Loader2 className="spin" /> : <KryvioSystemIcon name="weight" size={20} />}{weightCopy.save}</button>
      {!consentGranted && <p>{weightCopy.consent}</p>}
    </section>}

    {bodySnapshot && <details className="account-body-composition-disclosure">
      <summary><span><strong>{account.rows.bodyComposition}</strong><small>{account.rows.bodyCompositionDetail}</small></span><ChevronDown aria-hidden="true" /></summary>
      <div className="account-body-composition-content"><BodyCompositionPanel locale={locale} snapshot={bodySnapshot} history={bodyData?.measurements ?? []} busy={bodyBusy} error={bodyError} onSave={saveBodyComposition} onRemove={removeBodyComposition} /></div>
    </details>}

    {personalization && <PersonalizationIntelligence locale={locale} data={personalization} busy={personalizationBusy} status={personalizationStatus} pendingConfirmations={pendingConfirmations} onToggle={(next) => runPersonalizationMutation(() => setMobilePersonalizationEnabled(session, next))} onCorrect={correctMemory} onForget={forgetMemory} onReset={() => runPersonalizationMutation(() => resetMobilePersonalization(session))} onExport={exportData} onConfirmDecision={confirmProgression} />}
    {!personalizationUnavailable && personalizationError && !personalization && <ProductState kind="data_error" title={personalizationCopy.title} body={personalizationError} actionLabel={foundation.actions.retry} onAction={() => void reloadPersonalization()} compact layout="inline" />}

    <AccountSection title={account.sections.profile}>
      <div className="account-control-row"><span><KryvioSystemIcon name="language" size={23} /><strong>{account.rows.unitsLanguage}</strong></span><select aria-label={c.language} value={locale} onChange={(event) => void changeLocale(event.target.value as ProductLocale)}><option value="en">English</option><option value="de">Deutsch</option><option value="tr">Türkçe</option></select></div>
      <details className="account-settings-disclosure"><summary><span><KryvioSystemIcon name="reminders" size={23} /><strong>{c.reminder}</strong><small>{c.reminderBody}</small></span><b>{enabled ? c.active : foundation.common.notActive}</b></summary><div><div className="reminder-row"><label>{c.time}<input type="time" value={time} onChange={(event) => setTime(event.target.value)} /></label><button className={enabled ? "toggle active" : "toggle"} aria-pressed={enabled} onClick={() => void saveReminder(!enabled)}><span /></button></div><button className="secondary full" onClick={() => void saveReminder()}><Check />{c.save}</button></div></details>
      <details className="account-settings-disclosure"><summary><span><KryvioSystemIcon name="profile" size={23} /><strong>{allergyCopy.title}</strong><small>{allergyCopy.warning}</small></span></summary><fieldset className="mobile-allergies"><div>{allergyKeys.map((key, index) => <label key={key}><input type="checkbox" checked={allergies.includes(key)} onChange={() => toggleAllergy(key)} /><span>{allergyCopy.labels[index]}</span></label>)}</div><button className="secondary full" onClick={() => void saveAllergies()}><Check />{c.save}</button></fieldset></details>
    </AccountSection>

    <AccountSection title={account.sections.membership}>
      <AccountRow icon="membership" label={account.rows.currentPlan} value={planLabel} onClick={onMembership} />
      <AccountRow icon="membership" label={account.rows.managePlan} detail={account.rows.managePlanDetail} onClick={onMembership} />
    </AccountSection>

    <AccountSection title={account.sections.healthData}>
      <AccountRow icon="devices" label={account.rows.devices} detail={account.rows.devicesDetail} value={wearableGranted ? account.rows.connected : account.rows.notConnected} onClick={onDevices} />
      <details className="account-settings-disclosure"><summary><span><KryvioSystemIcon name="healthInsights" size={23} /><strong>{consentCopy.title}</strong><small>{consentGranted ? consentCopy.granted : foundation.common.notActive}</small></span></summary><div className="mobile-consent-settings">{!consentGranted && <label><input type="checkbox" checked={consentChecked} onChange={(event) => setConsentChecked(event.target.checked)} /><span>{consentCopy.exact}</span></label>}<button type="button" className={consentGranted ? "secondary full" : "primary full"} disabled={consentBusy || (!consentGranted && !consentChecked)} onClick={() => void updateConsent(!consentGranted)}>{consentBusy ? <Loader2 className="spin" /> : <KryvioSystemIcon name="healthInsights" size={20} />}{consentGranted ? consentCopy.withdraw : consentCopy.grant}</button></div></details>
      <details className="account-settings-disclosure"><summary><span><KryvioSystemIcon name="devices" size={23} /><strong>{wearableCopy.title}</strong><small>{wearableGranted ? wearableCopy.granted : foundation.common.notActive}</small></span></summary><div className="mobile-consent-settings">{!wearableGranted && <label><input type="checkbox" checked={wearableChecked} onChange={(event) => setWearableChecked(event.target.checked)} /><span>{wearableCopy.exact}</span></label>}<button type="button" className={wearableGranted ? "secondary full" : "primary full"} disabled={wearableBusy || (!wearableGranted && (!wearableChecked || !consentGranted))} onClick={() => void updateWearableConsent(!wearableGranted)}>{wearableBusy ? <Loader2 className="spin" /> : <KryvioSystemIcon name="devices" size={20} />}{wearableGranted ? wearableCopy.withdraw : wearableCopy.grant}</button></div></details>
    </AccountSection>

    <AccountSection title={account.sections.privacySupport}>
      <details className="account-settings-disclosure"><summary><span><KryvioSystemIcon name="privacy" size={23} /><strong>{privacyCopy.title}</strong><small>{account.rows.permissionsDetail}</small></span></summary><MobileRecoveryDataOverview session={session} locale={locale} /></details>
      <AccountRow icon="export" label={privacyCopy.export} detail={account.rows.exportDataDetail} disabled={privacyBusy} onClick={() => void exportData()} />
      {deleteOpen ? <div className="mobile-delete-confirm"><p>{privacyCopy.deleteBody}</p><input autoComplete="off" value={deleteConfirmation} onChange={(event) => setDeleteConfirmation(event.target.value)} placeholder="DELETE KRYVIO" /><div><button type="button" className="secondary" disabled={privacyBusy} onClick={() => { setDeleteOpen(false); setDeleteConfirmation("") }}>{privacyCopy.cancel}</button><button type="button" className="danger" disabled={privacyBusy || deleteConfirmation !== "DELETE KRYVIO"} onClick={() => void deleteAccount()}><Trash2 />{privacyCopy.delete}</button></div></div> : <AccountRow icon="privacy" label={privacyCopy.delete} detail={account.rows.deleteAccountDetail} disabled={privacyBusy} onClick={() => setDeleteOpen(true)} destructive />}
      <AccountRow icon="support" label={account.rows.support} detail={account.rows.supportDetail} onClick={() => onOpenLegal("support")} />
      <details className="account-settings-disclosure account-legal-disclosure"><summary><span><KryvioSystemIcon name="dataSharing" size={23} /><strong>{account.rows.legal}</strong><small>{account.rows.legalDetail}</small></span></summary><div>{legalLinkCopy[locale].map((link) => <button key={link.kind} type="button" onClick={() => onOpenLegal(link.kind)}><span><KryvioSystemIcon name={link.icon} size={22} />{link.label}</span><ArrowRight /></button>)}</div></details>
    </AccountSection>
    {status && <p className="inline-status" role="status">{status}</p>}
    <div className="profile-signout"><AccountRow icon="logout" label={account.rows.signOut} onClick={onLogout} destructive /></div>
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
  const [initial, setInitial] = useState<OnboardingResumeSnapshot | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const completionGateRef = useRef(new ActionGate(recordQaAction))
  useEffect(() => {
    const fallback = createDefaultOnboardingDraft(locale, { name: session.user.user_metadata?.name || "" })
    void platformCapabilities.storage.get(storageKey).then((value) => {
      try { setInitial(value ? parseOnboardingResumeSnapshot(JSON.parse(value), fallback, locale) : createOnboardingResumeSnapshot(fallback, 0)) }
      catch { setInitial(createOnboardingResumeSnapshot(fallback, 0)) }
    }).finally(() => platformCapabilities.storage.remove(legacyStorageKey).catch(() => undefined))
  }, [legacyStorageKey, locale, session.user.user_metadata?.name, storageKey])
  async function complete(draft: OnboardingDraft) {
    return completionGateRef.current.run("onboarding:complete", async () => {
      setBusy(true); setError("")
      try { await completeMobileOnboarding(session, draft); await platformCapabilities.storage.remove(storageKey); onDone() }
      catch (reason) { setError(mobileOnboardingError(locale, reason)); throw reason }
      finally { setBusy(false) }
    })
  }
  if (!initial) return <main className="centered"><Loader2 className="spin" /></main>
  return <CalibrationFlow locale={locale} initial={initial.draft} initialStep={initial.step} busy={busy} error={error} onProgressChange={(draft, step) => void platformCapabilities.storage.set(storageKey, JSON.stringify(createOnboardingResumeSnapshot(draft, step)))} onComplete={(draft) => void complete(draft).catch(() => undefined)} />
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
  const supplementGateRef = useRef(new ActionGate(recordQaAction))
  const run = (actionId: string, action: () => Promise<unknown>) => {
    const operation = supplementGateRef.current.run(actionId, async () => {
      setBusy(true); setError("")
      try { await action(); onRefresh() }
      catch (reason) { setError(localized.supplementSaveError); throw reason }
      finally { setBusy(false) }
    })
    void operation.catch(() => undefined)
    return operation
  }
  return <section className="screen secondary-screen"><SupplementsPanel locale={locale} routines={data.supplements} today={data.supplementToday} busy={busy} onCreate={(routine) => void run("supplement:create", () => createSupplementRoutine(session, routine))} onUpdate={(id, values) => void run(`supplement:update:${id}`, () => updateSupplementRoutine(session, id, values))} onDelete={(id) => void run(`supplement:delete:${id}`, () => deleteSupplementRoutine(session, id))} onLog={(id, status) => void run(`supplement:log:${id}`, () => logSupplementRoutine(session, id, status))} />{error && <p className="inline-status error" role="alert">{error}</p>}</section>
}
