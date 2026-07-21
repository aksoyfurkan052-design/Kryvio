import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react"
import { App as CapacitorApp } from "@capacitor/app"
import { useCallback } from "react"
import { Capacitor } from "@capacitor/core"
import {
  Activity,
  Apple,
  ArrowRight,
  Barcode,
  BookOpen,
  Bot,
  Camera,
  CalendarDays,
  Check,
  ChevronRight,
  CircleDot,
  CloudOff,
  Copy,
  Dumbbell,
  Edit3,
  Eye,
  EyeOff,
  Footprints,
  Flashlight,
  HeartPulse,
  History,
  Home,
  Image as ImageIcon,
  Info,
  KeyRound,
  List,
  Loader2,
  LockKeyhole,
  LogOut,
  MessageCircle,
  Moon,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Smartphone,
  Star,
  Timer,
  Trash2,
  Utensils,
  Watch,
  X,
  type LucideIcon,
} from "lucide-react"
import type { Session } from "@supabase/supabase-js"
import { Plus as TabPlus, UserCircle as TabUser } from "@phosphor-icons/react"
import { createFoodReviewDraft, createReadinessView, createSyncStatus, dayKeyAt, formatNumber, hasCompleteCalibration, isKryvioApiError, isMobileBootstrapError, isOperationTimeout, isSupportedLocale, localizedExerciseName, localizedWorkoutName, MobileBootstrapError, normalizeWorkoutExerciseDraft, nutrientProfileFromServing, parseKryvioDeepLink, runtimeTimeZone, scaleFoodScanReference, scoreRangeLabel, sessionFromMfaVerification, withOperationDeadline, workoutDraftsFromExercises, workoutExerciseDraftErrors, workoutExercisesFromDrafts, type AnalyticsPayload, type AnalyticsRange, type AuthOperationState, type ExerciseMedia, type FoodReviewDraft, type FoodScanResultV2, type FoodScanResultV3, type HealthSignalState, type LegalDocumentKind, type LegalProviderDetails, type MealCoachFeedback, type NutrientKey, type NutrientProfile, type RecoveryCheckInValues, type SupportedLocale, type WorkoutExerciseDraft } from "@kryvio/core"
import { AiProcessingState, AiSafetyNotice, AnalyticsHub, AppSheet, BottomNavigation, CalibrationRail, CoachProductHeader, CompactAction, CompactTrendSummary, DailyDecisionHero, DailyPlanGroup, DataBasisSummary, DetailTopBar, DevicesProductHeader, EvidenceSheet, ExerciseMediaGuide, FoodClarificationControl, FoodReviewSheet, FoodVisualThumb, HealthConsentGate, IconButton, ImportantSignals, KryvioGlyph, LegalAcceptanceGate, LegalDocument, MealCompositionPanel, MealFeedbackPanel, MorningBriefing, NutritionProductHeader, PlanUpdatedNotice, PreparedByKryvio, ProductState, ReadinessSummary, RecoveryCheckInFlow, RecoveryDriverList, RecoveryHero, RootTopBar, ScreenTransition, SignatureIntro, SyncCenter, TimeAwareGreeting, TitaniumLogo, TrainingProductHeader, WearableConsentGate, WorkoutPlanBuilder, buildDailyIntelligenceView, confidenceLabel, createBriefingReceipt, dailyCopy, getFoundationCopy, hasUnseenBriefingPreparation, recommendationPresentation, shouldPresentBriefing, type BriefingLaunchReason, type BriefingReceipt } from "@kryvio/product-ui"
import type { ActivityType, FoodScanItemV2, FoodSearchResult, MealCoachReview, MealType, RecipeDetail, RecipePreview, WorkoutSession, WorkoutTemplate } from "../../lib/types"
import { shouldAutosaveWorkout, workoutAutosaveSnapshot } from "../../lib/training"
import { acceptLegal, addMeal, askCoach, confirmMealCoachReview, createWorkoutTemplate, deleteMeal, deleteWorkoutTemplate, loadAnalytics, loadFoodReference, loadMobileData, loadRecipeDetail, loadRecipeFavorites, loadRecipes, lookupBarcode, reconcileFoodScan, reconcileMealCoachReview, recordMobileDailyEvent, resolveCoachAction, reviewMealWithCoach, saveMobileCheckIn, saveWorkoutTemplate, scanFood, searchFoods, setMobileHealthConsent, setMobileWearableConsent, setRecipeFavorite, startWorkout, updateMeal, updateWorkout, type MobileData } from "./api"
import { cancelNativeBarcodeScan, nativeBarcodeTorchAvailable, scanNativeBarcode, toggleNativeBarcodeTorch } from "./barcode"
import { buildNativeHealthData, checkHealthAccess, clearHealthRetryData, countAvailableCurrentHealthSignals, healthAvailability, readNativeHealthSnapshot, requestHealthAccess, resolveCurrentHealthMetrics, syncSummaries, type NativeHealthReadState, type NativeHealthSignal, type NativeHealthSignalDiagnostic } from "./health"
import { getFreshMobileSession, mobileConfigured, supabase } from "./supabase"
import { clearOfflineOperations, flushOfflineOperations, pendingOfflineOperations } from "./offline"
import { currentAccountStorageScope } from "./accountScope"
import { accountLastSyncKey, clearMobileAccountPreferences } from "./accountCleanup"
import { executeAtomicLogout } from "./logoutController"
import { browserDeviceLanguages, resolveMobileLocale, type AccountLocaleSelection } from "./locale"
import { platformCapabilities, requestMorningBriefing } from "./platform"
import { applyNativeHealthSync } from "./healthSyncState"
import { CommunityMobileScreen, FeedbackMobileScreen, MembershipScreen, MobileOnboarding, MoreHub, ProfileSettingsScreen, SupplementsMobileScreen } from "./secondary"
import { nativeBackDispatcher, type NativeBackLayer } from "./back-navigation"
import { triggerSemanticHaptic } from "./haptics"
import { readMobileBriefingReceipt, writeMobileBriefingReceipt } from "./briefingStorage"

type Locale = SupportedLocale
type Tab = "today" | "nutrition" | "training" | "recovery" | "coach" | "more"
type TrainingView = "today" | "plans" | "history"
type MoreView = "hub" | "devices" | "community" | "premium" | "profile" | "feedback" | "supplements" | LegalDocumentKind
type TemplateEditor = { id?: string; name: string; activityType: ActivityType; durationMin: number; exercises: WorkoutExerciseDraft[]; favorite: boolean }

const legalMoreViews = new Set<LegalDocumentKind>(["imprint", "privacy", "terms", "withdrawal", "support", "privacyRequest", "security", "billing", "accountDeletion", "subscriptionTerms", "fairUse", "healthAi"])
const mobileReleaseMode = __KRYVIO_RELEASE_MODE__ === "paid" || __KRYVIO_RELEASE_MODE__ === "public_beta" ? __KRYVIO_RELEASE_MODE__ : "closed_beta"
const mobileLegalProvider: LegalProviderDetails = {
  operatorName: __KRYVIO_LEGAL_NAME__,
  businessName: __KRYVIO_LEGAL_BUSINESS_NAME__,
  name: __KRYVIO_LEGAL_NAME__,
  legalForm: __KRYVIO_LEGAL_FORM__,
  addressLine1: __KRYVIO_LEGAL_ADDRESS__,
  address: __KRYVIO_LEGAL_ADDRESS__,
  postalCode: __KRYVIO_LEGAL_POSTAL_CODE__,
  city: __KRYVIO_LEGAL_CITY__,
  country: __KRYVIO_LEGAL_COUNTRY__,
  publicEmail: __KRYVIO_LEGAL_PUBLIC_EMAIL__,
  supportEmail: __KRYVIO_SUPPORT_EMAIL__,
  privacyEmail: __KRYVIO_PRIVACY_EMAIL__,
  securityEmail: __KRYVIO_SECURITY_EMAIL__,
  billingEmail: __KRYVIO_BILLING_EMAIL__,
  phone: __KRYVIO_LEGAL_PHONE__,
  companyNumber: __KRYVIO_LEGAL_COMPANY_NUMBER__,
  registerCourt: __KRYVIO_LEGAL_REGISTER_COURT__,
  vatId: __KRYVIO_LEGAL_VAT_ID__,
  tradeAuthority: __KRYVIO_LEGAL_TRADE_AUTHORITY__,
  chamberMembership: __KRYVIO_LEGAL_CHAMBER_MEMBERSHIP__,
  businessPurpose: __KRYVIO_LEGAL_BUSINESS_PURPOSE__,
  representative: __KRYVIO_LEGAL_REPRESENTATIVE__,
  mediaOwner: __KRYVIO_LEGAL_MEDIA_OWNER__,
  editorialPurpose: __KRYVIO_LEGAL_EDITORIAL_PURPOSE__,
  releaseMode: mobileReleaseMode,
  configured: Boolean(__KRYVIO_LEGAL_NAME__ && __KRYVIO_LEGAL_ADDRESS__ && __KRYVIO_LEGAL_POSTAL_CODE__ && __KRYVIO_LEGAL_CITY__ && __KRYVIO_LEGAL_COUNTRY__ && __KRYVIO_LEGAL_PUBLIC_EMAIL__),
}

function isLegalMoreView(value: MoreView): value is LegalDocumentKind {
  return legalMoreViews.has(value as LegalDocumentKind)
}

const copy = {
  de: {
    today: "Heute", nutrition: "Ernährung", training: "Training", recoveryNav: "Erholung", coach: "Coach", more: "Mehr", premium: "Premium", community: "Community", profile: "Profil", feedback: "Beta-Feedback",
    loading: "Kryvio wird geladen", setup: "Mobile-Konfiguration fehlt.", signedOut: "Mit Kryvio anmelden",
    email: "E-Mail", password: "Passwort", login: "Anmelden", logout: "Abmelden", loadError: "Daten konnten nicht geladen werden.",
    morning: "Guten Morgen", adaptiveDay: "Dein adaptiver Tagesplan", briefing: "Morning Briefing", oneDecision: "Eine Entscheidung für heute",
    decisionFuel: "Schließe deine Ernährungslücke", decisionTrain: "Starte dein empfohlenes Training", decisionRecover: "Priorisiere heute Erholung",
    checkInFresh: "Check-in aktuell", checkInMissing: "Check-in fehlt", nextSteps: "Nächste sinnvolle Schritte", checkInTitle: "30-Sekunden-Check-in", sleepHours: "Schlafstunden", energy: "Energie", stress: "Stress", soreness: "Muskelkater", saveCheckIn: "Check-in speichern", evening: "Abendlicher Rückblick", eveningBody: "Wie gut hat die heutige Entscheidung gepasst?", followed: "Umgesetzt", adjusted: "Angepasst", missed: "Nicht geschafft",
    readiness: "Erholungsstatus", calibrating: "Kalibrierung", confidence: "Einschätzungssicherheit", tomorrow: "Morgen",
    ready: "Bereit für Fortschritt", balanced: "Kontrolliert trainieren", recovery: "Erholung priorisieren",
    decision: "Deine Entscheidung", continueWorkout: "Training fortsetzen", openTraining: "Training ansehen",
    connectDecision: "Health Connect verbinden", connectDecisionBody: "Schlaf, HRV und Ruhepuls machen deinen Tagesplan persönlich.",
    signalCoverage: "Signalabdeckung", reasons: "Warum heute", learning: "Kryvio lernt deine persönliche Baseline.",
    steps: "Schritte", sleep: "Schlaf", activeEnergy: "Aktive kcal", hrv: "HRV", restingHeartRate: "Ruhepuls",
    sync: "Synchronisieren", connect: "Health verbinden", syncing: "Health wird synchronisiert", synced: "Health ist aktuell",
    denied: "Berechtigungen fehlen oder wurden widerrufen.", unavailable: "Health Connect ist auf diesem Gerät nicht verfügbar.",
    offline: "Offline gespeichert. Kryvio sendet beim nächsten Start erneut.", upgrade: "Device Sync ist mit Pro oder Ultra verfügbar.",
    nutritionTitle: "Fuel für deinen Tag", nutritionBody: "Suche weltweit oder erfasse ein Produkt per Barcode.",
    searchFood: "Lebensmittel oder Marke suchen", search: "Suchen", scanBarcode: "Barcode scannen", scanBody: "EAN oder UPC automatisch erkennen",
    scanning: "Barcode ruhig halten", confirming: "Automatische Prüfung läuft", scanTimeout: "Kein Barcode erkannt. Halte ihn vollständig in den Rahmen und versuche es erneut.", cameraDenied: "Kamerazugriff fehlt. Erlaube ihn in den Android-Einstellungen.", scanFailed: "Scanner konnte nicht gestartet werden.", noMeals: "Noch keine Mahlzeit erfasst.",
    noMealsBody: "Starte mit einer Suche oder einem Barcode. Nichts wird ohne deine Bestätigung gespeichert.",
    calories: "Kalorien", protein: "Protein", grams: "Gramm", meals: "Mahlzeiten", todayLogged: "Heute erfasst", saveMeal: "Mahlzeit speichern",
    productNotFound: "Kein passendes Produkt gefunden.", noResults: "Keine Treffer. Versuche Marke, Produktname oder Grundzutat.", cancel: "Abbrechen",
    cookbook: "Kochbuch", recoveryFuel: "Recovery Fuel", fuelBody: "Kryvio passt diese Mahlzeit an deinen Körperzustand und Tagesplan an.", illustrative: "Illustratives Bild",
    ingredients: "Zutaten", preparation: "Zubereitung", favoriteRecipe: "Favorit speichern", removeFavorite: "Favorit entfernen", macrosWithPro: "Makros mit Pro", macrosPending: "Nährwerte werden aktualisiert",
    proteinOpen: "g Protein offen", trainingMatch: "Passend zum heutigen Training", recoveryMatch: "Unterstützt deinen Recovery-Fokus", planMatch: "Passt zu deinem heutigen Plan",
    trainingTitle: "Training mit Kontext", trainingBody: "Recovery lenkt die Empfehlung. Du entscheidest, wann eine Session startet.",
    trainingToday: "Heute", plans: "Pläne", history: "Verlauf", recommended: "Empfohlen für heute", start: "Training starten",
    continue: "Fortsetzen", pause: "Pausieren", finish: "Abschließen", noPlans: "Noch kein Trainingsplan gespeichert.",
    noPlansBody: "Schließe die Kalibrierung ab oder erstelle einen Plan. Danach ist er hier wiederverwendbar.",
    noHistory: "Noch keine abgeschlossene Session.", noHistoryBody: "Deine abgeschlossenen Trainings erscheinen hier mit Dauer und Belastung.",
    explicit: "Keine Session startet ohne deine Aktion.", focusedSession: "Fokussierte Session", minutes: "Minuten",
    createPlan: "Plan erstellen", editPlan: "Plan bearbeiten", planName: "Planname", activity: "Aktivität",
    strength: "Kraft", run: "Laufen", ride: "Radfahren", mobility: "Mobility", cardio: "Freies Cardio",
    savePlan: "Plan speichern",
    duplicate: "Duplizieren", favorite: "Favorit", delete: "Löschen", activeExists: "Eine Session läuft bereits.", pauseTraining: "Training pausieren und Beschwerden abklären", trainingBlocked: "Training wurde wegen deiner heutigen Angaben gestoppt. Pausiere und hole bei starken, neuen oder zunehmenden Beschwerden medizinische Einschätzung ein.", noSafeExercises: "Alle Übungen dieses Plans belasten einen markierten Bereich. Wähle Mobility oder einen anderen Plan.",
    sessionSaved: "Session gespeichert", rpe: "RPE", weight: "Gewicht", reps: "Wdh.", addSet: "Satz hinzufügen",
    distance: "Distanz", effort: "Belastung", caloriesActive: "Aktive kcal", avgHeartRate: "Ø Herzfrequenz", confirmDelete: "Plan wirklich löschen?",
    coachTitle: "Was soll sich heute ändern?", coachBody: "Kryvio berücksichtigt deinen aktuellen Tag und schlägt konkrete nächste Schritte vor.",
    ask: "Frage zu Training, Ernährung oder Recovery", send: "Coach fragen", quickQuestions: "Schnell fragen",
    promptRecovery: "Wie soll ich heute trainieren?", promptFood: "Was fehlt mir heute noch?", promptTraining: "Passe mein Training an meine Recovery an.",
    coachPrivacy: "Vorschläge werden nie ungefragt übernommen.", mealsContext: "Mahlzeiten heute", recoveryContext: "Erholungsstatus",
    devices: "Devices & Datenschutz", deviceBody: "Gesundheitsdaten bleiben unter deiner Kontrolle.", privacy: "Rohdaten bleiben auf dem Gerät. Kryvio synchronisiert nur tägliche Summaries.",
    permission: "Berechtigungen", lastSync: "Letzter Sync", status: "Status", connected: "Verbunden", notConnected: "Nicht verbunden",
    notRequested: "Noch nicht angefragt", partial: "Teilweise erlaubt", granted: "Vollständig erlaubt", deniedStatus: "Nicht erlaubt",
    readOnly: "Nur lesen", signals: "Freigegebene Signale", dataHandling: "Datennutzung", dailySummaries: "Nur tägliche Zusammenfassungen", notAvailable: "Nicht verfügbar",
  },
  en: {
    today: "Today", nutrition: "Nutrition", training: "Training", recoveryNav: "Recovery", coach: "Coach", more: "More", premium: "Premium", community: "Community", profile: "Profile", feedback: "Beta feedback",
    loading: "Loading Kryvio", setup: "Mobile configuration is missing.", signedOut: "Sign in to Kryvio",
    email: "Email", password: "Password", login: "Sign in", logout: "Sign out", loadError: "Your data could not be loaded.",
    morning: "Good morning", adaptiveDay: "Your adaptive day plan", briefing: "Morning Briefing", oneDecision: "One decision for today",
    decisionFuel: "Close your nutrition gap", decisionTrain: "Start your recommended training", decisionRecover: "Prioritize recovery today",
    checkInFresh: "Check-in current", checkInMissing: "Check-in missing", nextSteps: "Next meaningful steps", checkInTitle: "30-second check-in", sleepHours: "Sleep hours", energy: "Energy", stress: "Stress", soreness: "Soreness", saveCheckIn: "Save check-in", evening: "Evening reflection", eveningBody: "How well did today's decision fit?", followed: "Followed", adjusted: "Adjusted", missed: "Not completed",
    readiness: "Readiness", calibrating: "Calibrating", confidence: "Confidence", tomorrow: "Tomorrow",
    ready: "Ready to progress", balanced: "Train with control", recovery: "Prioritize recovery",
    decision: "Your decision", continueWorkout: "Continue workout", openTraining: "View training",
    connectDecision: "Connect Health", connectDecisionBody: "Sleep, HRV and resting heart rate make your day personal.",
    signalCoverage: "Signal coverage", reasons: "Why today", learning: "Kryvio is learning your personal baseline.",
    steps: "Steps", sleep: "Sleep", activeEnergy: "Active kcal", hrv: "HRV", restingHeartRate: "Resting HR",
    sync: "Sync", connect: "Connect health", syncing: "Syncing health", synced: "Health is current",
    denied: "Permissions are missing or were revoked.", unavailable: "Health Connect is unavailable on this device.",
    offline: "Saved offline. Kryvio will retry on the next app start.", upgrade: "Device Sync is available with Pro or Ultra.",
    nutritionTitle: "Fuel your day", nutritionBody: "Search globally or capture a product by barcode.",
    searchFood: "Search food or brand", search: "Search", scanBarcode: "Scan barcode", scanBody: "Detect EAN or UPC automatically",
    scanning: "Hold barcode steady", confirming: "Automatic verification in progress", scanTimeout: "No barcode detected. Keep it fully inside the frame and try again.", cameraDenied: "Camera access is missing. Allow it in Android settings.", scanFailed: "The scanner could not be started.", noMeals: "No meal logged yet.",
    noMealsBody: "Start with search or a barcode. Nothing is saved without your confirmation.",
    calories: "Calories", protein: "Protein", grams: "Grams", meals: "Meals", todayLogged: "Logged today", saveMeal: "Save meal",
    productNotFound: "No matching product found.", noResults: "No results. Try a brand, product name or staple food.", cancel: "Cancel",
    cookbook: "Cookbook", recoveryFuel: "Recovery Fuel", fuelBody: "Kryvio matches this meal to your body state and daily plan.", illustrative: "Illustrative image",
    ingredients: "Ingredients", preparation: "Preparation", favoriteRecipe: "Save favorite", removeFavorite: "Remove favorite", macrosWithPro: "Macros with Pro", macrosPending: "Nutrition values are updating",
    proteinOpen: "g protein remaining", trainingMatch: "Matched to today's training", recoveryMatch: "Supports your recovery focus", planMatch: "Fits today's plan",
    trainingTitle: "Training with context", trainingBody: "Recovery guides the recommendation. You decide when a session starts.",
    trainingToday: "Today", plans: "Plans", history: "History", recommended: "Recommended today", start: "Start training",
    continue: "Continue", pause: "Pause", finish: "Finish", noPlans: "No training plan saved yet.",
    noPlansBody: "Complete calibration or create a plan. It will be reusable here.",
    noHistory: "No completed session yet.", noHistoryBody: "Completed workouts appear here with duration and load.",
    explicit: "No session starts without your action.", focusedSession: "Focused session", minutes: "Minutes",
    createPlan: "Create plan", editPlan: "Edit plan", planName: "Plan name", activity: "Activity",
    strength: "Strength", run: "Run", ride: "Ride", mobility: "Mobility", cardio: "Free cardio",
    savePlan: "Save plan",
    duplicate: "Duplicate", favorite: "Favorite", delete: "Delete", activeExists: "A session is already active.", pauseTraining: "Pause training and review your symptoms", trainingBlocked: "Training was stopped because of today's information. Pause and seek medical assessment for severe, new, or worsening symptoms.", noSafeExercises: "Every exercise in this plan loads a selected area. Choose mobility or another plan.",
    sessionSaved: "Session saved", rpe: "RPE", weight: "Weight", reps: "Reps", addSet: "Add set",
    distance: "Distance", effort: "Effort", caloriesActive: "Active kcal", avgHeartRate: "Avg heart rate", confirmDelete: "Delete this plan?",
    coachTitle: "What should change today?", coachBody: "Kryvio considers your current day and suggests concrete next steps.",
    ask: "Ask about training, food or recovery", send: "Ask coach", quickQuestions: "Quick questions",
    promptRecovery: "How should I train today?", promptFood: "What am I missing today?", promptTraining: "Adapt my training to my recovery.",
    coachPrivacy: "Suggestions are never applied without confirmation.", mealsContext: "Meals today", recoveryContext: "Recovery status",
    devices: "Devices & privacy", deviceBody: "Your health data stays under your control.", privacy: "Raw records stay on device. Kryvio syncs daily summaries only.",
    permission: "Permissions", lastSync: "Last sync", status: "Status", connected: "Connected", notConnected: "Not connected",
    notRequested: "Not requested", partial: "Partially allowed", granted: "Fully allowed", deniedStatus: "Not allowed",
    readOnly: "Read only", signals: "Shared signals", dataHandling: "Data handling", dailySummaries: "Daily summaries only", notAvailable: "Not available",
  },
  tr: {
    today: "Bugün", nutrition: "Beslenme", training: "Antrenman", recoveryNav: "Toparlanma", coach: "Koç", more: "Daha", premium: "Premium", community: "Topluluk", profile: "Profil", feedback: "Beta geri bildirimi",
    loading: "Kryvio yükleniyor", setup: "Mobil yapılandırma eksik.", signedOut: "Kryvio'ya giriş yap",
    email: "E-posta", password: "Şifre", login: "Giriş yap", logout: "Çıkış yap", loadError: "Verilerin yüklenemedi.",
    morning: "Günaydın", adaptiveDay: "Uyarlanan günlük planın", briefing: "Sabah Özeti", oneDecision: "Bugünün tek kararı",
    decisionFuel: "Beslenme açığını kapat", decisionTrain: "Önerilen antrenmanı başlat", decisionRecover: "Bugün toparlanmayı önceliklendir",
    checkInFresh: "Check-in güncel", checkInMissing: "Check-in eksik", nextSteps: "Sıradaki anlamlı adımlar", checkInTitle: "30 saniyelik check-in", sleepHours: "Uyku saati", energy: "Enerji", stress: "Stres", soreness: "Kas ağrısı", saveCheckIn: "Check-in'i kaydet", evening: "Akşam değerlendirmesi", eveningBody: "Bugünkü karar ne kadar uydu?", followed: "Uyguladım", adjusted: "Uyarladım", missed: "Tamamlanmadı",
    readiness: "Hazırlık", calibrating: "Kalibrasyon", confidence: "Güven", tomorrow: "Yarın",
    ready: "İlerlemeye hazır", balanced: "Kontrollü antrenman", recovery: "Toparlanmayı önceliklendir",
    decision: "Bugünkü kararın", continueWorkout: "Antrenmana devam et", openTraining: "Antrenmanı görüntüle",
    connectDecision: "Health'i bağla", connectDecisionBody: "Uyku, HRV ve dinlenik nabız gününü kişiselleştirir.",
    signalCoverage: "Sinyal kapsamı", reasons: "Bugünün nedeni", learning: "Kryvio kişisel referansını öğreniyor.",
    steps: "Adım", sleep: "Uyku", activeEnergy: "Aktif kcal", hrv: "HRV", restingHeartRate: "Dinlenik nabız",
    sync: "Senkronize et", connect: "Health'i bağla", syncing: "Health senkronize ediliyor", synced: "Health güncel",
    denied: "İzinler eksik veya iptal edildi.", unavailable: "Health Connect bu cihazda kullanılamıyor.",
    offline: "Çevrimdışı kaydedildi. Kryvio sonraki açılışta tekrar dener.", upgrade: "Device Sync Pro veya Ultra ile kullanılabilir.",
    nutritionTitle: "Gününü besle", nutritionBody: "Dünya çapında ara veya barkodla ürün ekle.",
    searchFood: "Yiyecek veya marka ara", search: "Ara", scanBarcode: "Barkod tara", scanBody: "EAN veya UPC'yi otomatik algıla",
    scanning: "Barkodu sabit tut", confirming: "Otomatik doğrulama sürüyor", scanTimeout: "Barkod algılanmadı. Tamamını çerçevede tutup yeniden dene.", cameraDenied: "Kamera erişimi yok. Android ayarlarından izin ver.", scanFailed: "Tarayıcı başlatılamadı.", noMeals: "Henüz öğün eklenmedi.",
    noMealsBody: "Arama veya barkodla başla. Onayın olmadan hiçbir şey kaydedilmez.",
    calories: "Kalori", protein: "Protein", grams: "Gram", meals: "Öğün", todayLogged: "Bugün kaydedilen", saveMeal: "Öğünü kaydet",
    productNotFound: "Eşleşen ürün bulunamadı.", noResults: "Sonuç yok. Marka, ürün adı veya temel gıda dene.", cancel: "İptal",
    cookbook: "Yemek Kitabı", recoveryFuel: "Toparlanma Yakıtı", fuelBody: "Kryvio bu öğünü vücut durumuna ve günlük planına göre eşleştirir.", illustrative: "Temsili görsel",
    ingredients: "Malzemeler", preparation: "Hazırlama", favoriteRecipe: "Favoriye ekle", removeFavorite: "Favoriden çıkar", macrosWithPro: "Makrolar Pro ile", macrosPending: "Besin değerleri güncelleniyor",
    proteinOpen: "g protein kaldı", trainingMatch: "Bugünkü antrenmana uygun", recoveryMatch: "Toparlanma odağını destekler", planMatch: "Bugünkü planına uygun",
    trainingTitle: "Bağlamlı antrenman", trainingBody: "Toparlanma öneriyi yönlendirir. Seansın ne zaman başlayacağına sen karar verirsin.",
    trainingToday: "Bugün", plans: "Planlar", history: "Geçmiş", recommended: "Bugün önerilen", start: "Antrenmanı başlat",
    continue: "Devam et", pause: "Duraklat", finish: "Bitir", noPlans: "Henüz kayıtlı antrenman planı yok.",
    noPlansBody: "Kalibrasyonu tamamla veya plan oluştur. Burada tekrar kullanabilirsin.",
    noHistory: "Henüz tamamlanan seans yok.", noHistoryBody: "Tamamlanan antrenmanların süre ve yük ile burada görünür.",
    explicit: "Senin eylemin olmadan hiçbir seans başlamaz.", focusedSession: "Odaklı seans", minutes: "Dakika",
    createPlan: "Plan oluştur", editPlan: "Planı düzenle", planName: "Plan adı", activity: "Aktivite",
    strength: "Kuvvet", run: "Koşu", ride: "Bisiklet", mobility: "Mobility", cardio: "Serbest kardiyo",
    savePlan: "Planı kaydet",
    duplicate: "Çoğalt", favorite: "Favori", delete: "Sil", activeExists: "Zaten aktif bir seans var.", pauseTraining: "Antrenmana ara ver ve şikayetlerini değerlendir", trainingBlocked: "Bugünkü bilgilerin nedeniyle antrenman durduruldu. Şiddetli, yeni veya artan şikayetlerde antrenmana ara ver ve tıbbi değerlendirme al.", noSafeExercises: "Bu plandaki tüm egzersizler seçilen bir bölgeyi yüklüyor. Mobility veya başka bir plan seç.",
    sessionSaved: "Seans kaydedildi", rpe: "RPE", weight: "Ağırlık", reps: "Tekrar", addSet: "Set ekle",
    distance: "Mesafe", effort: "Efor", caloriesActive: "Aktif kcal", avgHeartRate: "Ort. nabız", confirmDelete: "Bu plan silinsin mi?",
    coachTitle: "Bugün ne değişmeli?", coachBody: "Kryvio güncel durumunu dikkate alır ve somut sonraki adımlar önerir.",
    ask: "Antrenman, beslenme veya toparlanma sor", send: "Koça sor", quickQuestions: "Hızlı sorular",
    promptRecovery: "Bugün nasıl antrenman yapmalıyım?", promptFood: "Bugün ne eksiğim var?", promptTraining: "Antrenmanımı toparlanmama göre ayarla.",
    coachPrivacy: "Öneriler onayın olmadan uygulanmaz.", mealsContext: "Bugünkü öğün", recoveryContext: "Toparlanma durumu",
    devices: "Cihazlar ve gizlilik", deviceBody: "Sağlık verilerin senin kontrolünde kalır.", privacy: "Ham kayıtlar cihazda kalır. Kryvio yalnızca günlük özetleri senkronize eder.",
    permission: "İzinler", lastSync: "Son senkronizasyon", status: "Durum", connected: "Bağlı", notConnected: "Bağlı değil",
    notRequested: "Henüz istenmedi", partial: "Kısmen izinli", granted: "Tam izinli", deniedStatus: "İzin verilmedi",
    readOnly: "Salt okunur", signals: "Paylaşılan sinyaller", dataHandling: "Veri kullanımı", dailySummaries: "Yalnızca günlük özetler", notAvailable: "Mevcut değil",
  },
} as const

type Copy = (typeof copy)[Locale]

export function App() {
  const [locale, setLocale] = useState<Locale>(() => resolveMobileLocale({ userId: null, device: browserDeviceLanguages() }))
  const c = copy[locale]
  const foundation = getFoundationCopy(locale)
  const [session, setSession] = useState<Session | null>(null)
  const [data, setData] = useState<MobileData | null>(null)
  const [loading, setLoading] = useState(true)
  const [bootstrapError, setBootstrapError] = useState<MobileBootstrapError | null>(null)
  const [tab, setTab] = useState<Tab>("today")
  const [moreView, setMoreView] = useState<MoreView>("hub")
  const [authFlow, setAuthFlow] = useState<"default" | "update_password">("default")
  const [syncing, setSyncing] = useState(false)
  const [healthRead, setHealthRead] = useState<NativeHealthReadState>({ phase: "idle", snapshot: null })
  const [message, setMessage] = useState("")
  const [lastSync, setLastSync] = useState("")
  const [pendingOperations, setPendingOperations] = useState(0)
  const [introOpen, setIntroOpen] = useState(() => localStorage.getItem("kryvio-signature-intro:v45") !== "v45")
  const [introStatic] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches)
  const [quickAddOpen, setQuickAddOpen] = useState(false)
  const [nutritionQuickAction, setNutritionQuickAction] = useState<{ id: number; type: "food_scan" | "barcode" } | null>(null)
  const [recoveryQuickCheckIn, setRecoveryQuickCheckIn] = useState(0)
  const [briefingLaunch, setBriefingLaunch] = useState<{ id: number; reason: BriefingLaunchReason } | null>(null)
  const clearBriefingLaunch = useCallback(() => setBriefingLaunch(null), [])
  const [legalBusy, setLegalBusy] = useState(false)
  const [legalError, setLegalError] = useState("")
  const [legalDocument, setLegalDocument] = useState<"terms" | "privacy" | null>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const refreshFlightRef = useRef<{ token: string; promise: Promise<MobileData> } | null>(null)
  const latestDataRef = useRef<MobileData | null>(null)
  const logoutInFlightRef = useRef(false)
  const latestSessionRef = useRef<Session | null>(null)
  const latestSessionTokenRef = useRef("")
  const selectedLocaleRef = useRef<AccountLocaleSelection | null>(null)
  const profileLocaleRef = useRef<Locale | null>(null)
  const storedLocaleRef = useRef<Locale | null>(null)
  const localeRef = useRef(locale)
  const loadErrorRef = useRef(c.loadError)
  const refreshRef = useRef<(activeSession?: Session | null) => Promise<MobileData>>(() => Promise.reject(new MobileBootstrapError("unauthorized")))
  const synchronizeRef = useRef<(requestPermission: boolean, silent?: boolean, activeSession?: Session | null, consent?: MobileData["wearableConsent"]) => Promise<void>>(() => Promise.resolve())
  localeRef.current = locale
  loadErrorRef.current = c.loadError
  latestDataRef.current = data

  useEffect(() => {
    let active = true
    void platformCapabilities.storage.get("kryvio-locale").then((value) => {
      if (!active) return
      storedLocaleRef.current = isSupportedLocale(value) ? value : null
      setLocale(resolveMobileLocale({
        userId: latestSessionRef.current?.user.id ?? null,
        selected: selectedLocaleRef.current,
        profile: profileLocaleRef.current,
        stored: storedLocaleRef.current,
        device: browserDeviceLanguages(),
      }))
    })
    return () => { active = false }
  }, [])

  useEffect(() => {
    const userId = session?.user.id
    if (!userId) { setLastSync(""); return }
    let active = true
    const key = accountLastSyncKey(currentAccountStorageScope(userId))
    void platformCapabilities.storage.get(key).then((value) => { if (active) setLastSync(value || "") }).catch(() => { if (active) setLastSync("") })
    return () => { active = false }
  }, [session?.user.id])

  function selectLocale(next: Locale) {
    selectedLocaleRef.current = { userId: session?.user.id ?? null, locale: next }
    storedLocaleRef.current = next
    setLocale(next)
    document.documentElement.lang = next
    void platformCapabilities.storage.set("kryvio-locale", next)
  }

  function acceptSession(next: Session | null) {
    const previousUserId = latestSessionRef.current?.user.id ?? null
    const nextUserId = next?.user.id ?? null
    if (previousUserId !== nextUserId) {
      selectedLocaleRef.current = null
      profileLocaleRef.current = null
    }
    latestSessionRef.current = next
    latestSessionTokenRef.current = next?.access_token || ""
    setSession(next)
  }

  useEffect(() => {
    if (!supabase) { setLoading(false); return }
    const client = supabase
    client.auth.startAutoRefresh()
    void withOperationDeadline(getFreshMobileSession())
      .then((next) => { acceptSession(next); setLoading(false) })
      .catch(() => { setMessage(loadErrorRef.current); setLoading(false) })
    const { data: listener } = client.auth.onAuthStateChange((event, next) => {
      if (event === "INITIAL_SESSION") return
      if (logoutInFlightRef.current && next) return
      const previous = latestSessionRef.current
      acceptSession(next)
      if (!next && previous && !logoutInFlightRef.current) void clearSignedOutAccountData(previous.user.id)
    })
    return () => {
      listener.subscription.unsubscribe()
      client.auth.stopAutoRefresh()
    }
  }, [])

  useEffect(() => {
    async function handleDeepLink(url: string) {
      const link = parseKryvioDeepLink(url)
      if (!link) return
      if ((link.route === "auth/callback" || link.route === "auth/update-password") && link.code && supabase) {
        const expectedNonce = await platformCapabilities.storage.get("kryvio-auth-transaction")
        if (!link.nonce || !expectedNonce || link.nonce !== expectedNonce) return
        await platformCapabilities.storage.remove("kryvio-auth-transaction")
        try {
          const exchange = await withOperationDeadline(supabase.auth.exchangeCodeForSession(link.code))
          if (exchange.error) throw exchange.error
          const current = await withOperationDeadline(supabase.auth.getSession())
          if (current.error || !current.data.session) throw current.error || new Error("missing_session")
          acceptSession(current.data.session)
          setMessage("")
        } catch (error) {
          const currentLocale = localeRef.current
          setMessage(isOperationTimeout(error)
            ? (currentLocale === "de" ? "Die Verifizierung hat zu lange gedauert. Versuche es erneut." : currentLocale === "tr" ? "Doğrulama çok uzun sürdü. Tekrar dene." : "Verification took too long. Try again.")
            : (currentLocale === "de" ? "Die Verifizierung konnte nicht abgeschlossen werden." : currentLocale === "tr" ? "Doğrulama tamamlanamadı." : "Verification could not be completed."))
          return
        }
        if (link.route === "auth/update-password") setAuthFlow("update_password")
        await platformCapabilities.browser.close()
      }
      if (link.route === "premium") {
        await platformCapabilities.browser.close()
        setTab("more")
        setMoreView("premium")
        const currentSession = latestSessionRef.current
        if (currentSession) window.setTimeout(() => void refreshRef.current(currentSession).catch(() => undefined), 1200)
      }
      if (link.route === "devices") {
        await platformCapabilities.browser.close()
        setTab("more")
        setMoreView("devices")
      }
    }
    let remove: () => void = () => {}
    void platformCapabilities.lifecycle.onDeepLink((url) => void handleDeepLink(url)).then((cleanup) => { remove = cleanup })
    void CapacitorApp.getLaunchUrl().then((result) => { if (result?.url) void handleDeepLink(result.url) })
    return () => remove()
  }, [])

  useEffect(() => {
    const sessionAtStart = latestSessionRef.current
    if (!sessionAtStart) { setData(null); setBootstrapError(null); setHealthRead({ phase: "idle", snapshot: null }); return }
    let cancelled = false
    void (async () => {
      try {
        const next = await refreshRef.current(sessionAtStart)
        if (cancelled || next.mfaRequired || !next.betaAccess.granted) return
        const activeSession = latestSessionRef.current ?? sessionAtStart
        await flushOfflineOperations(activeSession)
        if (cancelled) return
        setPendingOperations(await pendingOfflineOperations(activeSession.user.id))
        await synchronizeRef.current(false, true, activeSession, next.wearableConsent)
      } catch { /* The bootstrap screen owns the recoverable error state. */ }
    })()
    let appListener: Awaited<ReturnType<typeof CapacitorApp.addListener>> | undefined
    void CapacitorApp.addListener("appStateChange", ({ isActive }) => {
      if (!supabase) return
      if (!isActive) {
        supabase.auth.stopAutoRefresh()
        return
      }
      supabase.auth.startAutoRefresh()
      void getFreshMobileSession(latestSessionRef.current ?? sessionAtStart)
        .then((fresh) => {
          if (!fresh) return undefined
          if (fresh.access_token !== latestSessionTokenRef.current) acceptSession(fresh)
          return refreshRef.current(fresh)
            .then((next) => next.mfaRequired || !next.betaAccess.granted ? undefined : synchronizeRef.current(false, true, fresh, next.wearableConsent))
        })
        .catch(() => undefined)
    }).then((listener) => { appListener = listener })
    return () => { cancelled = true; void appListener?.remove() }
  }, [session?.access_token])

  useEffect(() => {
    if (contentRef.current) contentRef.current.scrollTop = 0
  }, [tab, moreView])

  useEffect(() => {
    if (!data?.settings?.morning_briefing_enabled) return
    const time = String(data.settings.morning_briefing_time || "07:30").slice(0, 5)
    void requestMorningBriefing(time, locale).catch(() => undefined)
  }, [data?.settings?.morning_briefing_enabled, data?.settings?.morning_briefing_time, locale])

  useEffect(() => {
    const supplements = data?.supplements
    if (!supplements) return
    void platformCapabilities.notifications.scheduleSupplementReminders(supplements, locale).catch(() => undefined)
  }, [data?.supplements, locale])

  useEffect(() => {
    let remove: () => void = () => {}
    void platformCapabilities.notifications.onAction((route) => {
      if (route === "supplements") { setTab("more"); setMoreView("supplements") }
      if (route === "today") { setTab("today"); setBriefingLaunch({ id: Date.now(), reason: "notification" }) }
    }).then((cleanup) => { remove = cleanup })
    return () => remove()
  }, [])

  useEffect(() => {
    if (!session || !data?.betaAccess.granted || !data.truth.recommendation) return
    const dateKey = dayKeyAt(new Date(), runtimeTimeZone())
    const storageKey = `kryvio-daily-active:${session.user.id}:${dateKey}`
    if (localStorage.getItem(storageKey)) return
    localStorage.setItem(storageKey, "1")
    const action = normalizeDecisionAction(data.truth.recommendation.category)
    void recordMobileDailyEvent(session, { event: "daily_active", locale, action }).catch(() => undefined)
    void recordMobileDailyEvent(session, { event: "daily_decision_opened", locale, action }).catch(() => undefined)
  }, [data?.betaAccess.granted, data?.truth.recommendation, locale, session])

  useEffect(() => {
    if (!introOpen) return
    const storageKey = "kryvio-signature-intro:v45"
    const timer = window.setTimeout(() => {
      localStorage.setItem(storageKey, "v45")
      setIntroOpen(false)
    }, introStatic ? 1500 : 3500)
    return () => window.clearTimeout(timer)
  }, [introOpen, introStatic])

  useNativeBackHandler(quickAddOpen, () => setQuickAddOpen(false), "sheet")
  useNativeBackHandler(tab === "more", () => {
    if (moreView !== "hub") setMoreView("hub")
    else setTab("today")
  }, "detail")

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    let remove = () => undefined
    void CapacitorApp.addListener("backButton", async () => {
      if (await nativeBackDispatcher.dispatch()) return
      if (tab !== "today") { setTab("today"); return }
      void CapacitorApp.exitApp()
    }).then((listener) => { remove = () => { void listener.remove() } })
    return () => remove()
  }, [tab])

  function refresh(activeSession = session): Promise<MobileData> {
    if (!activeSession) return Promise.reject(new MobileBootstrapError("unauthorized", { retryable: true }))
    return getFreshMobileSession(activeSession)
      .then((fresh) => {
        if (!fresh) throw new MobileBootstrapError("unauthorized", { retryable: true })
        if (fresh.access_token !== activeSession.access_token) acceptSession(fresh)
        return refreshWithSession(fresh)
      })
  }

  function refreshWithSession(activeSession: Session): Promise<MobileData> {
    if (refreshFlightRef.current?.token === activeSession.access_token) return refreshFlightRef.current.promise
    const promise = (async () => {
      try {
        const next = await loadMobileData(activeSession)
        if (latestSessionTokenRef.current === activeSession.access_token) {
          latestDataRef.current = next
          setData(next)
          setBootstrapError(null)
        }
        setPendingOperations(await pendingOfflineOperations(activeSession.user.id))
        const profileLocale = isSupportedLocale(next.profile?.locale) ? next.profile.locale : null
        profileLocaleRef.current = profileLocale
        const resolvedLocale = resolveMobileLocale({
          userId: activeSession.user.id,
          selected: selectedLocaleRef.current,
          profile: profileLocale,
          stored: storedLocaleRef.current,
          device: browserDeviceLanguages(),
        })
        if (selectedLocaleRef.current?.userId === activeSession.user.id && selectedLocaleRef.current.locale === profileLocale) {
          selectedLocaleRef.current = null
        }
        setLocale(resolvedLocale)
        document.documentElement.lang = resolvedLocale
        void platformCapabilities.storage.set("kryvio-locale", resolvedLocale)
        setMessage("")
        return next
      } catch (error) {
        const failure = isMobileBootstrapError(error)
          ? error
          : new MobileBootstrapError(typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "server_error", { retryable: true, cause: error })
        if (failure.code === "unauthorized") {
          const refreshed = await getFreshMobileSession(activeSession, true).catch(() => null)
          if (refreshed && refreshed.access_token !== activeSession.access_token) {
            acceptSession(refreshed)
            return refreshWithSession(refreshed)
          }
        }
        if (latestSessionTokenRef.current === activeSession.access_token) {
          setBootstrapError(failure)
          setMessage(c.loadError)
        }
        throw failure
      }
    })()
    refreshFlightRef.current = { token: activeSession.access_token, promise }
    const clearFlight = () => {
      if (refreshFlightRef.current?.promise === promise) refreshFlightRef.current = null
    }
    void promise.then(clearFlight, clearFlight)
    return promise
  }

  async function synchronize(requestPermission: boolean, silent = false, activeSession = session, consent = data?.wearableConsent) {
    if (!activeSession || syncing) return
    if (!consent?.granted) {
      setHealthRead((current) => ({ ...current, phase: "idle", errorCode: "wearable_consent_required" }))
      if (!silent) setMessage(foundation.common.wearableConsentRequired)
      return
    }
    setSyncing(true)
    setHealthRead((current) => ({ ...current, phase: requestPermission ? "requesting" : "checking", errorCode: undefined }))
    if (!silent) setMessage(c.syncing)
    try {
      const availability = await healthAvailability()
      if (!availability.available) { setHealthRead((current) => ({ ...current, phase: "unavailable", errorCode: availability.reason || "provider_unavailable" })); if (!silent) setMessage(c.unavailable); return }
      const status = requestPermission ? await requestHealthAccess() : await checkHealthAccess()
      if (!status.readAuthorized.length) { setHealthRead({ phase: "denied", snapshot: null, errorCode: "permission_denied" }); if (!silent) setMessage(c.denied); return }
      setHealthRead((current) => ({ ...current, phase: "reading", errorCode: undefined }))
      const snapshot = await readNativeHealthSnapshot(status)
      const readableSignals = Object.values(snapshot.diagnostics).filter((diagnostic) => diagnostic.status === "loaded" || diagnostic.status === "empty").length
      const readPhase = snapshot.hasData ? "current" : readableSignals > 0 ? "empty" : "error"
      setHealthRead({ phase: readPhase, snapshot, updatedAt: new Date().toISOString(), errorCode: readPhase === "error" ? "health_read_failed" : undefined })
      const nativeHealth = await buildNativeHealthData(status, snapshot)
      setHealthRead((current) => ({ ...current, phase: "syncing" }))
      const result = await syncSummaries(__KRYVIO_API_URL__, activeSession.access_token, activeSession.user.id, nativeHealth.summaries, status, nativeHealth.weights)
      if (result.error === "upgrade_required") { setHealthRead({ phase: snapshot.hasData ? "current" : "empty", snapshot, errorCode: result.error }); setMessage(c.upgrade) }
      else if (result.error) { setHealthRead({ phase: snapshot.hasData ? "current" : "empty", snapshot, errorCode: result.error }); if (!silent) setMessage(c.offline) }
      else {
        const timestamp = new Date().toISOString()
        await platformCapabilities.storage.set(accountLastSyncKey(currentAccountStorageScope(activeSession.user.id)), timestamp)
        setLastSync(timestamp)
        setHealthRead({ phase: snapshot.hasData ? "current" : "empty", snapshot, updatedAt: timestamp })
        if (!silent) setMessage(snapshot.hasData ? `${c.synced} / ${result.synced}` : healthReadText(locale).emptyTitle)
        const applied = latestDataRef.current ? applyNativeHealthSync(latestDataRef.current, result) : null
        if (applied) {
          latestDataRef.current = applied
          setData(applied)
        }
        else await refresh(activeSession)
      }
    } catch (error) {
      setHealthRead((current) => ({ ...current, phase: "error", errorCode: error instanceof Error ? error.message : "health_read_failed" }))
      if (!silent) setMessage(healthReadText(locale).errorTitle)
    } finally { setSyncing(false) }
  }

  refreshRef.current = refresh
  synchronizeRef.current = synchronize

  async function clearSignedOutAccountData(userId: string) {
    const scope = currentAccountStorageScope(userId)
    await Promise.allSettled([
      clearOfflineOperations(userId),
      clearHealthRetryData(userId),
      clearMobileAccountPreferences(platformCapabilities.storage, scope),
      platformCapabilities.notifications.cancelMorningBriefing(),
      platformCapabilities.notifications.cancelSupplementReminders(),
    ])
  }

  async function logout() {
    const activeSession = latestSessionRef.current
    if (!activeSession || logoutInFlightRef.current) return
    logoutInFlightRef.current = true
    const scope = currentAccountStorageScope(activeSession.user.id)
    const client = supabase
    const result = await executeAtomicLogout({
      invalidateMemory() {
        acceptSession(null)
        refreshFlightRef.current = null
        setData(null)
        setBootstrapError(null)
        setLoading(false)
        setHealthRead({ phase: "idle", snapshot: null })
        setPendingOperations(0)
        setLastSync("")
        setSyncing(false)
        setQuickAddOpen(false)
        setNutritionQuickAction(null)
        setRecoveryQuickCheckIn(0)
        setLegalDocument(null)
        setLegalError("")
        setTab("today")
        setMoreView("hub")
        setMessage("")
      },
      stopAuthRefresh() { client?.auth.stopAutoRefresh() },
      clearOfflineQueue: () => clearOfflineOperations(activeSession.user.id),
      clearHealthRetries: () => clearHealthRetryData(activeSession.user.id),
      clearAccountPreferences: () => clearMobileAccountPreferences(platformCapabilities.storage, scope),
      cancelMorningBriefing: () => platformCapabilities.notifications.cancelMorningBriefing(),
      cancelSupplementReminders: () => platformCapabilities.notifications.cancelSupplementReminders(),
      clearTemporaryFiles: async () => undefined,
      signOutRemote: async () => {
        if (!client) return
        const response = await withOperationDeadline(client.auth.signOut({ scope: "global" }))
        if (response.error) throw response.error
      },
      signOutLocal: async () => {
        if (!client) return
        const response = await client.auth.signOut({ scope: "local" })
        if (response.error) throw response.error
      },
    })
    logoutInFlightRef.current = false
    if (result.cleanupErrors.length) {
      setMessage(localeRef.current === "de" ? "Abgemeldet. Die lokale Bereinigung wird beim nächsten Start erneut geprüft." : localeRef.current === "tr" ? "Çıkış yapıldı. Yerel temizlik bir sonraki açılışta yeniden kontrol edilecek." : "Signed out. Local cleanup will be checked again on the next start.")
    }
  }

  if (introOpen) return <SignatureIntro locale={locale} staticMode={introStatic} onDone={() => { localStorage.setItem("kryvio-signature-intro:v45", "v45"); setIntroOpen(false) }} />
  if (!mobileConfigured) return <Centered><LockKeyhole /><h1>Kryvio Native</h1><p>{c.setup}</p></Centered>
  if (loading) return <Centered><Loader2 className="spin" /><p>{c.loading}</p></Centered>
  if (!session) return <Login locale={locale} externalError={message} />
  if (authFlow === "update_password") return <UpdatePassword locale={locale} onDone={() => setAuthFlow("default")} />
  if (data?.mfaRequired) return <MobileMfaGate locale={locale} onDone={async (verifiedSession) => { acceptSession(verifiedSession); const next = await refresh(verifiedSession); if (next.mfaRequired) throw new MobileBootstrapError("mfa_required", { status: 403, retryable: true }) }} onLogout={() => void logout()} />
  if (!data && bootstrapError) return <BootstrapFailure locale={locale} error={bootstrapError} onRetry={() => void refresh(session).catch(() => undefined)} onLogout={() => void logout()} />
  if (!data) return <Centered><Loader2 className="spin" /><p>{c.loading}</p></Centered>
  if (data && !data.betaAccess.granted) return <NativeBetaGate locale={locale} status={data.betaAccess.status} onLogout={() => void logout()} />
  if (data && !data.legal.accepted) {
    if (legalDocument) return <main className="native-legal-preview"><LegalDocument kind={legalDocument} locale={locale} provider={mobileLegalProvider} onBack={() => setLegalDocument(null)} /></main>
    return <LegalAcceptanceGate
      locale={locale}
      state={data.legal}
      busy={legalBusy}
      error={legalError}
      onOpenDocument={setLegalDocument}
      onAccept={async () => {
        setLegalBusy(true)
        setLegalError("")
        try {
          const legal = await acceptLegal(session, locale)
          setData((current) => current ? { ...current, legal } : current)
          await refresh(session)
        } catch {
          setLegalError("legal_acceptance_failed")
        } finally {
          setLegalBusy(false)
        }
      }}
    />
  }
  if (data && !hasCompleteCalibration(data.profile)) return <MobileOnboarding session={session} locale={locale} onDone={() => void refresh(session).catch(() => undefined)} />
  const tabTitle = tab === "today" ? c.today : tab === "nutrition" ? c.nutrition : tab === "training" ? c.training : tab === "recovery" ? c.recoveryNav : tab === "coach" ? c.coach : moreView === "hub" ? c.more : moreView === "devices" ? c.devices : moreView === "premium" ? c.premium : moreView === "community" ? c.community : moreView === "feedback" ? c.feedback : moreView === "supplements" ? foundation.common.supplements : c.profile
  const syncPresentation = nativeSyncPresentation({ data, locale, healthRead, syncing, pendingOperations, message, offlineMessage: c.offline, loadErrorMessage: c.loadError, lastSync })

  return (
    <main className="native-shell">
      {tab !== "more"
        ? <RootTopBar
            className="native-foundation-topbar"
            title={tabTitle}
            status={<span className={`native-sync-dot ${syncPresentation.tone}`} title={syncPresentation.label} aria-label={syncPresentation.label}><i /></span>}
            quickAction={<IconButton label={foundation.actions.quickAdd} onClick={() => setQuickAddOpen(true)}><TabPlus weight="bold" /></IconButton>}
            accountAction={<IconButton label={foundation.actions.openAccount} onClick={() => { setTab("more"); setMoreView("hub") }}><TabUser weight="duotone" /></IconButton>}
          />
        : <DetailTopBar
            className="native-foundation-topbar"
            title={tabTitle}
            backLabel={foundation.actions.back}
            onBack={() => { if (moreView !== "hub") setMoreView("hub"); else setTab("today") }}
          />}
      <div className="native-content" ref={contentRef}><ScreenTransition transitionKey={`${tab}:${moreView}`}>
        {tab === "today" && <TodayScreen session={session} data={data} copy={c} locale={locale} briefingLaunch={briefingLaunch} onBriefingLaunchHandled={clearBriefingLaunch} onSync={() => void synchronize(false)} onConnect={() => { if (!data?.wearableConsent.granted) { setTab("more"); setMoreView("devices"); return }; void synchronize(true) }} onRefresh={() => void refresh().catch(() => undefined)} onNutrition={() => setTab("nutrition")} onTraining={() => setTab("training")} onWeight={() => { setTab("more"); setMoreView("profile") }} onSupplements={() => { setTab("more"); setMoreView("supplements") }} onReview={() => { if (data?.betaReview.eligible) void recordMobileDailyEvent(session, { event: "beta_review_viewed", locale, day: data.betaReview.day }).catch(() => undefined); setTab("more"); setMoreView("feedback") }} />}
        {tab === "nutrition" && <NutritionScreen session={session} data={data} copy={c} locale={locale} quickAction={nutritionQuickAction} onRefresh={() => void refresh().catch(() => undefined)} onPremium={() => { setTab("more"); setMoreView("premium") }} />}
        {tab === "training" && <TrainingScreen session={session} data={data} copy={c} locale={locale} onRefresh={() => void refresh().catch(() => undefined)} />}
        {tab === "recovery" && <RecoveryMobileScreen session={session} data={data} copy={c} locale={locale} openCheckInKey={recoveryQuickCheckIn} onRefresh={() => void refresh().catch(() => undefined)} onConnect={() => { setTab("more"); setMoreView("devices") }} onNavigate={(route) => {
          if (route.includes("nutrition")) setTab("nutrition")
          else if (route.includes("workout")) setTab("training")
          else if (route.includes("connect")) { setTab("more"); setMoreView("devices") }
          else if (route.includes("profile")) { setTab("more"); setMoreView("profile") }
          else setTab("today")
        }} />}
        {tab === "coach" && <CoachScreen session={session} data={data} copy={c} locale={locale} onRefresh={() => void refresh().catch(() => undefined)} onNavigate={(route) => setTab(route.includes("nutrition") ? "nutrition" : route.includes("workout") ? "training" : "today")} />}
        {tab === "more" && moreView === "hub" && <MoreHub locale={locale} data={data} onOpen={setMoreView} onLogout={() => void logout()} />}
        {tab === "more" && moreView === "devices" && <MoreScreen session={session} data={data} copy={c} locale={locale} healthRead={healthRead} lastSync={lastSync} message={message} syncing={syncing} pendingOperations={pendingOperations} onSync={() => void synchronize(false)} onConnect={() => void synchronize(true)} onRefresh={() => void refresh().catch(() => undefined)} onLogout={() => void logout()} />}
        {tab === "more" && moreView === "premium" && <MembershipScreen session={session} data={data} locale={locale} onRefresh={() => void refresh().catch(() => undefined)} />}
        {tab === "more" && moreView === "profile" && <ProfileSettingsScreen session={session} data={data} locale={locale} onLocale={selectLocale} onRefresh={() => void refresh().catch(() => undefined)} onOpenLegal={setMoreView} onLogout={() => void logout()} />}
        {tab === "more" && moreView === "community" && <CommunityMobileScreen session={session} locale={locale} />}
        {tab === "more" && moreView === "feedback" && <FeedbackMobileScreen session={session} locale={locale} reviewMode={Boolean(data?.betaReview.eligible)} reviewDay={data?.betaReview.day ?? 0} onSubmitted={() => void refresh().catch(() => undefined)} />}
        {tab === "more" && moreView === "supplements" && <SupplementsMobileScreen session={session} data={data} locale={locale} onRefresh={() => void refresh().catch(() => undefined)} />}
        {tab === "more" && isLegalMoreView(moreView) && <section className="screen secondary-screen"><LegalDocument kind={moreView} locale={locale} provider={mobileLegalProvider} onBack={() => setMoreView("profile")} showBack={false} /></section>}
      </ScreenTransition></div>
      {tab !== "more" && !quickAddOpen && <BottomNavigation className="native-foundation-nav" label="Kryvio" items={[
        { id: "today", label: foundation.navigation.today, active: tab === "today", icon: <KryvioGlyph name="today" size={24} />, onSelect: () => setTab("today") },
        { id: "nutrition", label: foundation.navigation.nutrition, active: tab === "nutrition", icon: <KryvioGlyph name="nutrition" size={24} />, onSelect: () => setTab("nutrition") },
        { id: "training", label: foundation.navigation.training, active: tab === "training", icon: <KryvioGlyph name="training" size={24} />, onSelect: () => setTab("training") },
        { id: "recovery", label: foundation.navigation.recovery, active: tab === "recovery", icon: <KryvioGlyph name="recovery" size={24} />, onSelect: () => setTab("recovery") },
        { id: "coach", label: foundation.navigation.coach, active: tab === "coach", icon: <KryvioGlyph name="coach" size={24} />, onSelect: () => setTab("coach") },
      ]} />}
      {quickAddOpen && <QuickAddSheet locale={locale} onClose={() => setQuickAddOpen(false)} onAction={(action) => {
        setQuickAddOpen(false)
        if (action === "food_scan" || action === "barcode") {
          setTab("nutrition")
          setNutritionQuickAction({ id: Date.now(), type: action })
        } else if (action === "weight") {
          setTab("more")
          setMoreView("profile")
        } else if (action === "check_in") {
          setTab("recovery")
          setRecoveryQuickCheckIn(Date.now())
        } else {
          setTab("training")
        }
      }} />}
    </main>
  )
}

const nativeBetaCopy = {
  de: { kicker: "Invite-only Closed Beta", title: "Dieser Account ist noch nicht eingeladen.", body: "Kryvio V36 ist derzeit auf fünf Ultra-Tester begrenzt. Der Zugang wird über deine bestätigte E-Mail geprüft.", support: "Support kontaktieren", logout: "Anderes Konto" },
  en: { kicker: "Invite-only Closed Beta", title: "This account has not been invited yet.", body: "Kryvio V36 is currently limited to five Ultra testers. Access is checked against your confirmed email.", support: "Contact support", logout: "Another account" },
  tr: { kicker: "Davetli Kapalı Beta", title: "Bu hesap henüz davet edilmedi.", body: "Kryvio V36 şu anda beş Ultra test kullanıcısıyla sınırlı. Erişim doğrulanmış e-postan üzerinden kontrol edilir.", support: "Destekle iletişim", logout: "Başka hesap" },
} as const

const betaReviewCopy = {
  de: { day: "Tag", title: "Dein 14-Tage-Review ist bereit.", body: "Welche Tagesentscheidung war hilfreich und wo war Kryvio noch unklar? Keine Gesundheitswerte werden automatisch angehängt.", action: "Review starten" },
  en: { day: "Day", title: "Your 14-day review is ready.", body: "Which daily decision helped and where was Kryvio still unclear? No health values are attached automatically.", action: "Start review" },
  tr: { day: "Gün", title: "14 günlük değerlendirmen hazır.", body: "Hangi günlük karar faydalıydı ve Kryvio nerede hâlâ net değildi? Sağlık değerleri otomatik eklenmez.", action: "Değerlendirmeyi başlat" },
} as const

function BootstrapFailure({ locale, error, onRetry, onLogout }: { locale: Locale; error: MobileBootstrapError; onRetry: () => void; onLogout: () => void }) {
  const c = dailyCopy(locale)
  return <main className="native-bootstrap-failure">
    <ProductState
      compact
      kind={error.code === "offline" ? "offline" : "error"}
      title={c.dataErrorTitle}
      body={error.code === "offline" ? `${c.offlineBody} ${c.dataErrorBody}` : c.dataErrorBody}
      actionLabel={c.retry}
      onAction={onRetry}
    />
    <button className="secondary" type="button" onClick={onLogout}><LogOut />{c.anotherAccount}</button>
  </main>
}

function NativeBetaGate({ locale, status, onLogout }: { locale: Locale; status: string; onLogout: () => void }) {
  const c = nativeBetaCopy[locale]
  return <main className="native-beta-gate"><TitaniumLogo /><p className="eyebrow">{c.kicker}</p><h1>{status === "expired" ? `${c.title} (${status})` : c.title}</h1><p>{c.body}</p><div><a className="primary" href="mailto:support@kryvio.app"><MessageCircle />{c.support}</a><button className="secondary" type="button" onClick={onLogout}><LogOut />{c.logout}</button></div></main>
}

function QuickAddSheet({ locale, onClose, onAction }: { locale: Locale; onClose: () => void; onAction: (action: "food_scan" | "barcode" | "weight" | "check_in" | "training") => void }) {
  const c = getFoundationCopy(locale)
  const actions = [
    { id: "food_scan" as const, ...c.quickAdd.food, icon: "scan" as const },
    { id: "barcode" as const, ...c.quickAdd.barcode, icon: "barcode" as const },
    { id: "weight" as const, ...c.quickAdd.weight, icon: "recovery" as const },
    { id: "check_in" as const, ...c.quickAdd.checkin, icon: "hrv" as const },
    { id: "training" as const, ...c.quickAdd.training, icon: "training" as const },
  ]
  return <AppSheet open title={c.quickAdd.title} closeLabel={c.actions.close} onClose={onClose}><div>{actions.map((action) => <CompactAction key={action.id} icon={<KryvioGlyph name={action.icon} size={25} />} label={action.title} detail={action.detail} onClick={() => onAction(action.id)} />)}</div></AppSheet>
}

function RecoveryMobileScreen({ session, data, copy: c, locale, openCheckInKey, onRefresh, onConnect, onNavigate }: { session: Session; data: MobileData; copy: Copy; locale: Locale; openCheckInKey: number; onRefresh: () => void; onConnect: () => void; onNavigate: (route: string) => void }) {
  const [analytics, setAnalytics] = useState<AnalyticsPayload>(data.compactTrends)
  const [analyticsLoading, setAnalyticsLoading] = useState(false)
  const [analyticsError, setAnalyticsError] = useState("")
  const [checkInOpen, setCheckInOpen] = useState(false)
  const [savingCheckIn, setSavingCheckIn] = useState(false)
  const [evidenceOpen, setEvidenceOpen] = useState(false)
  const [trendsOpen, setTrendsOpen] = useState(false)
  const dailyView = useMemo(() => buildDailyIntelligenceView({
    truth: data.truth,
    dashboard: data.dashboard,
    supplements: {
      completed: data.supplementToday.filter((item) => item.log !== null).length,
      total: data.supplementToday.length,
    },
    intelligenceActivity: data.intelligenceActivity,
    now: new Date(),
  }), [data])

  useEffect(() => { setAnalytics(data.compactTrends) }, [data.compactTrends])
  useEffect(() => { if (openCheckInKey > 0) setCheckInOpen(true) }, [openCheckInKey])
  useEffect(() => { void recordMobileDailyEvent(session, { event: "recovery_opened", locale, action: "recovery" }).catch(() => undefined) }, [locale, session])
  useNativeBackHandler(checkInOpen, () => setCheckInOpen(false), "sheet")
  useNativeBackHandler(evidenceOpen, () => setEvidenceOpen(false), "sheet")

  async function changeRange(range: AnalyticsRange) {
    if (range === analytics.range || analyticsLoading) return
    setAnalyticsLoading(true)
    setAnalyticsError("")
    try { setAnalytics(await loadAnalytics(session, range)) }
    catch { setAnalyticsError(c.loadError) }
    finally { setAnalyticsLoading(false) }
  }

  async function saveCheckIn(values: RecoveryCheckInValues) {
    setSavingCheckIn(true)
    try {
      await saveMobileCheckIn(session, { ...values, notes: String(data.checkIn?.notes || ""), locale })
      setCheckInOpen(false)
      onRefresh()
    } finally { setSavingCheckIn(false) }
  }

  const openDecision = () => {
    const route = dailyView.decision.route
    if (route.includes("checkin")) setCheckInOpen(true)
    else if (route.startsWith("/connect")) onConnect()
    else onNavigate(route)
  }
  const repair = (action: HealthSignalState["repairAction"]) => {
    void recordMobileDailyEvent(session, { event: "signal_repair_opened", locale, action: "recovery" }).catch(() => undefined)
    if (action === "add_weight") onNavigate("/profile?weight=1")
    else onConnect()
  }

  return <><section className="kui-recovery-experience">
    <RecoveryHero view={dailyView} onPrimary={openDecision} onWhy={() => {
      setEvidenceOpen(true)
      void recordMobileDailyEvent(session, { event: "recommendation_explanation_opened", locale, action: "recovery" }).catch(() => undefined)
    }} />
    <RecoveryDriverList rows={dailyView.recoveryDrivers} locale={locale} onRepair={repair} />
    <DataBasisSummary evidence={dailyView.evidence} locale={locale} onOpen={() => setEvidenceOpen(true)} />
    <CompactTrendSummary locale={locale} detail={analytics.series.readiness.status === "empty" ? dailyCopy(locale).noTrends : dailyCopy(locale).trendAvailable} onOpen={() => setTrendsOpen((value) => !value)} />
    {trendsOpen && <section aria-label={dailyCopy(locale).trends}><AnalyticsHub locale={locale} analytics={analytics} loading={analyticsLoading} readinessDisplay={dailyView.readiness.value} onRange={(range) => void changeRange(range)} /></section>}
    {analyticsError && <p className="error" role="alert">{analyticsError}</p>}
  </section><EvidenceSheet open={evidenceOpen} evidence={dailyView.evidence} readiness={dailyView.readiness} locale={locale} onClose={() => setEvidenceOpen(false)} onRepair={repair} />{checkInOpen && <MobileCheckInSheet copy={c} locale={locale} initial={data.checkIn} busy={savingCheckIn} onClose={() => setCheckInOpen(false)} onSave={(values) => void saveCheckIn(values)} />}</>
}

function TodayScreen({ session, data, copy: c, locale, briefingLaunch, onBriefingLaunchHandled, onSync, onConnect, onRefresh, onNutrition, onTraining, onWeight, onSupplements, onReview }: { session: Session; data: MobileData | null; copy: Copy; locale: Locale; briefingLaunch: { id: number; reason: BriefingLaunchReason } | null; onBriefingLaunchHandled: () => void; onSync: () => void; onConnect: () => void; onRefresh: () => void; onNutrition: () => void; onTraining: () => void; onWeight: () => void; onSupplements: () => void; onReview: () => void }) {
  const [checkInOpen, setCheckInOpen] = useState(false)
  const [savingCheckIn, setSavingCheckIn] = useState(false)
  const [reflectionStatus, setReflectionStatus] = useState("")
  const [consentBusy, setConsentBusy] = useState(false)
  const [evidenceOpen, setEvidenceOpen] = useState(false)
  const [briefingOpen, setBriefingOpen] = useState(false)
  const [briefingReceipt, setBriefingReceipt] = useState<BriefingReceipt | null>(null)
  const [briefingReceiptReady, setBriefingReceiptReady] = useState(false)
  const [planUpdatedVisible, setPlanUpdatedVisible] = useState(false)
  const previousRecommendationVersionRef = useRef<string | null>(null)
  const handledBriefingLaunchRef = useRef<number | null>(null)
  useNativeBackHandler(checkInOpen, () => setCheckInOpen(false), "sheet")
  useNativeBackHandler(evidenceOpen, () => setEvidenceOpen(false), "sheet")
  useNativeBackHandler(briefingOpen, () => setBriefingOpen(false), "fullscreen")
  const dailyView = useMemo(() => data ? buildDailyIntelligenceView({
    truth: data.truth,
    dashboard: data.dashboard,
    supplements: {
      completed: data.supplementToday.filter((item) => item.log !== null).length,
      total: data.supplementToday.length,
    },
    intelligenceActivity: data.intelligenceActivity,
    now: new Date(),
    questionDismissed: Boolean(briefingReceipt?.questionDismissedAt),
  }) : null, [briefingReceipt?.questionDismissedAt, data])

  useEffect(() => {
    let active = true
    setBriefingOpen(false)
    setBriefingReceiptReady(false)
    const scope = currentAccountStorageScope(session.user.id)
    void readMobileBriefingReceipt(platformCapabilities.storage, scope).then((receipt) => {
      if (!active) return
      setBriefingReceipt(receipt)
      setBriefingReceiptReady(true)
    })
    return () => { active = false }
  }, [session.user.id])

  useEffect(() => {
    if (!dailyView || !data || !briefingReceiptReady) return
    const hasNewLaunch = Boolean(briefingLaunch && handledBriefingLaunchRef.current !== briefingLaunch.id)
    const reason = hasNewLaunch ? briefingLaunch!.reason : "automatic"
    if (!shouldPresentBriefing({
      reason,
      enabled: data.truth.notificationState.morningBriefingEnabled,
      dayKey: dailyView.dayKey,
      recommendationVersion: dailyView.decision.recommendationVersion,
      receipt: briefingReceipt,
      activeWorkout: Boolean(data.truth.currentWorkout),
      blockingOverlay: checkInOpen || evidenceOpen,
      significantPreparation: hasUnseenBriefingPreparation(dailyView.prepared, briefingReceipt),
    })) return
    const next = createBriefingReceipt({ dayKey: dailyView.dayKey, recommendationVersion: dailyView.decision.recommendationVersion, action: "viewed", previous: briefingReceipt })
    const scope = currentAccountStorageScope(session.user.id)
    void writeMobileBriefingReceipt(platformCapabilities.storage, scope, next)
    setBriefingReceipt(next)
    setBriefingOpen(true)
    if (hasNewLaunch) {
      handledBriefingLaunchRef.current = briefingLaunch!.id
      onBriefingLaunchHandled()
    }
    void recordMobileDailyEvent(session, { event: "morning_briefing_viewed", locale, action: normalizeDecisionAction(dailyView.decision.category) }).catch(() => undefined)
  }, [briefingLaunch, briefingReceipt, briefingReceiptReady, checkInOpen, dailyView, data, evidenceOpen, locale, onBriefingLaunchHandled, session, session.user.id])

  useEffect(() => {
    const version = dailyView?.decision.recommendationVersion ?? null
    const previous = previousRecommendationVersionRef.current
    if (previous && version && previous !== version) {
      setPlanUpdatedVisible(true)
      void triggerSemanticHaptic("success")
      void recordMobileDailyEvent(session, { event: "plan_updated_notice_viewed", locale, action: normalizeDecisionAction(dailyView?.decision.category ?? "recovery") }).catch(() => undefined)
    }
    previousRecommendationVersionRef.current = version
  }, [dailyView?.decision.category, dailyView?.decision.recommendationVersion, locale, session])

  useEffect(() => {
    if (!planUpdatedVisible) return
    const timer = window.setTimeout(() => setPlanUpdatedVisible(false), 6_000)
    return () => window.clearTimeout(timer)
  }, [planUpdatedVisible])

  const navigateRoute = (route: string) => {
    if (route.includes("checkin")) setCheckInOpen(true)
    else if (route.startsWith("/connect")) onConnect()
    else if (route.startsWith("/nutrition")) onNutrition()
    else if (route.startsWith("/supplements")) onSupplements()
    else if (route.startsWith("/profile")) onWeight()
    else if (route.startsWith("/workouts")) onTraining()
  }
  const primary = () => {
    if (!dailyView) return
    void recordMobileDailyEvent(session, { event: "today_primary_action_opened", locale, action: normalizeDecisionAction(dailyView.decision.category) }).catch(() => undefined)
    void recordMobileDailyEvent(session, { event: "daily_decision_started", locale, action: normalizeDecisionAction(dailyView.decision.category) }).catch(() => undefined)
    navigateRoute(dailyView.decision.route)
  }
  const persistBriefing = (action: "viewed" | "skipped" | "question_dismissed") => {
    if (!dailyView) return null
    const next = createBriefingReceipt({ dayKey: dailyView.dayKey, recommendationVersion: dailyView.decision.recommendationVersion, action, previous: briefingReceipt })
    void writeMobileBriefingReceipt(platformCapabilities.storage, currentAccountStorageScope(session.user.id), next)
    setBriefingReceipt(next)
    return next
  }
  const skipBriefing = () => {
    persistBriefing("skipped")
    setBriefingOpen(false)
    void recordMobileDailyEvent(session, { event: "morning_briefing_skipped", locale, action: normalizeDecisionAction(dailyView?.decision.category ?? "recovery") }).catch(() => undefined)
  }
  const completeBriefing = () => {
    setBriefingOpen(false)
    void recordMobileDailyEvent(session, { event: "morning_briefing_completed", locale, action: normalizeDecisionAction(dailyView?.decision.category ?? "recovery") }).catch(() => undefined)
    primary()
  }
  const openEvidence = () => {
    setBriefingOpen(false)
    setEvidenceOpen(true)
    void recordMobileDailyEvent(session, { event: "recommendation_explanation_opened", locale, action: normalizeDecisionAction(dailyView?.decision.category ?? "recovery") }).catch(() => undefined)
  }
  const answerBriefingQuestion = () => {
    persistBriefing("question_dismissed")
    setBriefingOpen(false)
    setCheckInOpen(true)
  }
  const openBriefingExplicitly = () => {
    if (!dailyView || data?.truth.currentWorkout || checkInOpen || evidenceOpen) return
    persistBriefing("viewed")
    setBriefingOpen(true)
    void recordMobileDailyEvent(session, { event: "morning_briefing_viewed", locale, action: normalizeDecisionAction(dailyView.decision.category) }).catch(() => undefined)
  }
  const repairSignal = (signal: { repairAction: HealthSignalState["repairAction"] }) => {
    void recordMobileDailyEvent(session, { event: "signal_repair_opened", locale, action: normalizeDecisionAction(dailyView?.decision.category ?? "recovery") }).catch(() => undefined)
    if (signal.repairAction === "sync_now") onSync()
    else if (signal.repairAction === "add_weight") onWeight()
    else onConnect()
  }
  const structuredOutcome = String(data?.checkIn?.evening_outcome || "")
  const eveningOutcome = structuredOutcome || String(data?.checkIn?.notes || "").match(/\[evening:(followed|adjusted|missed)\]/)?.[1] || ""
  async function saveCheckIn(values: RecoveryCheckInValues) {
    setSavingCheckIn(true)
    try {
      await saveMobileCheckIn(session, { ...values, notes: String(data?.checkIn?.notes || ""), locale })
      setCheckInOpen(false)
      onRefresh()
    } finally { setSavingCheckIn(false) }
  }
  async function saveReflection(outcome: "followed" | "adjusted" | "missed") {
    if (!data?.checkIn) { setCheckInOpen(true); return }
    setReflectionStatus("")
    const notes = String(data.checkIn.notes || "").replace(/\s*\[evening:(followed|adjusted|missed)\]/g, "").trim()
    try {
      await saveMobileCheckIn(session, { sleepHours: Number(data.checkIn.sleep_hours || 0), energy: Number(data.checkIn.energy || 3), stress: Number(data.checkIn.stress || 3), soreness: Number(data.checkIn.soreness || 3), notes, locale, eveningOutcome: outcome })
      onRefresh()
    } catch { setReflectionStatus(c.loadError) }
  }
  if (!data || !dailyView) return null
  return <>
    <MorningBriefing open={briefingOpen} view={dailyView} onSkip={skipBriefing} onContinue={completeBriefing} onWhy={openEvidence} onQuestion={dailyView.briefingQuestion ? answerBriefingQuestion : undefined} />
    <EvidenceSheet open={evidenceOpen} evidence={dailyView.evidence} readiness={dailyView.readiness} locale={locale} onClose={() => setEvidenceOpen(false)} onRepair={(action) => repairSignal({ repairAction: action })} />
    <section className="kui-daily-experience">
      <TimeAwareGreeting greeting={dailyView.greeting} actionLabel={dailyCopy(locale).openBriefing} onAction={openBriefingExplicitly} />
      <PlanUpdatedNotice visible={planUpdatedVisible} locale={locale} onOpen={() => { setPlanUpdatedVisible(false); setEvidenceOpen(true) }} />
      <DailyDecisionHero decision={dailyView.decision} locale={locale} adaptive={dailyView.adaptiveExperience} onPrimary={primary} onWhy={dailyView.decision.recommendationId ? openEvidence : undefined} />
      <ReadinessSummary readiness={dailyView.readiness} locale={locale} onDetails={() => setEvidenceOpen(true)} />
      <DailyPlanGroup rows={dailyView.dailyPlan} locale={locale} onOpen={(row) => navigateRoute(row.route)} />
      <ImportantSignals primary={dailyView.primarySignals} secondary={dailyView.secondarySignals} locale={locale} onRepair={repairSignal} />
      <DataBasisSummary evidence={dailyView.evidence} locale={locale} onOpen={openEvidence} />
      {!data.healthConsent.granted && <HealthConsentGate locale={locale} busy={consentBusy} onGrant={async () => { setConsentBusy(true); try { await setMobileHealthConsent(session, true); onRefresh() } finally { setConsentBusy(false) } }} />}
      <PreparedByKryvio items={dailyView.prepared} locale={locale} onOpen={(item) => {
        void recordMobileDailyEvent(session, { event: "prepared_by_kryvio_opened", locale, action: normalizeDecisionAction(dailyView.decision.category) }).catch(() => undefined)
        if (item.route) navigateRoute(item.route)
      }} />
    </section>
    <section className="evening-review"><div><p className="eyebrow">{c.evening}</p><h2>{c.eveningBody}</h2></div><div>{([{ value: "followed", label: c.followed, icon: Check }, { value: "adjusted", label: c.adjusted, icon: Edit3 }, { value: "missed", label: c.missed, icon: CircleDot }] as const).map(({ value, label, icon: Icon }) => <button key={value} type="button" className={eveningOutcome === value ? "active" : ""} onClick={() => void saveReflection(value)}><Icon />{label}</button>)}</div>{reflectionStatus && <p className="error">{reflectionStatus}</p>}</section>
    {data.betaReview.eligible && <section className="beta-review-prompt"><div><p className="eyebrow">Closed Beta / {betaReviewCopy[locale].day} {data.betaReview.day}</p><h2>{betaReviewCopy[locale].title}</h2><p>{betaReviewCopy[locale].body}</p></div><button className="primary" type="button" onClick={onReview}><MessageCircle />{betaReviewCopy[locale].action}</button></section>}
    {checkInOpen && <MobileCheckInSheet copy={c} locale={locale} initial={data.checkIn} busy={savingCheckIn} onClose={() => setCheckInOpen(false)} onSave={(values) => void saveCheckIn(values)} />}
  </>
}

function MobileCheckInSheet({ copy: c, locale, initial, busy, onClose, onSave }: { copy: Copy; locale: Locale; initial: Record<string, any> | null | undefined; busy: boolean; onClose: () => void; onSave: (values: RecoveryCheckInValues) => void }) {
  const initialValues = useMemo<RecoveryCheckInValues>(() => ({
    sleepHours: Number(initial?.sleep_hours ?? 7.5),
    sleepQuality: Number(initial?.sleep_quality ?? 3),
    sleepRegularity: Number(initial?.sleep_regularity ?? 3),
    energy: Number(initial?.energy ?? 3),
    stress: Number(initial?.stress ?? 3),
    soreness: Number(initial?.soreness ?? 2),
    bodyConcerns: Array.isArray(initial?.body_concerns) ? initial.body_concerns : [],
    urgentSignals: Array.isArray(initial?.urgent_signals) ? initial.urgent_signals : [],
    notes: String(initial?.notes || ""),
  }), [initial])
  return <AppSheet open title={c.checkInTitle} closeLabel={c.cancel} onClose={onClose} className="native-sheet checkin-sheet-v2"><RecoveryCheckInFlow locale={locale} initial={initialValues} busy={busy} onCancel={onClose} onSave={onSave} onSelectionFeedback={() => triggerSemanticHaptic("selection")} /></AppSheet>
}

function NutritionScreen({ session, data, copy: c, locale, quickAction, onRefresh, onPremium }: { session: Session; data: MobileData | null; copy: Copy; locale: Locale; quickAction: { id: number; type: "food_scan" | "barcode" } | null; onRefresh: () => void; onPremium: () => void }) {
  const scanRecoveryCopy = {
    de: { retry: "Erneut analysieren", retake: "Neues Foto", torch: "Licht", manual: "EAN manuell", lookup: "Prüfen", sourceTitle: "Mahlzeit erfassen", sourceBody: "Nimm ein neues Foto auf oder wähle eine vorhandene Aufnahme.", camera: "Foto aufnehmen", gallery: "Galerie öffnen", reviewTitle: "Mahlzeit prüfen", resultTitle: "Analyse prüfen", feedbackTitle: "Mahlzeiten-Feedback", consentTitle: "Gesundheitsdaten freigeben" },
    en: { retry: "Analyze again", retake: "New photo", torch: "Torch", manual: "Enter EAN", lookup: "Look up", sourceTitle: "Capture meal", sourceBody: "Take a new photo or choose an existing image.", camera: "Take photo", gallery: "Open gallery", reviewTitle: "Review meal", resultTitle: "Review analysis", feedbackTitle: "Meal feedback", consentTitle: "Allow health data" },
    tr: { retry: "Yeniden analiz et", retake: "Yeni fotoğraf", torch: "Işık", manual: "EAN gir", lookup: "Kontrol et", sourceTitle: "Öğünü ekle", sourceBody: "Yeni bir fotoğraf çek veya galeriden bir görsel seç.", camera: "Fotoğraf çek", gallery: "Galeriyi aç", reviewTitle: "Öğünü kontrol et", resultTitle: "Analizi kontrol et", feedbackTitle: "Öğün geri bildirimi", consentTitle: "Sağlık verilerine izin ver" },
  }[locale]
  const [view, setView] = useState<"today" | "cookbook">("today")
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<FoodSearchResult[]>([])
  const [searched, setSearched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [selected, setSelected] = useState<FoodReviewDraft | null>(null)
  const [editingMealId, setEditingMealId] = useState<string | null>(null)
  const [error, setError] = useState("")
  const [nativeScanning, setNativeScanning] = useState(false)
  const [manualBarcode, setManualBarcode] = useState("")
  const [torchAvailable, setTorchAvailable] = useState(false)
  const [torchOn, setTorchOn] = useState(false)
  const [capturedImage, setCapturedImage] = useState("")
  const [foodScanResult, setFoodScanResult] = useState<FoodScanResultV3 | null>(null)
  const [scanDrafts, setScanDrafts] = useState<Array<FoodReviewDraft & { estimatedGrams?: number }>>([])
  const [mealFeedback, setMealFeedback] = useState<MealCoachFeedback | null>(null)
  const [recipes, setRecipes] = useState<RecipePreview[]>([])
  const [recipeDetail, setRecipeDetail] = useState<RecipeDetail | null>(null)
  const [recipeFavorites, setRecipeFavorites] = useState<Set<string>>(new Set())
  const [consentOpen, setConsentOpen] = useState(false)
  const [photoSourceOpen, setPhotoSourceOpen] = useState(false)
  const quickActionHandlerRef = useRef<(type: "food_scan" | "barcode") => void>(() => undefined)
  const totals = useMemo(() => data?.nutritionToday?.consumed ?? (data?.meals || []).reduce((sum, meal) => ({ calories: sum.calories + Number(meal.calories || 0), protein: sum.protein + Number(meal.protein || 0), carbs: sum.carbs + Number(meal.carbs || 0), fat: sum.fat + Number(meal.fat || 0) }), { calories: 0, protein: 0, carbs: 0, fat: 0 }), [data?.meals, data?.nutritionToday])
  const foodGap = data?.decision?.food_gap || data?.decision?.foodGap || {}
  const proteinGap = Math.max(0, Math.round(Number(foodGap.protein || 0)))
  const recoveryBand = String(data?.recovery?.band || "")
  const trainingContext = String(data?.decision?.action || "") === "training" || Boolean(data?.workouts.some((workout) => workout.status === "active" || workout.status === "paused"))
  const preferredRecipeTag = recoveryBand === "recovery" ? "recovery" : trainingContext || proteinGap >= 20 ? "high_protein" : "quick"
  const recoveryFuel = recipes.find((recipe) => recipe.tags.includes(preferredRecipeTag)) || recipes[0]
  const recoveryFuelReason = proteinGap >= 20 ? `${proteinGap} ${c.proteinOpen}` : recoveryBand === "recovery" ? c.recoveryMatch : trainingContext ? c.trainingMatch : c.planMatch
  const sheetIdentity = recipeDetail?.slug || (mealFeedback ? "meal-feedback" : selected ? "food-review" : capturedImage ? "food-photo" : "")
  const hasDismissibleLayer = nativeScanning || photoSourceOpen || Boolean(capturedImage || mealFeedback || selected || consentOpen || recipeDetail)
  const dismissibleLayer: NativeBackLayer = nativeScanning ? "camera" : photoSourceOpen ? "picker" : capturedImage || recipeDetail ? "fullscreen" : consentOpen ? "modal" : "sheet"

  useNativeBackHandler(hasDismissibleLayer, () => {
    if (nativeScanning) { void cancelNativeBarcodeScan(); setNativeScanning(false); return }
    if (photoSourceOpen) { setPhotoSourceOpen(false); return }
    if (capturedImage) { setCapturedImage(""); setFoodScanResult(null); setScanDrafts([]); setError(""); return }
    if (mealFeedback) { setMealFeedback(null); return }
    if (selected) { setSelected(null); setEditingMealId(null); return }
    if (consentOpen) { setConsentOpen(false); return }
    if (recipeDetail) setRecipeDetail(null)
  }, dismissibleLayer)

  useEffect(() => {
    if (view !== "cookbook") return
    let active = true
    setBusy(true)
    void Promise.all([
      loadRecipes(session, locale),
      loadRecipeFavorites(session).catch(() => []),
    ]).then(([payload, favorites]) => {
      if (!active) return
      setRecipes(payload.recipes as RecipePreview[])
      setRecipeFavorites(new Set(favorites))
    }).catch(() => { if (active) setError(c.loadError) }).finally(() => { if (active) setBusy(false) })
    return () => { active = false }
  }, [view, locale, session, c.loadError])

  useEffect(() => {
    if (!sheetIdentity) return
    const frame = window.requestAnimationFrame(() => {
      document.querySelectorAll<HTMLElement>(".native-sheet").forEach((sheet) => { sheet.scrollTop = 0 })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [sheetIdentity])

  quickActionHandlerRef.current = (type) => {
    setView("today")
    if (type === "food_scan") void scanPhoto()
    else void scan()
  }

  useEffect(() => {
    if (!quickAction) return
    quickActionHandlerRef.current(quickAction.type)
  }, [quickAction])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (query.trim().length < 2) return
    setBusy(true); setError(""); setSearched(true)
    try { setResults(await searchFoods(session, query, locale)) } catch { setError(c.productNotFound); setResults([]) } finally { setBusy(false) }
  }
  async function scan() {
    setBusy(true); setNativeScanning(true); setError(""); setTorchOn(false)
    void nativeBarcodeTorchAvailable().then(setTorchAvailable)
    try {
      const code = await scanNativeBarcode()
      try {
        setEditingMealId(null)
        setSelected(draftFromSearchResult(await lookupBarcode(session, code, locale), "Mittagessen"))
        triggerSemanticHaptic("success")
      }
      catch { setError(c.productNotFound) }
    } catch (scanError) {
      const reason = (scanError as Error).message
      if (reason === "scan_timeout") setError(c.scanTimeout)
      else if (reason === "camera_denied") setError(c.cameraDenied)
      else if (reason !== "scan_cancelled") setError(c.scanFailed)
    } finally { setBusy(false); setNativeScanning(false) }
  }
  async function submitManualBarcode(event: FormEvent) {
    event.preventDefault()
    const code = manualBarcode.replace(/\D/g, "")
    if (!/^\d{8,14}$/.test(code)) return
    await cancelNativeBarcodeScan()
    setNativeScanning(false); setBusy(true); setError("")
    try {
      setEditingMealId(null)
      setSelected(draftFromSearchResult(await lookupBarcode(session, code, locale), "Mittagessen"))
      setManualBarcode("")
    } catch {
      setError(c.productNotFound)
    } finally {
      setBusy(false)
    }
  }
  async function scanPhoto(source?: "camera" | "gallery") {
    if (!data?.healthConsent.granted) { setConsentOpen(true); return }
    if (!source) { setPhotoSourceOpen(true); return }
    setPhotoSourceOpen(false)
    setError(""); setFoodScanResult(null)
    try {
      const photo = await platformCapabilities.camera.captureFood(source)
      setCapturedImage(photo.dataUrl)
      await analyzeCapturedFood(photo.dataUrl)
    } catch (scanError) {
      if ((scanError as Error).message !== "camera_cancelled") setError(cameraFailureMessage(scanError, locale) || aiFailureMessage(scanError, locale, c.loadError))
    }
  }
  async function analyzeCapturedFood(image: string) {
    if (!image || busy) return
    setBusy(true)
    setError("")
    setFoodScanResult(null)
    setScanDrafts([])
    try {
      const result = await scanFood(session, image, locale)
      if (result.needsRetake || !result.items.length) {
        setError(result.summary)
        return
      }
      setFoodScanResult(result)
      setScanDrafts(result.items.map((item, index) => ({ ...draftFromScanItem(item, "Mittagessen", index), estimatedGrams: item.estimatedGrams })))
      triggerSemanticHaptic("success")
    } catch (scanError) {
      setError(aiFailureMessage(scanError, locale, c.loadError))
    } finally {
      setBusy(false)
    }
  }
  async function save() {
    if (!selected) return
    setBusy(true)
    try {
      const result = editingMealId ? await updateMeal(session, editingMealId, locale, selected) : await addMeal(session, locale, selected.mealType as MealType, [selected])
      setMealFeedback(result.feedback); setSelected(null); setEditingMealId(null); setResults([]); setQuery(""); setSearched(false); onRefresh()
    }
    catch { setError(c.loadError) } finally { setBusy(false) }
  }
  async function saveFoodScan() {
    if (!scanDrafts.length) return
    setBusy(true)
    try {
      const result = await addMeal(session, locale, "Mittagessen", scanDrafts)
      setMealFeedback(result.feedback); setCapturedImage(""); setFoodScanResult(null); setScanDrafts([]); onRefresh()
    } catch { setError(c.loadError) } finally { setBusy(false) }
  }

  async function answerClarification(answer: string) {
    if (!foodScanResult?.clarification) return
    setBusy(true)
    try {
      const optionId = foodScanResult.assumption?.options.find((option) => option.label === answer)?.id
      const result = await reconcileFoodScan(session, locale, foodScanResult, { type: foodScanResult.clarification.type, answer, optionId, customGrams: optionId ? undefined : Number(answer) || undefined })
      setFoodScanResult(result)
      setScanDrafts(result.items.map((item, index) => ({ ...draftFromScanItem(item, "Mittagessen", index), estimatedGrams: item.estimatedGrams })))
    } catch { setError(c.loadError) } finally { setBusy(false) }
  }
  async function rematchDraft(scope: "selected" | "scan", index: number, name: string) {
    setBusy(true); setError("")
    try {
      const payload = await loadFoodReference(session, name, locale)
      if (!payload.nutrientProfile) throw new Error("nutrition_reference_required")
      if (scope === "selected" && selected) setSelected(createFoodReviewDraft({ id: selected.id, name, originalName: name, brand: payload.reference?.brand || selected.brand, barcode: payload.reference?.barcode || selected.barcode, mealType: selected.mealType, grams: selected.grams, profile: payload.nutrientProfile }))
      if (scope === "scan") setScanDrafts((current) => current.map((draft, itemIndex) => itemIndex === index ? { ...createFoodReviewDraft({ id: draft.id, name, originalName: name, brand: payload.reference?.brand || draft.brand, barcode: payload.reference?.barcode || draft.barcode, mealType: draft.mealType, grams: draft.grams, profile: payload.nutrientProfile! }), estimatedGrams: draft.estimatedGrams } : draft))
    } catch { setError(c.loadError) } finally { setBusy(false) }
  }
  async function removeLoggedMeal(mealId: string) {
    setBusy(true); setError("")
    try { await deleteMeal(session, mealId); onRefresh() } catch { setError(c.loadError) } finally { setBusy(false) }
  }
  async function openRecipe(recipe: RecipePreview) {
    if (recipe.locked) { onPremium(); return }
    setBusy(true)
    try { setRecipeDetail(await loadRecipeDetail(session, String(recipe.slug), locale) as RecipeDetail) } catch { setError(c.loadError) } finally { setBusy(false) }
  }
  async function toggleRecipeFavorite(recipe: RecipePreview) {
    if (recipe.locked) { onPremium(); return }
    const favorite = !recipeFavorites.has(recipe.slug)
    try {
      await setRecipeFavorite(session, recipe.slug, favorite)
      setRecipeFavorites((current) => {
        const next = new Set(current)
        if (favorite) next.add(recipe.slug)
        else next.delete(recipe.slug)
        return next
      })
    } catch { setError(c.loadError) }
  }

  return (
    <section className="screen">
      <NutritionProductHeader locale={locale} calories={totals.calories} caloriesTarget={data?.nutritionToday.targets.calories || 0} protein={totals.protein} proteinTarget={data?.nutritionToday.targets.protein || 0} mealCount={data?.meals.length || 0} nutritionToday={data?.nutritionToday} onFoodScan={() => void scanPhoto()} onBarcode={() => void scan()} onSearch={() => document.querySelector<HTMLInputElement>(".search-form input")?.focus()} />
      <div className="segmented-control nutrition-tabs" role="tablist">
        <button className={view === "today" ? "active" : ""} onClick={() => setView("today")}><Utensils />{c.today}</button>
        <button className={view === "cookbook" ? "active" : ""} onClick={() => setView("cookbook")}><BookOpen />{c.cookbook}</button>
      </div>
      {view === "today" && <>
      <form className="search-form" onSubmit={submit}>
        <Search />
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={c.searchFood} />
        <button aria-label={c.search} disabled={busy || query.trim().length < 2}>{busy ? <Loader2 className="spin" /> : <ArrowRight />}</button>
      </form>
      {error && <p className="error" role="status">{error}</p>}

      {!!results.length && <div className="result-list">{results.map((food) => (
        <button key={food.id} onClick={() => { setEditingMealId(null); setSelected(draftFromSearchResult(food, "Mittagessen")) }}>
          <FoodVisualThumb visual={food.visual || food.nutrientProfile?.visual} name={food.name} />
          <span><strong>{food.name}</strong><small>{food.brand || food.sourceLabel} / {food.servingLabel}</small></span>
          <span className="macro">{Math.round(food.calories)} kcal<br />{Math.round(food.protein)} g P</span>
        </button>
      ))}</div>}
      {searched && !busy && !results.length && !error && <EmptyState icon={Search} title={c.noResults} />}

      <div className="section-heading spaced"><span>{c.todayLogged}</span><small>{new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short" }).format(new Date())}</small></div>
      {data?.meals.length ? <div className="meal-list">{data.meals.map((meal) => (
        <div key={meal.id}><FoodVisualThumb visual={meal.nutrition_reference?.visual || meal.nutrient_profile?.visual} name={String(meal.name || "Food")} /><button className="meal-open" onClick={() => { setEditingMealId(String(meal.id)); setSelected(draftFromMealRow(meal)) }}><strong>{meal.name}</strong><small>{meal.brand || "Kryvio"}</small></button><span className="macro">{formatNumber(Number(meal.calories || 0), locale, { maximumFractionDigits: 0 })} kcal<br />{formatNumber(Number(meal.protein || 0), locale, { maximumFractionDigits: 0 })} g P</span><button className="meal-delete" aria-label={c.delete} onClick={() => void removeLoggedMeal(String(meal.id))}><Trash2 /></button></div>
      ))}</div> : <EmptyState icon={Utensils} title={c.noMeals} body={c.noMealsBody} />}

      {selected && <AppSheet open title={scanRecoveryCopy.reviewTitle} closeLabel={c.cancel} onClose={() => { setSelected(null); setEditingMealId(null) }} className="native-sheet">
        <FoodReviewSheet locale={locale} drafts={[selected]} nutritionToday={data?.nutritionToday || { consumed: { calories: 0, protein: 0, carbs: 0, fat: 0 }, targets: { calories: 0, protein: 0, carbs: 0, fat: 0 }, remaining: { calories: 0, protein: 0, carbs: 0, fat: 0 }, generatedAt: new Date().toISOString() }} busy={busy} allowStoredReference={Boolean(editingMealId)} onDrafts={(drafts) => setSelected(drafts[0] || null)} onRematch={(index, name) => void rematchDraft("selected", index, name)} onSave={() => void save()} />
      </AppSheet>}
      {nativeScanning && <div className="native-scanner-chrome"><div className="scan-frame" /><p>{c.scanning}</p><strong>{c.confirming}</strong><div className="native-scanner-actions">{torchAvailable && <button type="button" aria-pressed={torchOn} onClick={() => void toggleNativeBarcodeTorch().then(setTorchOn)}><Flashlight />{scanRecoveryCopy.torch}</button>}<button type="button" onClick={() => void cancelNativeBarcodeScan()}>{c.cancel}</button></div><form className="native-scanner-manual" onSubmit={(event) => void submitManualBarcode(event)}><label htmlFor="native-barcode-input">{scanRecoveryCopy.manual}</label><div><input id="native-barcode-input" inputMode="numeric" autoComplete="off" value={manualBarcode} onChange={(event) => setManualBarcode(event.target.value.replace(/\D/g, "").slice(0, 14))} /><button type="submit" disabled={!/^\d{8,14}$/.test(manualBarcode)}>{scanRecoveryCopy.lookup}</button></div></form></div>}
      </>}

      {photoSourceOpen && <PhotoSourceSheet title={scanRecoveryCopy.sourceTitle} body={scanRecoveryCopy.sourceBody} cameraLabel={scanRecoveryCopy.camera} galleryLabel={scanRecoveryCopy.gallery} closeLabel={c.cancel} onClose={() => setPhotoSourceOpen(false)} onSelect={(source) => void scanPhoto(source)} />}

      {view === "cookbook" && <>
        {recoveryFuel && <section className="recovery-fuel"><button className="recovery-fuel-image" onClick={() => void openRecipe(recoveryFuel)} aria-label={`${c.recoveryFuel}: ${recoveryFuel.title}`}><img src={recoveryFuel.image} alt={recoveryFuel.title} /><span>{c.illustrative}</span></button><div><p className="eyebrow"><HeartPulse />{c.recoveryFuel}</p><h2>{recoveryFuel.title}</h2><p>{recoveryFuelReason}. {c.fuelBody}</p><small>{recoveryFuel.locked ? c.macrosWithPro : hasRecipeMacros(recoveryFuel) ? `${recoveryFuel.calories} kcal · ${recoveryFuel.protein} g P · ${recoveryFuel.minutes} min` : c.macrosPending}</small></div><button className="recovery-fuel-action" onClick={() => void openRecipe(recoveryFuel)} aria-label={recoveryFuel.title}>{recoveryFuel.locked ? <LockKeyhole /> : <ArrowRight />}</button></section>}
        <div className="recipe-grid">{busy && !recipes.length ? <Loader2 className="spin" /> : recipes.map((recipe) => <button key={recipe.slug} onClick={() => void openRecipe(recipe)}><span className="recipe-image"><img src={recipe.image} alt={recipe.title} /><i>{recipe.locked ? <LockKeyhole /> : recipeFavorites.has(recipe.slug) ? <Star className="filled" /> : <BookOpen />}{recipe.locked ? "Pro" : String(data?.plan || "pro")}</i><em>{c.illustrative}</em></span><span><strong>{recipe.title}</strong><small>{recipe.minutes} min / {(recipe.tags || []).slice(0, 2).join(" / ")}</small><span className="recipe-macros">{recipe.locked ? <small>{c.macrosWithPro}</small> : hasRecipeMacros(recipe) ? <><b>{recipe.calories} kcal</b><b>{recipe.protein} g P</b></> : <small>{c.macrosPending}</small>}</span></span></button>)}</div>
      </>}

      {capturedImage && <AppSheet open title={foodScanResult?.dishName || scanRecoveryCopy.resultTitle} closeLabel={c.cancel} onClose={() => { setCapturedImage(""); setFoodScanResult(null); setScanDrafts([]); setError("") }} className="native-sheet food-photo-sheet"><div className="captured-food"><img src={capturedImage} alt={capturedFoodLabel(locale)} />{busy && <AiProcessingState locale={locale} />}</div>{!busy && !foodScanResult && <div className="coach-meal-retry" role="alert"><p><Info />{error || c.loadError}</p><div><button className="primary" type="button" onClick={() => void analyzeCapturedFood(capturedImage)}><RefreshCw />{scanRecoveryCopy.retry}</button><button className="secondary" type="button" onClick={() => void scanPhoto()}><Camera />{scanRecoveryCopy.retake}</button></div></div>}{foodScanResult && <><div className="scan-quality"><span>{imageQualityLabel(locale, foodScanResult.imageQuality)}</span><strong>{c.confidence}: {confidenceLabel(locale, foodScanResult.confidence, { context: "ai_estimate" })}</strong></div><MealCompositionPanel locale={locale} dishName={foodScanResult.dishName} insights={foodScanResult.compositionInsights} /><FoodReviewSheet locale={locale} drafts={scanDrafts} nutritionToday={data?.nutritionToday || { consumed: { calories: 0, protein: 0, carbs: 0, fat: 0 }, targets: { calories: 0, protein: 0, carbs: 0, fat: 0 }, remaining: { calories: 0, protein: 0, carbs: 0, fat: 0 }, generatedAt: new Date().toISOString() }} busy={busy} aiGenerated clarification={foodScanResult.clarification} onDrafts={setScanDrafts} onAnswer={(answer) => void answerClarification(answer)} onRematch={(index, name) => void rematchDraft("scan", index, name)} onSave={() => void saveFoodScan()} />{foodScanResult.warnings.map((warning) => <p className="scan-warning" key={warning}><Info />{warning}</p>)}</>}</AppSheet>}

      {mealFeedback && <AppSheet open title={scanRecoveryCopy.feedbackTitle} closeLabel={c.cancel} onClose={() => setMealFeedback(null)} className="native-sheet"><MealFeedbackPanel locale={locale} feedback={mealFeedback} onClose={() => setMealFeedback(null)} /></AppSheet>}

      {consentOpen && <AppSheet open title={scanRecoveryCopy.consentTitle} closeLabel={c.cancel} onClose={() => setConsentOpen(false)} className="native-sheet consent-sheet"><HealthConsentGate locale={locale} busy={busy} onGrant={async () => { setBusy(true); try { await setMobileHealthConsent(session, true); setConsentOpen(false); onRefresh() } finally { setBusy(false) } }} /></AppSheet>}

      {recipeDetail && <AppSheet open title={recipeDetail.title} closeLabel={c.cancel} onClose={() => setRecipeDetail(null)} className="native-sheet recipe-detail"><p className="eyebrow"><BookOpen />Kryvio {c.cookbook}</p><p>{recipeDetail.description}</p><p className="recipe-image-note"><Info />{c.illustrative}</p><div className="summary-strip"><Metric label="kcal" value={formatNumber(recipeDetail.calories, locale)} /><Metric label={c.protein} value={`${formatNumber(recipeDetail.protein, locale)} g`} /><Metric label={timeLabel(locale)} value={`${formatNumber(recipeDetail.minutes, locale)} min`} /></div><button className="quiet-toggle" onClick={() => void toggleRecipeFavorite(recipeDetail)}><Star className={recipeFavorites.has(recipeDetail.slug) ? "filled" : ""} />{recipeFavorites.has(recipeDetail.slug) ? c.removeFavorite : c.favoriteRecipe}</button><h3>{c.ingredients}</h3><div className="ingredient-list">{(recipeDetail.ingredients || []).map((item, index) => <p key={`${item.name}-${index}`}><span>{item.name}</span><strong>{formatNumber(Number(item.amount), locale)} {item.unit}</strong></p>)}</div><h3>{c.preparation}</h3><ol>{(recipeDetail.steps || []).map((step, index) => <li key={step}><span>{index + 1}</span>{step}</li>)}</ol></AppSheet>}
    </section>
  )
}

function TrainingScreen({ session, data, copy: c, locale, onRefresh }: { session: Session; data: MobileData | null; copy: Copy; locale: Locale; onRefresh: () => void }) {
  const active = data?.workouts.find((workout) => workout.status === "active" || workout.status === "paused")
  const completed = (data?.workouts || []).filter((workout) => workout.status === "completed")
  const templates = data?.templates || []
  const recommendation = templates.find((template) => template.favorite) || templates[0]
  const readiness = createReadinessView(data?.truth.readiness)
  const band = readiness.band
  const recoveryLabel = scoreRangeLabel(readiness.range)
  const [view, setView] = useState<TrainingView>("today")
  const [selected, setSelected] = useState<WorkoutSession | null>(null)
  const [editor, setEditor] = useState<TemplateEditor | null>(null)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  useNativeBackHandler(Boolean(editor), () => setEditor(null), "sheet")
  useNativeBackHandler(Boolean(selected), () => setSelected(null), "detail")
  useEffect(() => {
    setSelected((current) => current && active?.id === current.id ? active : current)
  }, [active])

  async function start(template: WorkoutTemplate) {
    if (active) { setSelected(active); return }
    setBusy(true); setError("")
    try { const workout = await startWorkout(session, template); setSelected(workout); await onRefresh() }
    catch (startError) {
      const code = (startError as Error).message
      setError(code === "active_session_exists" ? c.activeExists : code === "training_blocked_safety" ? c.trainingBlocked : code === "no_unaffected_exercises_available" ? c.noSafeExercises : c.loadError)
    }
    finally { setBusy(false) }
  }
  async function saveEditor(event: FormEvent) {
    event.preventDefault()
    if (!editor?.name.trim()) return
    if (editor.activityType === "strength" && workoutExerciseDraftErrors(editor.exercises).length) return
    const templateBase = {
      name: editor.name.trim(),
      activityType: editor.activityType,
      type: activityToWorkoutType(editor.activityType),
      durationMin: Math.max(1, Number(editor.durationMin || 45)),
      exercises: editor.activityType === "strength" ? workoutExercisesFromDrafts(editor.exercises) : [],
      favorite: editor.favorite,
    }
    setBusy(true); setError("")
    try {
      if (editor.id) {
        const existing = templates.find((template) => template.id === editor.id)
        if (existing) await saveWorkoutTemplate(session, { ...existing, ...templateBase, updatedAt: new Date().toISOString() })
      } else {
        await createWorkoutTemplate(session, templateBase)
      }
      setEditor(null)
      await onRefresh()
    } catch { setError(c.loadError) }
    finally { setBusy(false) }
  }
  async function duplicate(template: WorkoutTemplate) {
    setBusy(true); setError("")
    try {
      await createWorkoutTemplate(session, { name: `${localizedWorkoutName(template, locale)} Copy`, activityType: template.activityType, type: template.type, durationMin: template.durationMin, exercises: template.exercises.map((exercise) => ({ ...exercise, name: localizedExerciseName(exercise, locale) })), favorite: false })
      await onRefresh()
    } catch { setError(c.loadError) }
    finally { setBusy(false) }
  }
  async function toggleFavorite(template: WorkoutTemplate) {
    setBusy(true); setError("")
    try { await saveWorkoutTemplate(session, { ...template, favorite: !template.favorite, updatedAt: new Date().toISOString() }); await onRefresh() }
    catch { setError(c.loadError) }
    finally { setBusy(false) }
  }
  async function remove(template: WorkoutTemplate) {
    if (!window.confirm(c.confirmDelete)) return
    setBusy(true); setError("")
    try { await deleteWorkoutTemplate(session, template.id); await onRefresh() }
    catch { setError(c.loadError) }
    finally { setBusy(false) }
  }
  function edit(template?: WorkoutTemplate) {
    setEditor(template ? {
      id: template.id,
      name: localizedWorkoutName(template, locale),
      activityType: template.activityType || "strength",
      durationMin: template.durationMin,
      exercises: workoutDraftsFromExercises(template.exercises.map((exercise) => ({ ...exercise, name: localizedExerciseName(exercise, locale) }))),
      favorite: template.favorite,
    } : { name: "", activityType: "strength", durationMin: 45, exercises: [normalizeWorkoutExerciseDraft()], favorite: false })
  }
  if (selected) return <WorkoutSessionScreen session={session} workout={selected} exerciseMedia={data?.exerciseMedia || []} copy={c} locale={locale} onChange={setSelected} onDone={() => { setSelected(null); onRefresh() }} />

  return (
    <section className="screen">
      <TrainingProductHeader locale={locale} view={view} recommendation={(active || recommendation) ? { name: localizedWorkoutName(active || recommendation!, locale), body: active ? `${active.progress}% / ${formatTime(active.elapsedSeconds || 0)}` : `${recommendation!.durationMin} min / ${trainingGuidance(band, c)}` } : null} recoveryLabel={recoveryLabel} actionLabel={active ? c.continue : undefined} onView={setView} onStart={() => active ? setSelected(active) : recommendation ? void start(recommendation) : undefined} />

      {error && <p className="error" role="status">{error}</p>}
      {view === "today" && <div className="training-today-context"><div className="summary-strip"><Metric label={c.recovery} value={recoveryLabel} /><Metric label={c.plans} value={String(templates.length)} /><Metric label={c.history} value={String(completed.length)} /></div><p className="trust-copy"><Info />{c.explicit}</p>{!recommendation && <EmptyState icon={Dumbbell} title={c.noPlans} body={c.noPlansBody} />}</div>}

      {view === "plans" && <><button className="primary full" onClick={() => edit()} disabled={busy}><Plus />{c.createPlan}</button>{templates.length ? <div className="plan-list">{templates.map((template) => (
        <article key={template.id}><div><ActivityTypeIcon type={template.activityType} /><span><strong>{localizedWorkoutName(template, locale)}</strong><small>{activityLabel(template.activityType, c)} · {template.durationMin} min · {template.exercises.length} exercises</small></span></div><button aria-label={c.start} onClick={() => void start(template)} disabled={busy}><Play /></button><div className="plan-actions"><button aria-label={c.favorite} onClick={() => void toggleFavorite(template)}><Star className={template.favorite ? "filled" : ""} /></button><button aria-label={c.editPlan} onClick={() => edit(template)}><Edit3 /></button><button aria-label={c.duplicate} onClick={() => void duplicate(template)}><Copy /></button><button aria-label={c.delete} onClick={() => void remove(template)}><Trash2 /></button></div></article>
      ))}</div> : <EmptyState icon={Dumbbell} title={c.noPlans} body={c.noPlansBody} />}</>}
      {view === "history" && (completed.length ? <div className="history-list">{completed.slice(0, 12).map((workout) => (
        <div className="history-row" key={workout.id}><CalendarDays /><span><strong>{localizedWorkoutName(workout, locale)}</strong><small>{new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(new Date(workout.endedAt || workout.createdAt))}</small></span><strong>{Math.round((workout.elapsedSeconds || 0) / 60)} min</strong></div>
      ))}</div> : <EmptyState icon={History} title={c.noHistory} body={c.noHistoryBody} />)}
      {editor && <AppSheet open title={editor.id ? c.editPlan : c.createPlan} closeLabel={c.cancel} onClose={() => setEditor(null)} className="native-sheet plan-editor-sheet"><form className="plan-editor" onSubmit={saveEditor}><label><span>{c.planName}</span><input value={editor.name} onChange={(event) => setEditor({ ...editor, name: event.target.value })} required /></label><label><span>{c.activity}</span><select value={editor.activityType} onChange={(event) => setEditor({ ...editor, activityType: event.target.value as ActivityType })}>{(["strength", "run", "ride", "mobility", "cardio"] as ActivityType[]).map((type) => <option key={type} value={type}>{activityLabel(type, c)}</option>)}</select></label><label><span>{c.minutes}</span><input type="number" min={1} max={1440} value={editor.durationMin} onChange={(event) => setEditor({ ...editor, durationMin: Number(event.target.value) })} /></label>{editor.activityType === "strength" && <WorkoutPlanBuilder locale={locale} value={editor.exercises} onChange={(exercises) => setEditor({ ...editor, exercises })} disabled={busy} />}<button type="button" className="quiet-toggle" onClick={() => setEditor({ ...editor, favorite: !editor.favorite })}><Star className={editor.favorite ? "filled" : ""} />{c.favorite}</button><button className="primary full" disabled={busy || (editor.activityType === "strength" && workoutExerciseDraftErrors(editor.exercises).length > 0)}><Check />{c.savePlan}</button></form></AppSheet>}
    </section>
  )
}

function WorkoutSessionScreen({ session, workout, exerciseMedia, copy: c, locale, onChange, onDone }: { session: Session; workout: WorkoutSession; exerciseMedia: ExerciseMedia[]; copy: Copy; locale: Locale; onChange: (workout: WorkoutSession) => void; onDone: () => void }) {
  const [current, setCurrent] = useState(workout)
  const [elapsed, setElapsed] = useState(workout.elapsedSeconds || 0)
  const currentRef = useRef(workout)
  const elapsedRef = useRef(workout.elapsedSeconds || 0)
  const persistedElapsedRef = useRef(workout.elapsedSeconds || 0)
  const autosaveInFlightRef = useRef(false)
  const cardio = Boolean(current.activityType && current.activityType !== "strength")
  useEffect(() => {
    const nextElapsed = workout.elapsedSeconds || 0
    setCurrent(workout)
    setElapsed(nextElapsed)
    currentRef.current = workout
    elapsedRef.current = nextElapsed
    persistedElapsedRef.current = nextElapsed
  }, [workout])
  useEffect(() => { currentRef.current = current }, [current])
  useEffect(() => { elapsedRef.current = elapsed }, [elapsed])
  useEffect(() => { if (current.status === "paused") return; const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000); return () => window.clearInterval(timer) }, [current.status])
  useEffect(() => {
    if (current.status !== "active") return
    const timer = window.setInterval(() => {
      const elapsedSeconds = elapsedRef.current
      if (autosaveInFlightRef.current || !shouldAutosaveWorkout(currentRef.current.status, elapsedSeconds, persistedElapsedRef.current)) return
      const snapshot = workoutAutosaveSnapshot(currentRef.current, elapsedSeconds)
      autosaveInFlightRef.current = true
      void updateWorkout(session, snapshot)
        .then(() => { persistedElapsedRef.current = Math.max(persistedElapsedRef.current, elapsedSeconds) })
        .catch(() => undefined)
        .finally(() => { autosaveInFlightRef.current = false })
    }, 10_000)
    return () => window.clearInterval(timer)
  }, [current.id, current.status, session])
  async function persist(next: WorkoutSession) {
    const payload = workoutAutosaveSnapshot(next, elapsed)
    setCurrent(payload); onChange(payload)
    const result = await updateWorkout(session, payload)
    persistedElapsedRef.current = Math.max(persistedElapsedRef.current, payload.elapsedSeconds || 0)
    if (result && "workout" in result && result.workout) { setCurrent(result.workout); onChange(result.workout) }
  }
  function updateSet(exerciseIndex: number, setIndex: number, patch: Record<string, number | boolean>) {
    setCurrent((value) => ({ ...value, exercises: value.exercises.map((exercise, exIndex) => exIndex !== exerciseIndex ? exercise : { ...exercise, sets: exercise.sets.map((set, sIndex) => sIndex === setIndex ? { ...set, ...patch } : set) }) }))
  }
  async function toggleSet(exerciseIndex: number, setIndex: number) {
    const exercises = current.exercises.map((exercise, exIndex) => exIndex !== exerciseIndex ? exercise : { ...exercise, sets: exercise.sets.map((set, sIndex) => sIndex === setIndex ? { ...set, done: !set.done } : set) })
    const total = exercises.flatMap((exercise) => exercise.sets).length
    const done = exercises.flatMap((exercise) => exercise.sets).filter((set) => set.done).length
    await persist({ ...current, exercises, progress: total ? Math.round(done / total * 100) : 0, elapsedSeconds: elapsed })
  }
  async function addSet(exerciseIndex: number) {
    const exercises = current.exercises.map((exercise, exIndex) => exIndex !== exerciseIndex ? exercise : { ...exercise, sets: [...exercise.sets, { id: `set-${crypto.randomUUID()}`, weight: exercise.sets.at(-1)?.weight || 0, reps: exercise.sets.at(-1)?.reps || 8, rpe: 7, done: false }] })
    await persist({ ...current, exercises })
  }
  async function pauseResume() { await persist({ ...current, status: current.status === "paused" ? "active" : "paused", pausedAt: current.status === "paused" ? undefined : new Date().toISOString(), elapsedSeconds: elapsed }) }
  async function finish() { await persist({ ...current, status: "completed", completed: true, progress: 100, elapsedSeconds: elapsed, endedAt: new Date().toISOString(), metrics: { ...(current.metrics || {}), durationSeconds: elapsed } }); onDone() }
  function setMetric(key: string, value: number) { setCurrent((next) => ({ ...next, metrics: { ...(next.metrics || { durationSeconds: elapsed }), [key]: value, durationSeconds: elapsed } })) }
  return <section className="screen session-screen">
    <p className="eyebrow"><ActivityTypeIcon type={current.activityType || "strength"} />{c.focusedSession}</p>
    <div className="session-heading"><div><h1>{localizedWorkoutName(current, locale)}</h1><p>{new Intl.DateTimeFormat(locale, { weekday: "long", hour: "2-digit", minute: "2-digit" }).format(new Date())}</p></div><strong>{formatTime(elapsed)}</strong></div>
    <div className="session-progress"><span style={{ width: `${current.progress}%` }} /></div>
    {!cardio && current.exercises.length ? <div className="exercise-list editable">{current.exercises.map((exercise, exerciseIndex) => <article key={exercise.id}><div className="exercise-heading"><span>{exerciseIndex + 1}</span><h2>{localizedExerciseName(exercise, locale)}</h2></div>{mediaForExercise(exerciseMedia, exercise.name) && <ExerciseMediaGuide media={mediaForExercise(exerciseMedia, exercise.name)!} locale={locale} />}{exercise.sets.map((set, setIndex) => <div key={set.id} className={`set-row ${set.done ? "done" : ""}`}><span>{setIndex + 1}</span><label><small>{c.weight}</small><input type="number" value={set.weight} onChange={(event) => updateSet(exerciseIndex, setIndex, { weight: Number(event.target.value) })} onBlur={() => void persist(current)} /></label><label><small>{c.reps}</small><input type="number" value={set.reps} onChange={(event) => updateSet(exerciseIndex, setIndex, { reps: Number(event.target.value) })} onBlur={() => void persist(current)} /></label><label><small>{c.rpe}</small><select value={set.rpe} onChange={(event) => updateSet(exerciseIndex, setIndex, { rpe: Number(event.target.value) })} onBlur={() => void persist(current)}>{[6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((value) => <option key={value}>{value}</option>)}</select></label><button onClick={() => void toggleSet(exerciseIndex, setIndex)}>{set.done ? <Check /> : <Dumbbell />}</button></div>)}<button className="quiet-action" onClick={() => void addSet(exerciseIndex)}><Plus />{c.addSet}</button></article>)}</div> : <div className="cardio-live editor"><Timer /><strong>{Math.round(elapsed / 60)}</strong><span>{c.minutes}</span><div className="cardio-grid"><label><span>{c.distance}</span><input type="number" step="0.1" value={Number(current.metrics?.distanceKm || 0)} onChange={(event) => setMetric("distanceKm", Number(event.target.value))} /></label><label><span>{c.avgHeartRate}</span><input type="number" value={Number(current.metrics?.averageHeartRate || 0)} onChange={(event) => setMetric("averageHeartRate", Number(event.target.value))} /></label><label><span>{c.caloriesActive}</span><input type="number" value={Number(current.metrics?.calories || 0)} onChange={(event) => setMetric("calories", Number(event.target.value))} /></label><label><span>{c.rpe}</span><input type="range" min="1" max="10" value={Number(current.metrics?.perceivedExertion || 6)} onChange={(event) => setMetric("perceivedExertion", Number(event.target.value))} /></label></div></div>}
    <div className="session-actions"><button className="secondary" onClick={() => void pauseResume()}>{current.status === "paused" ? <Play /> : <Pause />}{current.status === "paused" ? c.continue : c.pause}</button><button className="primary" onClick={() => void finish()}><Check />{c.finish}</button></div>
  </section>
}
function CoachScreen({ session, data, copy: c, locale, onNavigate, onRefresh }: { session: Session; data: MobileData | null; copy: Copy; locale: Locale; onNavigate: (route: string) => void; onRefresh: () => void }) {
  const foundation = getFoundationCopy(locale)
  const mealCopy = {
    de: { photo: "Mahlzeit mit Coach prüfen", analyzing: "Sichtbare Lebensmittel werden geprüft", confirm: "Bestätigen und speichern", retry: "Erneut analysieren", retake: "Neues Foto", private: "Kryvio speichert das Foto nicht. Es wird einmalig ohne Metadaten an den AI-Dienst übertragen.", ingredients: "Erkannte Lebensmittel", reference: "Nährwertabdeckung", error: "Die Mahlzeit konnte nicht sicher analysiert werden.", actionError: "Die Aktion konnte nicht sicher bestätigt werden.", meal: "Mahlzeit", fit: "Passung zum Tagesziel", accept: "Vorschlag übernehmen", dismiss: "Vorschlag verwerfen", photoAlt: "Aufgenommenes Mahlzeitenfoto", breakfast: "Frühstück", lunch: "Mittagessen", dinner: "Abendessen", snacks: "Snacks", sourceTitle: "Coach-Foto", sourceBody: "Nimm die gesamte Mahlzeit auf oder wähle ein vorhandenes Bild.", camera: "Foto aufnehmen", gallery: "Galerie öffnen", protein: "Protein", carbs: "Kohlenhydrate", fat: "Fett", matchRequired: "Nährwertquelle erforderlich", reviewChanged: "Mengen oder Lebensmittel wurden geändert. Der finale Score wird beim Speichern neu berechnet." },
    en: { photo: "Review meal with Coach", analyzing: "Checking visible foods", confirm: "Confirm and save", retry: "Analyze again", retake: "New photo", private: "Kryvio does not store the photo. It is sent once without metadata to the AI service.", ingredients: "Detected foods", reference: "Nutrition coverage", error: "The meal could not be analyzed safely.", actionError: "The action could not be confirmed securely.", meal: "Meal", fit: "Fit for today's target", accept: "Apply suggestion", dismiss: "Dismiss suggestion", photoAlt: "Captured meal photo", breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner", snacks: "Snacks", sourceTitle: "Coach photo", sourceBody: "Capture the full meal or choose an existing image.", camera: "Take photo", gallery: "Open gallery", protein: "Protein", carbs: "Carbohydrates", fat: "Fat", matchRequired: "Nutrition source required", reviewChanged: "Amounts or foods changed. The final score is recalculated when you save." },
    tr: { photo: "Öğünü Koç ile incele", analyzing: "Görünen yiyecekler inceleniyor", confirm: "Onayla ve kaydet", retry: "Yeniden analiz et", retake: "Yeni fotoğraf", private: "Kryvio fotoğrafı saklamaz. Meta veriler kaldırılarak AI hizmetine bir kez gönderilir.", ingredients: "Algılanan yiyecekler", reference: "Besin verisi kapsamı", error: "Öğün güvenli biçimde analiz edilemedi.", actionError: "Eylem güvenli şekilde onaylanamadı.", meal: "Öğün", fit: "Günlük hedefe uyum", accept: "Öneriyi uygula", dismiss: "Öneriyi reddet", photoAlt: "Çekilen öğün fotoğrafı", breakfast: "Kahvaltı", lunch: "Öğle yemeği", dinner: "Akşam yemeği", snacks: "Atıştırmalıklar", sourceTitle: "Koç fotoğrafı", sourceBody: "Öğünün tamamını çek veya galeriden bir görsel seç.", camera: "Fotoğraf çek", gallery: "Galeriyi aç", protein: "Protein", carbs: "Karbonhidrat", fat: "Yağ", matchRequired: "Besin kaynağı gerekli", reviewChanged: "Miktarlar veya yiyecekler değişti. Son puan kaydederken yeniden hesaplanır." },
  }[locale]
  const [message, setMessage] = useState("")
  const [response, setResponse] = useState<{ output: string; basis: string[]; confidence: number; safety: { disposition: "clear" | "stop"; trainingAllowed: boolean }; actions: Array<{ proposalId: string; title: string; summary: string; route: string; requiresConfirmation: true }> } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [capturedImage, setCapturedImage] = useState("")
  const [mealReview, setMealReview] = useState<MealCoachReview | null>(null)
  const [mealType, setMealType] = useState<MealType>("Mittagessen")
  const [photoSourceOpen, setPhotoSourceOpen] = useState(false)
  const coachLayerOpen = photoSourceOpen || Boolean(capturedImage)
  useNativeBackHandler(coachLayerOpen, () => {
    if (photoSourceOpen) {
      setPhotoSourceOpen(false)
      return
    }
    setCapturedImage("")
    setMealReview(null)
    setError("")
  }, photoSourceOpen ? "picker" : "fullscreen")
  const prompts = [c.promptRecovery, c.promptFood, c.promptTraining]
  const coachRecommendation = data?.truth.recommendation ? recommendationPresentation(locale, data.truth.recommendation) : null
  const decisionTitle = coachRecommendation?.title || decisionLabel(String(data?.decision?.action_label_key || data?.decision?.action || "recovery"), c)
  const decisionReason = coachRecommendation?.summary || (Array.isArray(data?.decision?.reasons) ? localizedReason(data.decision.reasons[0], locale, c) : "")
  const readiness = createReadinessView(data?.truth.readiness)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!message.trim() || busy) return
    setBusy(true)
    setError("")
    try { setResponse(await askCoach(session, message, locale)) }
    catch (requestError) { setError(aiFailureMessage(requestError, locale, c.loadError)) }
    finally { setBusy(false) }
  }

  async function captureMeal(source?: "camera" | "gallery") {
    if (busy) return
    if (!source) { setPhotoSourceOpen(true); return }
    setPhotoSourceOpen(false)
    setError("")
    setMealReview(null)
    try {
      const photo = await platformCapabilities.camera.captureFood(source)
      setCapturedImage(photo.dataUrl)
      await analyzeCapturedMeal(photo.dataUrl)
    } catch (requestError) {
      if (requestError instanceof Error && requestError.message === "camera_cancelled") return
      setError(cameraFailureMessage(requestError, locale) || aiFailureMessage(requestError, locale, mealCopy.error))
    }
  }

  async function analyzeCapturedMeal(image: string) {
    if (!image || busy) return
    setBusy(true)
    setError("")
    setMealReview(null)
    try {
      const review = await reviewMealWithCoach(session, image, locale, mealType)
      setMealReview(review)
      setMealType(review.mealType)
    } catch (requestError) {
      setError(aiFailureMessage(requestError, locale, mealCopy.error))
    } finally {
      setBusy(false)
    }
  }

  function updateMealItem(index: number, key: "name" | "estimatedGrams", value: string | number) {
    setMealReview((current) => current ? {
      ...current,
      items: current.items.map((item, itemIndex) => itemIndex === index ? updateCoachMealItem(item, { [key]: value }) : item),
      score: null,
      scoreRange: null,
      headline: mealCopy.reviewChanged,
      reasons: [],
    } : current)
  }

  async function answerMealClarification(answer: string) {
    if (!mealReview?.clarification || busy) return
    setBusy(true)
    setError("")
    try { setMealReview(await reconcileMealCoachReview(session, mealReview, locale, mealType, answer)) }
    catch { setError(mealCopy.error) }
    finally { setBusy(false) }
  }

  async function confirmMeal() {
    if (!mealReview || busy) return
    setBusy(true)
    setError("")
    try {
      await confirmMealCoachReview(session, mealReview, mealType)
      setCapturedImage("")
      setMealReview(null)
      onRefresh()
      onNavigate("/nutrition")
    } catch { setError(mealCopy.error) }
    finally { setBusy(false) }
  }

  async function resolveAction(action: { proposalId: string; route: string }, status: "accepted" | "dismissed") {
    if (busy) return
    setBusy(true)
    setError("")
    try {
      await resolveCoachAction(session, action.proposalId, status)
      setResponse((current) => current ? { ...current, actions: current.actions.filter((item) => item.proposalId !== action.proposalId) } : current)
      onRefresh()
      if (status === "accepted") onNavigate(action.route)
    } catch { setError(mealCopy.actionError) }
    finally { setBusy(false) }
  }

  const mealScore = mealReview?.scoreRange ? `${formatNumber(mealReview.scoreRange.low, locale)}–${formatNumber(mealReview.scoreRange.high, locale)}/10` : mealReview?.score !== null && mealReview?.score !== undefined ? `${formatNumber(mealReview.score, locale, { maximumFractionDigits: 1 })}/10` : "–"
  if (!data?.healthConsent.granted) return <section className="screen"><CoachProductHeader locale={locale} mealCount={data?.meals.length || 0} recoveryLabel="-" /><HealthConsentGate locale={locale} busy={busy} compact onGrant={async () => { setBusy(true); try { await setMobileHealthConsent(session, true); onRefresh() } finally { setBusy(false) } }} /></section>
  return <section className="screen">
    <CoachProductHeader locale={locale} mealCount={data?.meals.length || 0} recoveryLabel={scoreRangeLabel(readiness.range)}>
      {data?.decision && <button className="coach-daily-focus" type="button" onClick={() => onNavigate(String(data?.decision?.route || "/dashboard"))}><span><small>{foundation.common.coachNextStep}</small><strong>{decisionTitle}</strong>{decisionReason && <p>{decisionReason}</p>}</span><ArrowRight /></button>}
    </CoachProductHeader>
    <button className="coach-meal-action" onClick={() => void captureMeal()} disabled={busy}><span><Camera /><strong>{mealCopy.photo}</strong><small>{mealCopy.private}</small></span><ChevronRight /></button>
    {response && <div className={`coach-response ${response.safety.disposition === "stop" ? "coach-response-stop" : ""}`}><div className="confidence">{c.confidence}: {confidenceLabel(locale, response.confidence, { context: "ai_estimate" })}</div><p>{response.output}</p><div className="coach-basis"><small>{foundation.common.dataBasis}</small>{response.basis.map((item) => <span key={item}>{item}</span>)}</div><AiSafetyNotice locale={locale} compact />{response.actions.map((action) => <div className="coach-proposal" key={action.proposalId}><span><strong>{action.title}</strong><small>{action.summary}</small></span><div><button aria-label={mealCopy.accept} title={mealCopy.accept} disabled={busy} onClick={() => void resolveAction(action, "accepted")}><Check /></button><button aria-label={mealCopy.dismiss} title={mealCopy.dismiss} disabled={busy} onClick={() => void resolveAction(action, "dismissed")}><X /></button></div></div>)}</div>}
    <div className="section-heading spaced"><span>{c.quickQuestions}</span></div>
    <div className="prompt-list">{prompts.map((prompt) => <button key={prompt} onClick={() => setMessage(prompt)}><MessageCircle /><span>{prompt}</span><ChevronRight /></button>)}</div>
    <form className="coach-form" onSubmit={submit}><textarea value={message} onChange={(event) => setMessage(event.target.value)} placeholder={c.ask} /><button className="primary" disabled={busy || !message.trim()}>{busy ? <Loader2 className="spin" /> : <Bot />}{c.send}</button></form>
    {busy && !capturedImage && <AiProcessingState locale={locale} />}
    <p className="trust-copy"><ShieldCheck />{c.coachPrivacy}</p>
    {error && <p className="inline-status error" role="alert"><Info />{error}</p>}
    {photoSourceOpen && <PhotoSourceSheet title={mealCopy.sourceTitle} body={mealCopy.sourceBody} cameraLabel={mealCopy.camera} galleryLabel={mealCopy.gallery} closeLabel={c.cancel} onClose={() => setPhotoSourceOpen(false)} onSelect={(source) => void captureMeal(source)} />}
    {capturedImage && <AppSheet open title={mealReview?.dishName || mealCopy.photo} closeLabel={c.cancel} onClose={() => { setCapturedImage(""); setMealReview(null); setError("") }} className="native-sheet coach-meal-sheet"><div className="captured-food"><img src={capturedImage} alt={mealCopy.photoAlt} />{busy && <AiProcessingState locale={locale} />}</div>{!busy && !mealReview && <div className="coach-meal-retry" role="alert"><p><Info />{error || mealCopy.error}</p><div><button className="primary" type="button" onClick={() => void analyzeCapturedMeal(capturedImage)}><RefreshCw />{mealCopy.retry}</button><button className="secondary" type="button" onClick={() => void captureMeal()}><Camera />{mealCopy.retake}</button></div></div>}{mealReview && <><MealCompositionPanel locale={locale} dishName={mealReview.dishName} insights={mealReview.compositionInsights || []} /><div className="coach-score"><div><small>{mealCopy.fit}</small><strong>{mealScore}</strong></div><span>{mealCopy.reference}<b>{formatNumber(mealReview.referenceCoverage * 100, locale, { maximumFractionDigits: 0 })}%</b></span></div><p className="coach-meal-headline">{mealReview.headline}</p><div className="coach-meal-reasons">{mealReview.reasons.slice(0, 3).map((reason) => <p key={reason}>{reason}</p>)}</div><AiSafetyNotice locale={locale} compact />{mealReview.clarification && <FoodClarificationControl locale={locale} clarification={mealReview.clarification} busy={busy} onAnswer={(answer) => void answerMealClarification(answer)} />}<div className="section-heading spaced"><span>{mealCopy.ingredients}</span></div><div className="coach-meal-items">{mealReview.items.map((item, index) => <div key={`${item.name}-${index}`}><FoodVisualThumb visual={item.visual || item.reference?.visual} name={item.name} locale={locale} /><input value={item.name} onChange={(event) => updateMealItem(index, "name", event.target.value)} /><label><input type="number" min="1" max="3000" value={Math.round(item.estimatedGrams)} onChange={(event) => updateMealItem(index, "estimatedGrams", Number(event.target.value))} /><span>g</span></label><CoachMealItemMacros item={item} locale={locale} copy={mealCopy} /></div>)}</div><label className="coach-meal-type"><span>{mealCopy.meal}</span><select value={mealType} onChange={(event) => setMealType(event.target.value as MealType)}><option value="Frühstück">{mealCopy.breakfast}</option><option value="Mittagessen">{mealCopy.lunch}</option><option value="Abendessen">{mealCopy.dinner}</option><option value="Snacks">{mealCopy.snacks}</option></select></label><button className="primary full" disabled={busy || Boolean(mealReview.clarification) || mealReview.items.some((item) => !item.name.trim() || item.estimatedGrams <= 0)} onClick={() => void confirmMeal()}>{busy ? <Loader2 className="spin" /> : <Check />}{mealCopy.confirm}</button></>}</AppSheet>}
  </section>
}

function updateCoachMealItem(item: FoodScanItemV2, patch: Partial<FoodScanItemV2>) {
  const nameChanged = typeof patch.name === "string" && normalizeFoodLabel(patch.name) !== normalizeFoodLabel(item.name)
  const next = nameChanged
    ? { ...item, ...patch, reference: undefined, referenceToken: undefined, calories: 0, protein: 0, carbs: 0, fat: 0 }
    : { ...item, ...patch }
  const totals = scaleFoodScanReference(next.reference, Number(next.estimatedGrams))
  return totals ? { ...next, calories: totals.calories, protein: totals.protein, carbs: totals.carbs, fat: totals.fat } : next
}

function CoachMealItemMacros({ item, locale, copy: c }: { item: FoodScanItemV2; locale: Locale; copy: { protein: string; carbs: string; fat: string; matchRequired: string } }) {
  const totals = scaleFoodScanReference(item.reference, item.estimatedGrams)
  if (!totals) return <small className="coach-item-macros missing">{c.matchRequired}</small>
  return <small className="coach-item-macros">{formatNumber(totals.calories, locale)} kcal · {formatNumber(totals.protein, locale)} g {c.protein} · {formatNumber(totals.carbs, locale)} g {c.carbs} · {formatNumber(totals.fat, locale)} g {c.fat}</small>
}

function normalizeFoodLabel(value: string) {
  return value.trim().toLocaleLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim()
}

function PhotoSourceSheet({ title, body, cameraLabel, galleryLabel, closeLabel, onClose, onSelect }: { title: string; body: string; cameraLabel: string; galleryLabel: string; closeLabel: string; onClose: () => void; onSelect: (source: "camera" | "gallery") => void }) {
  return <AppSheet open title={title} description={body} closeLabel={closeLabel} onClose={onClose}><div><CompactAction icon={<Camera />} label={cameraLabel} onClick={() => onSelect("camera")} /><CompactAction icon={<ImageIcon />} label={galleryLabel} onClick={() => onSelect("gallery")} /></div></AppSheet>
}

function useNativeBackHandler(active: boolean, onBack: () => void, layer: NativeBackLayer = "sheet") {
  const handlerRef = useRef(onBack)
  handlerRef.current = onBack

  useEffect(() => {
    if (!active || !Capacitor.isNativePlatform()) return
    return nativeBackDispatcher.register(layer, () => handlerRef.current())
  }, [active, layer])
}

function MoreScreen({ session, data, copy: c, locale, healthRead, lastSync, message, syncing, pendingOperations, onSync, onConnect, onRefresh, onLogout }: { session: Session; data: MobileData | null; copy: Copy; locale: Locale; healthRead: NativeHealthReadState; lastSync: string; message: string; syncing: boolean; pendingOperations: number; onSync: () => void; onConnect: () => void; onRefresh: () => void; onLogout: () => void }) {
  const foundation = getFoundationCopy(locale)
  const [consentBusy, setConsentBusy] = useState(false)
  const permission = data?.device?.permission_status || {}
  const entries = Object.entries(permission)
  const granted = entries.filter(([, value]) => value === "granted").length
  const permissionState = entries.length ? granted === entries.length ? "granted" : granted ? "partial" : "denied" : "not_requested"
  const connected = data?.device?.status === "connected" || granted > 0
  const syncOrRequestPermissions = permissionState === "granted" ? onSync : onConnect
  const provider = Capacitor.getPlatform() === "ios" ? "Apple Health" : "Health Connect"
  const reading = healthRead.phase === "checking" || healthRead.phase === "requesting" || healthRead.phase === "reading" || healthRead.phase === "syncing"
  const readBlocked = Boolean(healthRead.errorCode) || healthRead.phase === "empty" || healthRead.phase === "denied" || healthRead.phase === "unavailable" || healthRead.phase === "error"
  const syncStatus = createSyncStatus({
    phase: syncing || reading ? "syncing" : message === c.offline ? "offline" : healthRead.phase === "current" ? "current" : readBlocked ? "blocked" : connected ? "current" : entries.length ? "blocked" : "idle",
    source: provider,
    permission: permissionState as "not_requested" | "partial" | "granted" | "denied",
    lastSyncedAt: healthRead.updatedAt || lastSync || undefined,
    pendingOperations,
    errorCode: healthSyncErrorCode(healthRead.errorCode),
  })
  if (!data?.healthConsent.granted) return <section className="screen"><DevicesProductHeader locale={locale} status={{ ...syncStatus, phase: "blocked", errorCode: "permission_required" }} onSync={() => undefined} /><HealthConsentGate locale={locale} busy={consentBusy} compact onGrant={async () => { setConsentBusy(true); try { await setMobileHealthConsent(session, true); onRefresh() } finally { setConsentBusy(false) } }} /><button className="account-action" onClick={onLogout}><LogOut />{c.logout}</button></section>
  if (!data.wearableConsent.granted) return <section className="screen"><DevicesProductHeader locale={locale} status={{ ...syncStatus, phase: "blocked", errorCode: "permission_required" }} onSync={() => undefined} /><WearableConsentGate locale={locale} busy={consentBusy} compact onGrant={async () => { setConsentBusy(true); try { await setMobileWearableConsent(session, true); onRefresh() } finally { setConsentBusy(false) } }} /><button className="account-action" onClick={onLogout}><LogOut />{c.logout}</button></section>
  return <section className="screen">
    <DevicesProductHeader locale={locale} status={syncStatus} onSync={syncOrRequestPermissions} />
    {message && <p className="inline-status" role="status">{message === c.offline ? <CloudOff /> : message === c.denied || message === c.unavailable ? <Info /> : <Check />}{message}</p>}
    <div className="section-heading spaced"><span>{c.signals}</span><small>{granted}/{Math.max(entries.length, 6)}</small></div>
    <div className="signal-list">{healthSignalRows(c, locale).map(({ key, label, icon: Icon }) => {
      const presentation = healthDiagnosticPresentation(healthRead.snapshot?.diagnostics[key], permission[key], locale)
      return <div key={key} className={`signal-${presentation.tone}`}><Icon /><span>{label}</span><span className="signal-read-state"><strong>{presentation.label}</strong>{presentation.detail && <small>{presentation.detail}</small>}</span></div>
    })}</div>
    <div className="privacy-panel"><ShieldCheck /><div><strong>{c.dataHandling}</strong><p>{c.privacy}</p><span>{c.dailySummaries}</span></div></div>
    <div className="shared-sync-center"><SyncCenter status={syncStatus} title={foundation.common.sync.title} labels={{ current: c.synced, syncing: c.syncing, offline: c.offline, blocked: c.denied, never: c.notRequested, pending: foundation.common.sync.queue, source: foundation.common.sync.source, permission: foundation.common.sync.permission, syncNow: c.sync, permissionValues: { granted: foundation.common.sync.granted, partial: foundation.common.sync.partial, denied: foundation.common.sync.denied, not_requested: foundation.common.sync.notRequested } }} onSync={syncOrRequestPermissions} /></div>
    <button className="account-action" onClick={onLogout}><LogOut />{c.logout}</button>
  </section>
}

function MobileMfaGate({ locale, onDone, onLogout }: { locale: Locale; onDone: (session: Session) => Promise<void>; onLogout: () => void }) {
  const c = {
    de: { title: "Owner-Zugang schützen", body: "Scanne den QR-Code mit deiner Authenticator-App und bestätige den sechsstelligen Code.", existing: "Gib den aktuellen Code aus deiner Authenticator-App ein.", code: "6-stelliger Code", action: "Sicher bestätigen", loadingData: "Verifiziert. Kryvio lädt deine Daten.", loadError: "Verifiziert, aber deine Daten konnten nicht geladen werden. Du brauchst keinen neuen Code.", error: "Der Code konnte nicht bestätigt werden.", timeout: "Die Verbindung hat zu lange gedauert. Versuche es erneut.", retry: "Daten erneut laden", logout: "Anderes Konto" },
    en: { title: "Protect owner access", body: "Scan the QR code with your authenticator app and verify the six-digit code.", existing: "Enter the current code from your authenticator app.", code: "6-digit code", action: "Verify securely", loadingData: "Verified. Kryvio is loading your data.", loadError: "Verified, but your data could not be loaded. You do not need another code.", error: "The code could not be verified.", timeout: "The connection took too long. Try again.", retry: "Load data again", logout: "Another account" },
    tr: { title: "Owner erişimini koru", body: "QR kodunu authenticator uygulamanla tara ve altı haneli kodu doğrula.", existing: "Authenticator uygulamandaki güncel kodu gir.", code: "6 haneli kod", action: "Güvenli doğrula", loadingData: "Doğrulandı. Kryvio verilerini yüklüyor.", loadError: "Doğrulandı, ancak verilerin yüklenemedi. Yeni bir kod gerekmiyor.", error: "Kod doğrulanamadı.", timeout: "Bağlantı çok uzun sürdü. Tekrar dene.", retry: "Verileri yeniden yükle", logout: "Başka hesap" },
  }[locale]
  const [setup, setSetup] = useState<{ factorId: string; qr?: string; secret?: string } | null>(null)
  const [busy, setBusy] = useState(true)
  const [operation, setOperation] = useState<AuthOperationState>("checking")
  const [error, setError] = useState("")
  const onDoneRef = useRef(onDone)
  onDoneRef.current = onDone

  const loadMfa = useCallback(async () => {
    if (!supabase) return
    setBusy(true)
    setOperation("checking")
    setError("")
    try {
      const assurance = await withOperationDeadline(supabase.auth.mfa.getAuthenticatorAssuranceLevel())
      if (assurance.error) throw assurance.error
      if (assurance.data.currentLevel === "aal2") {
        const current = await withOperationDeadline(supabase.auth.getSession())
        if (current.error || !current.data.session) throw current.error || new Error("missing_session")
        setOperation("loading_data")
        await onDoneRef.current(current.data.session)
        return
      }
      const factors = await withOperationDeadline(supabase.auth.mfa.listFactors())
      if (factors.error) throw factors.error
      const verified = factors.data.totp[0]
      if (verified) { setSetup({ factorId: verified.id }); setOperation("idle"); setBusy(false); return }
      for (const factor of factors.data.all.filter((item) => item.factor_type === "totp" && item.status === "unverified")) await withOperationDeadline(supabase.auth.mfa.unenroll({ factorId: factor.id }))
      const enrollment = await withOperationDeadline(supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "Kryvio Owner" }))
      if (enrollment.error) throw enrollment.error
      setSetup({ factorId: enrollment.data.id, qr: enrollment.data.totp.qr_code, secret: enrollment.data.totp.secret })
      setOperation("idle")
      setBusy(false)
    } catch (value) {
      const dataFailure = isMobileBootstrapError(value)
      setOperation(dataFailure ? "data_error" : "error")
      setError(dataFailure ? c.loadError : isOperationTimeout(value) ? c.timeout : c.error)
      setBusy(false)
    }
  }, [c.error, c.loadError, c.timeout])

  useEffect(() => {
    void loadMfa()
  }, [loadMfa])

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || !setup) return
    const code = String(new FormData(event.currentTarget).get("code") || "").replace(/\D/g, "")
    if (!/^\d{6}$/.test(code)) { setError(c.error); return }
    setBusy(true); setError("")
    setOperation("verifying")
    try {
      const verification = await withOperationDeadline(supabase.auth.mfa.challengeAndVerify({ factorId: setup.factorId, code }))
      if (verification.error) throw verification.error
      const verifiedSession = sessionFromMfaVerification(verification.data) as Session
      setOperation("loading_data")
      await onDone(verifiedSession)
    } catch (value) {
      const dataFailure = isMobileBootstrapError(value)
      setOperation(dataFailure ? "data_error" : "error")
      setError(dataFailure ? c.loadError : isOperationTimeout(value) ? c.timeout : c.error)
      setBusy(false)
    }
  }

  return <main className="auth mfa-auth">
    <TitaniumLogo />
    <p className="eyebrow"><ShieldCheck />Kryvio Secure Access</p>
    <h1>{c.title}</h1>
    {operation === "loading_data" ? <p className="auth-notice"><Loader2 className="spin" />{c.loadingData}</p>
      : operation === "data_error" ? <div className="auth-data-error"><CloudOff /><p className="error" role="alert">{error}</p><button type="button" className="primary" onClick={() => void loadMfa()}><RefreshCw />{c.retry}</button></div>
      : busy && !setup ? <Loader2 className="spin" />
      : setup && <form onSubmit={verify}>{setup.qr ? <><div className="mfa-qr"><img src={setup.qr} alt="TOTP QR" /></div><p className="auth-copy">{c.body}</p>{setup.secret && <code className="mfa-secret">{setup.secret}</code>}</> : <p className="auth-copy">{c.existing}</p>}<label>{c.code}<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} required /></label>{error && <p className="error" role="alert">{error}</p>}<button className="primary" disabled={busy}>{busy ? <Loader2 className="spin" /> : <KeyRound />}{c.action}</button>{operation === "error" && <button type="button" className="secondary" onClick={() => void loadMfa()}>{c.retry}</button>}</form>}
    <button className="recovery-link" onClick={onLogout}><LogOut />{c.logout}</button>
  </main>
}

function Login({ locale, externalError = "" }: { locale: Locale; externalError?: string }) {
  const c = copy[locale]
  const authCopy = getFoundationCopy(locale).common.auth
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [busy, setBusy] = useState(false)
  const [mode, setMode] = useState<"login" | "register" | "recovery">("login")
  const [showPassword, setShowPassword] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("")
    try {
      const data = new FormData(event.currentTarget)
      const email = String(data.get("email"))
      if (mode === "recovery") {
        const nonce = crypto.randomUUID()
        await platformCapabilities.storage.set("kryvio-auth-transaction", nonce)
        const authCallback = `${__KRYVIO_API_URL__}/mobile-auth/callback?nonce=${encodeURIComponent(nonce)}`
        const result = await withOperationDeadline(supabase!.auth.resetPasswordForEmail(email, { redirectTo: `${authCallback}&flow=recovery` }))
        if (result.error) setError(authCopy.recoveryMailFailed)
        else setNotice(authCopy.recoveryMailSent)
        return
      }
      const password = String(data.get("password"))
      let result
      if (mode === "register") {
        const nonce = crypto.randomUUID()
        await platformCapabilities.storage.set("kryvio-auth-transaction", nonce)
        const authCallback = `${__KRYVIO_API_URL__}/mobile-auth/callback?nonce=${encodeURIComponent(nonce)}`
        result = await withOperationDeadline(supabase!.auth.signUp({ email, password, options: { emailRedirectTo: `${authCallback}&flow=signup`, data: { name: String(data.get("name") || "Athlete"), locale } } }))
      } else {
        await platformCapabilities.storage.remove("kryvio-auth-transaction")
        result = await withOperationDeadline(supabase!.auth.signInWithPassword({ email, password }))
      }
      if (result.error) setError(authCopy.signInFailed)
      else if (mode === "register" && !result.data.session) setNotice(authCopy.registrationPending)
    } catch (requestError) {
      setError(isOperationTimeout(requestError) ? authCopy.timeout : authCopy.genericFailure)
    } finally { setBusy(false) }
  }

  async function google() {
    setBusy(true); setError("")
    try {
      const nonce = crypto.randomUUID()
      await platformCapabilities.storage.set("kryvio-auth-transaction", nonce)
      const result = await withOperationDeadline(supabase!.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${__KRYVIO_API_URL__}/mobile-auth/callback?nonce=${encodeURIComponent(nonce)}&flow=oauth`, skipBrowserRedirect: true } }))
      if (result.error || !result.data.url) setError(authCopy.googleStartFailed)
      else await platformCapabilities.browser.open(result.data.url)
    } catch (requestError) {
      setError(isOperationTimeout(requestError) ? authCopy.googleTimeout : authCopy.googleStartFailed)
    } finally { setBusy(false) }
  }

  const title = mode === "register" ? authCopy.createTitle : mode === "recovery" ? authCopy.recoveryTitle : c.signedOut
  return <main className="auth"><TitaniumLogo /><p className="eyebrow">Kryvio</p><h1>{title}</h1><div className="auth-tabs"><button className={mode === "login" ? "active" : ""} onClick={() => setMode("login")}>{c.login}</button><button className={mode === "register" ? "active" : ""} onClick={() => setMode("register")}>{authCopy.register}</button></div><form onSubmit={submit}>{mode === "register" && <label>{authCopy.name}<input name="name" autoComplete="name" required /></label>}<label>{c.email}<input name="email" type="email" autoComplete="email" required /></label>{mode !== "recovery" && <label>{c.password}<span className="password-field"><input name="password" type={showPassword ? "text" : "password"} autoComplete={mode === "register" ? "new-password" : "current-password"} minLength={mode === "register" ? 12 : 8} pattern={mode === "register" ? "(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{12,}" : undefined} required /><button type="button" aria-label={showPassword ? authCopy.hidePassword : authCopy.showPassword} onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff /> : <Eye />}</button></span></label>}{(error || externalError) && <p className="error" role="alert" aria-live="polite">{error || externalError}</p>}{notice && <p className="auth-notice" role="status" aria-live="polite">{notice}</p>}<button className="primary" disabled={busy}>{busy ? <Loader2 className="spin" /> : <LockKeyhole />}{mode === "recovery" ? authCopy.sendLink : mode === "register" ? authCopy.createAccount : c.login}<ArrowRight /></button></form>{mode === "login" && <><button className="google-auth" disabled={busy} onClick={() => void google()}><img src={`${__KRYVIO_API_URL__}/brand/google-g.svg`} alt="" />Google</button><button className="recovery-link" onClick={() => setMode("recovery")}>{authCopy.forgotPassword}</button></>}</main>
}

function UpdatePassword({ locale, onDone }: { locale: Locale; onDone: () => void }) {
  const authCopy = getFoundationCopy(locale).common.auth
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("")
    const password = String(new FormData(event.currentTarget).get("password"))
    const result = await supabase!.auth.updateUser({ password })
    if (result.error) setError(authCopy.updateFailed)
    else onDone()
    setBusy(false)
  }
  return <main className="auth"><TitaniumLogo /><p className="eyebrow">{authCopy.recoveryEyebrow}</p><h1>{authCopy.newPasswordTitle}</h1><form onSubmit={submit}><label>{authCopy.newPassword}<input name="password" type="password" autoComplete="new-password" minLength={12} pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{12,}" required /></label>{error && <p className="error">{error}</p>}<button className="primary" disabled={busy}>{busy ? <Loader2 className="spin" /> : <Check />}{authCopy.savePassword}</button></form></main>
}

function ScreenIntro({ eyebrow, icon: Icon, title, body }: { eyebrow: string; icon: LucideIcon; title: string; body: string }) { return <header className="screen-intro"><p className="eyebrow"><Icon />{eyebrow}</p><h1>{title}</h1><p>{body}</p></header> }
function Metric({ label, value }: { label: string; value: string }) { return <div><span>{label}</span><strong>{value}</strong></div> }
function SignalMetric({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) { return <div className="signal-metric"><Icon /><span>{label}</span><strong>{value}</strong></div> }
function EmptyState({ icon: Icon, title, body }: { icon: LucideIcon; title: string; body?: string }) { return <div className="empty-state"><Icon /><strong>{title}</strong>{body && <p>{body}</p>}</div> }
function activityToWorkoutType(activityType: ActivityType): WorkoutTemplate["type"] { return activityType === "mobility" ? "Mobility" : activityType === "strength" ? "Full Body" : "Cardio" }
function activityLabel(activityType: ActivityType | undefined, c: Copy) {
  if (activityType === "run") return c.run
  if (activityType === "ride") return c.ride
  if (activityType === "mobility") return c.mobility
  if (activityType === "cardio") return c.cardio
  return c.strength
}
function mediaForExercise(catalog: ExerciseMedia[], exerciseName: string) {
  const target = normalizeExerciseName(exerciseName)
  return catalog.find((item) => [item.exerciseName, ...item.aliases].some((value) => normalizeExerciseName(value) === target))
}
function normalizeExerciseName(value: string) { return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim() }
function ActivityTypeIcon({ type, className }: { type: string; className?: string }) {
  const glyph = type === "run" ? "running" : type === "ride" ? "cycling" : type === "mobility" ? "mobility" : "training"
  return <KryvioGlyph name={glyph} size={24} className={className} />
}
function Centered({ children }: { children: ReactNode }) { return <main className="centered">{children}</main> }
function finiteNumber(value: unknown) { if (value === null || value === undefined || value === "") return null; const parsed = Number(value); return Number.isFinite(parsed) ? parsed : null }
function nativeSyncPresentation(input: { data: MobileData; locale: Locale; healthRead: NativeHealthReadState; syncing: boolean; pendingOperations: number; message: string; offlineMessage: string; loadErrorMessage: string; lastSync: string }) {
  const labels = {
    de: { syncing: "Health wird gelesen", queued: "ausstehend", consent: "Einwilligung nötig", disconnected: "Health nicht verbunden", stale: "Health-Daten veraltet", current: "Health aktuell", signals: "Signale", empty: "Keine Daten (24 h)", error: "Health prüfen", offline: "Offline", compactCurrent: "Aktuell", compactError: "Prüfen", compactConsent: "Consent", compactStale: "Veraltet" },
    en: { syncing: "Reading health", queued: "queued", consent: "Consent required", disconnected: "Health not connected", stale: "Health data stale", current: "Health current", signals: "signals", empty: "No data (24 h)", error: "Check health", offline: "Offline", compactCurrent: "Current", compactError: "Check", compactConsent: "Consent", compactStale: "Stale" },
    tr: { syncing: "Health okunuyor", queued: "bekliyor", consent: "İzin gerekli", disconnected: "Health bağlı değil", stale: "Health verisi eski", current: "Health güncel", signals: "sinyal", empty: "Veri yok (24 sa)", error: "Health'i kontrol et", offline: "Çevrimdışı", compactCurrent: "Güncel", compactError: "Kontrol", compactConsent: "İzin", compactStale: "Eski" },
  }[input.locale]
  const present = (tone: "saving" | "error" | "attention" | "idle" | "saved", label: string, compact: string) => ({ tone, label, compact })
  if (input.syncing || ["checking", "requesting", "reading", "syncing"].includes(input.healthRead.phase)) return present("saving", labels.syncing, "Sync")
  if (input.pendingOperations > 0) return present("saving", `${input.pendingOperations} ${labels.queued}`, String(input.pendingOperations))
  if (input.message === input.offlineMessage || input.message === input.loadErrorMessage) return present("error", labels.offline, labels.offline)
  if (!input.data.healthConsent.granted) return present("attention", labels.consent, labels.compactConsent)
  if (input.healthRead.errorCode) return present("error", labels.error, labels.compactError)
  const signalCount = countAvailableCurrentHealthSignals(input.data.healthSignals, input.healthRead.snapshot)
  if (input.healthRead.phase === "current") return signalCount < 6
    ? present("attention", `Health ${signalCount}/6 ${labels.signals}`, `${signalCount}/6`)
    : present("saved", labels.current, labels.compactCurrent)
  if (input.healthRead.phase === "empty") return present("attention", labels.empty, "0/6")
  if (input.healthRead.phase === "error" || input.healthRead.phase === "denied" || input.healthRead.phase === "unavailable") return present("error", labels.error, labels.compactError)
  const sourceTime = input.data.health?.source_updated_at || input.data.health?.updated_at || input.data.device?.last_sync_at || input.lastSync
  const hasHealthSignals = input.data.healthSignals.some((signal) => signal.status === "current" || signal.status === "stale")
  if (!hasHealthSignals) return present("idle", labels.disconnected, "0/6")
  const age = sourceTime && !Number.isNaN(Date.parse(String(sourceTime))) ? Date.now() - Date.parse(String(sourceTime)) : Number.POSITIVE_INFINITY
  if (age > 36 * 60 * 60 * 1000) return present("attention", labels.stale, labels.compactStale)
  return signalCount < 6
    ? present("attention", `Health ${signalCount}/6 ${labels.signals}`, `${signalCount}/6`)
    : present("saved", labels.current, labels.compactCurrent)
}

function mobileHealthSummary(signals: HealthSignalState[], c: Copy, locale: Locale, readState: NativeHealthReadState) {
  const text = healthReadText(locale)
  if (["checking", "requesting", "reading"].includes(readState.phase) || (readState.phase === "syncing" && !readState.snapshot)) return { title: text.loadingTitle, body: text.loadingBody, state: "loading" as const }
  if (readState.phase === "empty") return { title: text.emptyTitle, body: text.emptyBody, state: "empty" as const }
  if (readState.phase === "denied") return { title: text.deniedTitle, body: text.deniedBody, state: "error" as const }
  if (readState.phase === "unavailable") return { title: text.unavailableTitle, body: text.unavailableBody, state: "error" as const }
  if (readState.phase === "error") return { title: text.errorTitle, body: text.errorBody, state: "error" as const }
  const live = readState.snapshot
  const metrics = resolveCurrentHealthMetrics(signals, live)
  const { sleepMinutes, hrvMs: hrv, restingHeartRate, averageHeartRate, steps, activeEnergyKcal: activeEnergy } = metrics
  const signalCount = countAvailableCurrentHealthSignals(signals, live)
  const headline = [
    sleepMinutes !== null ? `${roundOne(sleepMinutes / 60)} h ${c.sleep}` : null,
    hrv !== null ? `${roundOne(hrv)} ms ${c.hrv}` : null,
  ].filter((value): value is string => Boolean(value))
  const details = [
    restingHeartRate !== null ? `${Math.round(restingHeartRate)} ${c.restingHeartRate}` : averageHeartRate !== null ? `${Math.round(averageHeartRate)} ${text.averageHeartRate}` : null,
    steps !== null ? `${Math.round(steps).toLocaleString(locale)} ${c.steps}` : null,
    activeEnergy !== null ? `${Math.round(activeEnergy)} ${c.activeEnergy}` : null,
  ].filter((value): value is string => Boolean(value))
  return {
    title: headline.length ? headline.join(" / ") : signalCount > 0 ? text.activityAvailable : c.connectDecision,
    body: details.length ? `${text.today}: ${details.join(" / ")}` : signalCount > 0 ? text.partialBody : c.connectDecisionBody,
    state: readState.phase === "syncing" ? "loading" as const : headline.length || details.length ? "ready" as const : "empty" as const,
  }
}

function healthReadText(locale: Locale) {
  return {
    de: { loadingTitle: "Health-Daten werden gelesen", loadingBody: "Schlaf, Herzfrequenz und Aktivität werden sicher geladen.", emptyTitle: "Keine Daten in den letzten 24 Stunden", emptyBody: "Health Connect ist erreichbar. Prüfe Datenquellen und Freigaben im Sync Center.", deniedTitle: "Leseberechtigung fehlt", deniedBody: "Erlaube die gewünschten Health-Signale und starte die Synchronisierung erneut.", unavailableTitle: "Health Connect nicht verfügbar", unavailableBody: "Installiere oder aktualisiere Health Connect auf diesem Gerät.", errorTitle: "Health-Daten konnten nicht gelesen werden", errorBody: "Öffne das Sync Center für Signalstatus und eine konkrete Reparaturaktion.", averageHeartRate: "Ø Herzfrequenz", activityAvailable: "Aktivität verfügbar", partialBody: "Einige Health-Signale fehlen noch.", today: "Heute" },
    en: { loadingTitle: "Reading health data", loadingBody: "Sleep, heart rate and activity are loading securely.", emptyTitle: "No data in the last 24 hours", emptyBody: "Health Connect is reachable. Check sources and permissions in Sync Center.", deniedTitle: "Read permission missing", deniedBody: "Allow the requested health signals and sync again.", unavailableTitle: "Health Connect unavailable", unavailableBody: "Install or update Health Connect on this device.", errorTitle: "Health data could not be read", errorBody: "Open Sync Center for per-signal status and a repair action.", averageHeartRate: "Avg heart rate", activityAvailable: "Activity available", partialBody: "Some health signals are still missing.", today: "Today" },
    tr: { loadingTitle: "Sağlık verileri okunuyor", loadingBody: "Uyku, kalp atışı ve aktivite güvenli biçimde yükleniyor.", emptyTitle: "Son 24 saatte veri yok", emptyBody: "Health Connect erişilebilir. Kaynakları ve izinleri Sync Center'da kontrol et.", deniedTitle: "Okuma izni eksik", deniedBody: "İstenen sağlık sinyallerine izin ver ve tekrar eşitle.", unavailableTitle: "Health Connect kullanılamıyor", unavailableBody: "Bu cihazda Health Connect'i yükle veya güncelle.", errorTitle: "Sağlık verileri okunamadı", errorBody: "Sinyal durumu ve çözüm için Sync Center'ı aç.", averageHeartRate: "Ort. nabız", activityAvailable: "Aktivite mevcut", partialBody: "Bazı sağlık sinyalleri hâlâ eksik.", today: "Bugün" },
  }[locale]
}

function healthSyncErrorCode(code?: string) {
  if (!code) return undefined
  if (code === "permission_denied") return "permission_required" as const
  if (code === "provider_unavailable") return "provider_unavailable" as const
  if (code === "offline" || code === "sync_failed") return "network_unavailable" as const
  if (code === "upgrade_required") return "upgrade_required" as const
  return "unknown" as const
}

function healthDiagnosticPresentation(diagnostic: NativeHealthSignalDiagnostic | undefined, permission: unknown, locale: Locale) {
  const copy = {
    de: { loaded: "Gelesen", records: "Datensätze", empty: "Keine Daten (24 h)", denied: "Berechtigung fehlt", timeout: "Zeitüberschreitung", error: "Lesefehler", granted: "Freigegeben", notRequested: "Nicht angefragt" },
    en: { loaded: "Loaded", records: "records", empty: "No data (24 h)", denied: "Permission missing", timeout: "Timed out", error: "Read error", granted: "Allowed", notRequested: "Not requested" },
    tr: { loaded: "Okundu", records: "kayıt", empty: "Veri yok (24 sa)", denied: "İzin eksik", timeout: "Zaman aşımı", error: "Okuma hatası", granted: "İzinli", notRequested: "İstenmedi" },
  }[locale]
  if (!diagnostic) return { tone: permission === "granted" ? "idle" : "empty", label: permission === "granted" ? copy.granted : copy.notRequested, detail: "" }
  if (diagnostic.status === "loaded") return { tone: "allowed", label: copy.loaded, detail: `${diagnostic.recordCount} ${copy.records}` }
  if (diagnostic.status === "empty") return { tone: "empty", label: copy.empty, detail: "" }
  if (diagnostic.status === "denied") return { tone: "error", label: copy.denied, detail: "" }
  if (diagnostic.status === "timeout") return { tone: "error", label: copy.timeout, detail: "" }
  return { tone: "error", label: copy.error, detail: "" }
}
function capturedFoodLabel(locale: Locale) { return getFoundationCopy(locale).common.capturedMeal }
function timeLabel(locale: Locale) { return getFoundationCopy(locale).common.time }
function imageQualityLabel(locale: Locale, quality: string) {
  const labels = {
    de: { good: "Bildqualität gut", acceptable: "Bildqualität ausreichend", dark: "Bild zu dunkel", blurry: "Bild unscharf", poor: "Bild erneut aufnehmen", unknown: "Bildqualität prüfen" },
    en: { good: "Good image quality", acceptable: "Acceptable image quality", dark: "Image too dark", blurry: "Image is blurry", poor: "Retake image", unknown: "Review image quality" },
    tr: { good: "Görsel kalitesi iyi", acceptable: "Görsel kalitesi yeterli", dark: "Görsel çok karanlık", blurry: "Görsel bulanık", poor: "Görseli yeniden çek", unknown: "Görsel kalitesini kontrol et" },
  }[locale]
  return labels[quality as keyof typeof labels] ?? labels.unknown
}
function roundOne(value: number) { return Math.round(value * 10) / 10 }
function formatTime(seconds: number) { return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(Math.max(0, seconds % 60)).padStart(2, "0")}` }
function aiFailureMessage(error: unknown, locale: Locale, fallback: string) {
  if (!isKryvioApiError(error)) return fallback
  const copy = {
    de: { consent: "Aktiviere zuerst die ausdrückliche Einwilligung für personalisierte Analysen.", limit: "Dein AI-Limit ist für diesen Zeitraum erreicht.", config: "Der AI-Dienst ist noch nicht vollständig konfiguriert.", timeout: "Die Analyse hat zu lange gedauert. Dein Foto wurde nicht gespeichert.", offline: "Keine Verbindung. AI-Aufrufe werden nicht automatisch wiederholt.", auth: "Deine Sitzung ist abgelaufen. Melde dich erneut an." },
    en: { consent: "Grant explicit consent before using personalized analysis.", limit: "Your AI limit has been reached for this period.", config: "The AI service is not fully configured yet.", timeout: "The analysis took too long. Your photo was not stored.", offline: "No connection. AI requests are not retried automatically.", auth: "Your session has expired. Sign in again." },
    tr: { consent: "Kişiselleştirilmiş analiz için önce açık izin ver.", limit: "Bu dönem için AI limitine ulaştın.", config: "AI hizmeti henüz tam yapılandırılmadı.", timeout: "Analiz çok uzun sürdü. Fotoğrafın saklanmadı.", offline: "Bağlantı yok. AI istekleri otomatik tekrarlanmaz.", auth: "Oturumun sona erdi. Yeniden giriş yap." },
  }[locale]
  if (error.code === "health_consent_required") return copy.consent
  if (error.code === "limit_reached") return copy.limit
  if (error.code === "configuration_missing") return copy.config
  if (error.code === "timeout") return copy.timeout
  if (error.code === "offline") return copy.offline
  if (error.code === "unauthorized") return copy.auth
  return fallback
}
function cameraFailureMessage(error: unknown, locale: Locale) {
  if (!(error instanceof Error)) return ""
  const messages = {
    de: { denied: "Kamerazugriff fehlt. Erlaube ihn in den Android-Einstellungen.", unavailable: "Auf diesem Gerät ist keine Kamera verfügbar.", failed: "Die Kamera konnte nicht geöffnet werden. Prüfe die Berechtigung und versuche es erneut." },
    en: { denied: "Camera access is missing. Allow it in Android settings.", unavailable: "No camera is available on this device.", failed: "The camera could not be opened. Check permission and try again." },
    tr: { denied: "Kamera erişimi yok. Android ayarlarından izin ver.", unavailable: "Bu cihazda kullanılabilir kamera yok.", failed: "Kamera açılamadı. İzni kontrol edip yeniden dene." },
  }[locale]
  if (error.message === "camera_denied") return messages.denied
  if (error.message === "camera_unavailable") return messages.unavailable
  if (error.message === "camera_capture_failed") return messages.failed
  return ""
}
function bandLabel(band: string, c: Copy) { return band === "ready" ? c.ready : band === "recovery" ? c.recovery : band === "balanced" ? c.balanced : c.calibrating }
function decisionLabel(action: string, c: Copy) {
  if (action === "decisionCheckIn" || action === "check_in") return c.checkInTitle
  if (action === "decisionConnectHealth" || action === "connect_health") return c.connectDecision
  if (action === "decisionPauseTraining") return c.pauseTraining
  return action === "nutrition" || action === "decisionFuel" || action === "log_meal" ? c.decisionFuel : action === "recovery" || action === "decisionRecover" ? c.decisionRecover : c.decisionTrain
}
function trainingGuidance(band: string, c: Copy) { return band === "recovery" ? c.recovery : band === "ready" ? c.ready : band === "balanced" ? c.balanced : c.learning }
function permissionLabel(state: string, c: Copy) { return state === "granted" ? c.granted : state === "partial" ? c.partial : state === "denied" ? c.deniedStatus : c.notRequested }
function formatFreshness(value: unknown, locale: Locale) { if (!value || Number.isNaN(Date.parse(String(value)))) return ""; return new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" }).format(new Date(String(value))) }
function localizedReason(reason: unknown, locale: Locale, c: Copy) { return recoveryReasonCopy[locale][String(reason || "")] || c.learning }
function draftFromSearchResult(food: FoodSearchResult, mealType: MealType) {
  const profile = food.nutrientProfile ?? nutrientProfileFromServing({
    servingGrams: food.servingGrams,
    amounts: { calories: food.calories, protein: food.protein, carbs: food.carbs, fat: food.fat, fiber: food.fiber, sugar: food.sugar, salt: food.salt, micros: food.micros ?? {} },
    availableNutrients: food.availableNutrients as NutrientKey[] | undefined,
    source: food.source,
    sourceFoodId: food.id,
    sourceLabel: food.sourceLabel,
    quality: food.quality,
    dataAge: food.dataAge,
    referenceToken: food.referenceToken,
    visual: food.visual,
  })
  return createFoodReviewDraft({ id: food.id, name: food.name, originalName: food.name, brand: food.brand, barcode: food.barcode, mealType, grams: food.servingGrams, profile })
}

function draftFromScanItem(item: FoodScanResultV2["items"][number], mealType: MealType, index: number) {
  const profile = item.reference?.nutrientProfile ?? (item.reference
    ? nutrientProfileFromServing({
        servingGrams: 100,
        amounts: { ...item.reference.per100g, micros: item.reference.micros ?? {} },
        availableNutrients: item.reference.availableNutrients as NutrientKey[] | undefined,
        source: item.reference.source,
        sourceFoodId: item.reference.sourceFoodId,
        sourceLabel: item.reference.sourceLabel,
        quality: item.reference.quality,
        referenceToken: item.reference.referenceToken ?? item.referenceToken,
        visual: item.reference.visual ?? item.visual,
      })
    : nutrientProfileFromServing({
        servingGrams: item.estimatedGrams,
        amounts: { calories: item.calories, protein: item.protein, carbs: item.carbs, fat: item.fat, fiber: 0, sugar: 0, salt: 0, micros: {} },
        availableNutrients: [],
        source: "user_entered",
        sourceLabel: "Manual review",
        quality: "user_entered",
        visual: item.visual,
      }))
  return createFoodReviewDraft({ id: item.reference?.sourceFoodId || `scan-${index}`, name: item.name, originalName: item.name, mealType, grams: item.estimatedGrams, profile, componentId: item.componentId, evidence: item.evidence, role: item.role })
}

function draftFromMealRow(meal: Record<string, any>) {
  const stored = meal.nutrition_reference && typeof meal.nutrition_reference === "object" ? meal.nutrition_reference as Partial<NutrientProfile> : null
  const profile: NutrientProfile = stored?.per100g
    ? {
      basisGrams: 100,
      per100g: {
        calories: Number(stored.per100g.calories || 0), protein: Number(stored.per100g.protein || 0), carbs: Number(stored.per100g.carbs || 0), fat: Number(stored.per100g.fat || 0),
        fiber: Number(stored.per100g.fiber || 0), sugar: Number(stored.per100g.sugar || 0), salt: Number(stored.per100g.salt || 0), micros: stored.per100g.micros || {},
      },
      availableNutrients: Array.isArray(stored.availableNutrients) ? stored.availableNutrients : ["calories", "protein", "carbs", "fat", "fiber", "sugar", "salt"],
      source: stored.source || "user_entered", sourceFoodId: stored.sourceFoodId, sourceLabel: stored.sourceLabel || meal.brand || "Kryvio", quality: stored.quality || "user_entered", dataAge: stored.dataAge, visual: stored.visual,
    }
    : nutrientProfileFromServing({ servingGrams: Math.max(1, Number(meal.grams || 100)), amounts: { calories: Number(meal.calories || 0), protein: Number(meal.protein || 0), carbs: Number(meal.carbs || 0), fat: Number(meal.fat || 0), fiber: Number(meal.fiber || 0), sugar: Number(meal.sugar || 0), salt: Number(meal.salt || 0), micros: meal.micros || {} }, source: "user_entered", sourceLabel: meal.brand || "Kryvio", quality: "user_entered" })
  return createFoodReviewDraft({ id: String(meal.id), name: String(meal.name), originalName: String(meal.name), brand: meal.brand || undefined, barcode: meal.barcode || undefined, mealType: (meal.meal || "Mittagessen") as MealType, grams: Math.max(1, Number(meal.grams || 100)), profile })
}

function starterRoute(action: string) { return action === "connect_health" ? "/connect" : action === "check_in" ? "/dashboard?checkin=1" : action === "log_meal" ? "/nutrition" : "/workouts" }
function normalizeDecisionAction(action: unknown): "nutrition" | "training" | "recovery" { return action === "nutrition" || action === "training" ? action : "recovery" }
function hasRecipeMacros(recipe: Pick<RecipePreview, "calories" | "protein">) { return Number.isFinite(Number(recipe.calories)) && Number.isFinite(Number(recipe.protein)) }
function healthSignalRows(c: Copy, locale: Locale): Array<{ key: NativeHealthSignal; label: string; icon: LucideIcon }> { return [{ key: "sleep", label: c.sleep, icon: Moon }, { key: "heartRateVariability", label: c.hrv, icon: HeartPulse }, { key: "restingHeartRate", label: c.restingHeartRate, icon: Activity }, { key: "heartRate", label: getFoundationCopy(locale).common.heartRate, icon: HeartPulse }, { key: "steps", label: c.steps, icon: Footprints }, { key: "calories", label: c.activeEnergy, icon: Utensils }, { key: "workouts", label: c.training, icon: Dumbbell }] }

const mobileSafetyReasonCopy: Record<Locale, Record<string, string>> = {
  de: { safetyAffectedAreasExcluded: "Markierte Körperbereiche werden heute nicht belastet.", safetySharpSuddenPain: "Du hast stechenden oder plötzlich auftretenden Schmerz angegeben. Kryvio kann die Ursache nicht beurteilen.", safetySeverePain: "Du hast starke Beschwerden angegeben. Pausiere das Training und hole professionelle Einschätzung ein.", safetyWorseningPain: "Du hast zunehmende Beschwerden angegeben. Pausiere das Training und hole professionelle Einschätzung ein.", safetyAfterAccident: "Nach einem Sturz, Unfall oder plötzlichen Ereignis gibt Kryvio keine Trainingsanweisung.", safetyMovementRestricted: "Deine Angabe zur eingeschränkten Bewegung erfordert eine professionelle Einschätzung.", safetySwellingOrDeformity: "Starke Schwellung oder sichtbare Fehlstellung erfordert professionelle Einschätzung.", safetyNumbnessOrWeakness: "Taubheit oder neue Schwäche erfordert professionelle Einschätzung.", safetyChestPain: "Stoppe das Training. Bei akuten oder schweren Brustschmerzen kontaktiere den örtlichen Notruf.", safetyShortnessOfBreath: "Stoppe das Training. Bei akuter oder schwerer Atemnot kontaktiere den örtlichen Notruf.", safetyFainting: "Stoppe das Training und kontaktiere den örtlichen Notruf.", safetySevereDizziness: "Stoppe das Training. Bei akutem oder schwerem Schwindel kontaktiere den örtlichen Notruf.", safetyNeurologicalSymptoms: "Stoppe das Training. Bei akuten oder schweren neurologischen Beschwerden kontaktiere den örtlichen Notruf.", safetyOtherAcuteSymptom: "Diese akute Angabe liegt außerhalb des Fitnessbereichs von Kryvio." },
  en: { safetyAffectedAreasExcluded: "Selected body areas will not be loaded today.", safetySharpSuddenPain: "You reported sharp or sudden pain. Kryvio cannot assess its cause.", safetySeverePain: "You reported severe discomfort. Pause training and seek professional assessment.", safetyWorseningPain: "You reported worsening discomfort. Pause training and seek professional assessment.", safetyAfterAccident: "Kryvio does not give training instructions after a fall, accident, or sudden event.", safetyMovementRestricted: "Your restricted movement requires professional assessment.", safetySwellingOrDeformity: "Severe swelling or visible deformity requires professional assessment.", safetyNumbnessOrWeakness: "Numbness or new weakness requires professional assessment.", safetyChestPain: "Stop training. Contact local emergency services for acute or severe chest pain.", safetyShortnessOfBreath: "Stop training. Contact local emergency services for acute or severe shortness of breath.", safetyFainting: "Stop training and contact local emergency services.", safetySevereDizziness: "Stop training. Contact local emergency services for acute or severe dizziness.", safetyNeurologicalSymptoms: "Stop training. Contact local emergency services for acute or severe neurological symptoms.", safetyOtherAcuteSymptom: "This acute symptom is outside Kryvio's fitness scope." },
  tr: { safetyAffectedAreasExcluded: "Seçilen vücut bölgeleri bugün yüklenmeyecek.", safetySharpSuddenPain: "Keskin veya ani ağrı bildirdin. Kryvio bunun nedenini değerlendiremez.", safetySeverePain: "Şiddetli rahatsızlık bildirdin. Antrenmana ara ver ve profesyonel değerlendirme al.", safetyWorseningPain: "Artan rahatsızlık bildirdin. Antrenmana ara ver ve profesyonel değerlendirme al.", safetyAfterAccident: "Kryvio düşme, kaza veya ani olay sonrasında antrenman talimatı vermez.", safetyMovementRestricted: "Hareket kısıtlılığı profesyonel değerlendirme gerektirir.", safetySwellingOrDeformity: "Şiddetli şişlik veya görünür şekil bozukluğu profesyonel değerlendirme gerektirir.", safetyNumbnessOrWeakness: "Uyuşma veya yeni güçsüzlük profesyonel değerlendirme gerektirir.", safetyChestPain: "Antrenmanı durdur. Akut veya ağır göğüs ağrısında yerel acil yardımı ara.", safetyShortnessOfBreath: "Antrenmanı durdur. Akut veya ağır nefes darlığında yerel acil yardımı ara.", safetyFainting: "Antrenmanı durdur ve yerel acil yardımı ara.", safetySevereDizziness: "Antrenmanı durdur. Akut veya ağır baş dönmesinde yerel acil yardımı ara.", safetyNeurologicalSymptoms: "Antrenmanı durdur. Akut veya ağır nörolojik belirtilerde yerel acil yardımı ara.", safetyOtherAcuteSymptom: "Bu akut belirti Kryvio'nun fitness kapsamı dışındadır." },
}

const recoveryReasonCopy: Record<Locale, Record<string, string>> = {
  de: {
    ...mobileSafetyReasonCopy.de,
    reasonSleepSupport: "Dein Schlaf unterstützt den heutigen Plan.", reasonSleepLow: "Wenig Schlaf spricht für einen kontrollierten Tag.",
    reasonStressHigh: "Dein Check-in zeigt erhöhten Stress.", reasonStressStable: "Dein gemeldeter Stress ist stabil.", reasonSorenessHigh: "Starker Muskelkater begrenzt heute die Belastung.", reasonCheckInMissing: "Ein kurzer Check-in schließt die wichtigsten Datenlücken.",
    recoverySleepSupport: "Der Schlaf unterstützt deine aktuelle Recovery.", recoverySleepDebt: "Das Schlafdefizit belastet deine Recovery.", recoverySleepMissing: "Schlafdaten fehlen noch.",
    recoveryHrvSupport: "Deine HRV unterstützt den heutigen Plan.", recoveryHrvBelowBaseline: "Die HRV liegt unter deiner persönlichen Baseline.", recoveryHrvLearning: "Für eine HRV-Baseline werden mindestens sieben gültige Tage benötigt.",
    recoveryRhrSupport: "Dein Ruhepuls unterstützt den heutigen Plan.", recoveryRhrElevated: "Der Ruhepuls liegt über deiner persönlichen Baseline.", recoveryRhrMissing: "Ruhepulsdaten fehlen noch.",
    recoveryCarryoverActive: "Recovery-Defizite der letzten 48 Stunden wirken noch nach.", recoveryCarryoverClear: "Aus den letzten 48 Stunden besteht kein Recovery-Abzug.",
    reasonRecoveryPriority: "Recovery und Mobility haben heute Vorrang.", reasonNutritionGap: "Deine aktuelle Energie- oder Proteinlücke ist die nächste sinnvolle Aktion.", reasonReadyProgress: "Die verfügbaren Signale erlauben kontrollierten Fortschritt.", reasonControlledTraining: "Heute passt ein kontrolliertes Training besser als maximale Belastung.",
  },
  en: {
    ...mobileSafetyReasonCopy.en,
    reasonSleepSupport: "Your sleep supports today's plan.", reasonSleepLow: "Limited sleep points to a controlled day.", reasonStressHigh: "Your check-in shows elevated stress.", reasonStressStable: "Your reported stress is stable.", reasonSorenessHigh: "High soreness limits today's load.", reasonCheckInMissing: "A short check-in closes the most important data gaps.",
    recoverySleepSupport: "Sleep supports your current recovery.", recoverySleepDebt: "Sleep debt is weighing on recovery.", recoverySleepMissing: "Sleep data is still missing.", recoveryHrvSupport: "Your HRV supports today's plan.", recoveryHrvBelowBaseline: "HRV is below your personal baseline.", recoveryHrvLearning: "At least seven valid days are needed for an HRV baseline.", recoveryRhrSupport: "Your resting heart rate supports today's plan.", recoveryRhrElevated: "Resting heart rate is above your personal baseline.", recoveryRhrMissing: "Resting heart-rate data is still missing.", recoveryCarryoverActive: "Recovery deficits from the last 48 hours still carry over.", recoveryCarryoverClear: "There is no recovery deduction from the last 48 hours.", reasonRecoveryPriority: "Recovery and mobility take priority today.", reasonNutritionGap: "Your current energy or protein gap is the next useful action.", reasonReadyProgress: "Available signals support controlled progression.", reasonControlledTraining: "Controlled training fits better than maximum load today.",
  },
  tr: {
    ...mobileSafetyReasonCopy.tr,
    reasonSleepSupport: "Uykun bugünkü planı destekliyor.", reasonSleepLow: "Sınırlı uyku kontrollü bir güne işaret ediyor.", reasonStressHigh: "Check-in yüksek stres gösteriyor.", reasonStressStable: "Bildirdiğin stres dengeli.", reasonSorenessHigh: "Yüksek kas ağrısı bugünkü yükü sınırlıyor.", reasonCheckInMissing: "Kısa bir check-in en önemli veri boşluklarını kapatır.",
    recoverySleepSupport: "Uyku mevcut toparlanmanı destekliyor.", recoverySleepDebt: "Uyku açığı toparlanmanı etkiliyor.", recoverySleepMissing: "Uyku verisi hâlâ eksik.", recoveryHrvSupport: "HRV bugünkü planı destekliyor.", recoveryHrvBelowBaseline: "HRV kişisel referansının altında.", recoveryHrvLearning: "HRV referansı için en az yedi geçerli gün gerekiyor.", recoveryRhrSupport: "Dinlenik nabzın bugünkü planı destekliyor.", recoveryRhrElevated: "Dinlenik nabız kişisel referansının üzerinde.", recoveryRhrMissing: "Dinlenik nabız verisi hâlâ eksik.", recoveryCarryoverActive: "Son 48 saatin toparlanma açığı hâlâ etkili.", recoveryCarryoverClear: "Son 48 saatten gelen bir toparlanma kesintisi yok.", reasonRecoveryPriority: "Bugün toparlanma ve mobility öncelikli.", reasonNutritionGap: "Enerji veya protein açığın sıradaki anlamlı adım.", reasonReadyProgress: "Mevcut sinyaller kontrollü ilerlemeyi destekliyor.", reasonControlledTraining: "Bugün kontrollü antrenman maksimum yükten daha uygun.",
  },
}
