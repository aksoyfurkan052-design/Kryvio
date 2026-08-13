import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react"
import { App as CapacitorApp } from "@capacitor/app"
import { lazy, Suspense, useCallback, useLayoutEffect } from "react"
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
  Send,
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
import { analyticsRangesForMaxDays, buildLegalDocument, createFoodReviewDraft, createReadinessView, dayKeyAt, formatMetric, formatNumber, hasCompleteCalibration, isKryvioApiError, isMobileBootstrapError, isOperationTimeout, isSupportedLocale, latestTrainingSetupDraft, localizedAdaptiveSessionName, localizedExerciseName, localizedWorkoutName, MobileBootstrapError, normalizeWorkoutExerciseDraft, nutrientProfileFromServing, parseKryvioDeepLink, runtimeTimeZone, scaleFoodScanReference, scoreRangeLabel, sessionFromMfaVerification, withOperationDeadline, workoutDraftsFromExercises, workoutExerciseDraftErrors, workoutExercisesFromDrafts, workoutNameForPersistence, type AdaptiveTrainingPlan, type AnalyticsPayload, type AnalyticsRange, type AuthOperationState, type ExerciseMedia, type FoodReviewDraft, type FoodScanResultV2, type FoodScanResultV3, type HealthSignalState, type LegalDocumentKind, type LegalProviderDetails, type MealCoachFeedback, type NutrientKey, type NutrientProfile, type PostWorkoutFeedback, type PostWorkoutReview, type ProductiveCoachActionResult, type RecoveryCheckInValues, type SupportedLocale, type TrainingAdaptationEvent, type TrainingSetupDraftSnapshot, type WorkoutExerciseDraft } from "@kryvio/core"
import { foodSearchDisplay, persistedMealDisplay } from "../../lib/foodDisplay"
import { AdaptiveTrainingHome, AdaptiveTrainingUnavailable, AiProcessingState, AiSafetyNotice, AnalyticsHub, AppSheet, BottomNavigation, CalibrationRail, CoachProcessingState, CoachProductHeader, CoachProductiveActionDetails, CoachProductiveActionResult, CoachProposalDiff, CoachQuickQuestions, CoachStructuredResponse, CompactAction, CompactTrendSummary, ContextualEntitlementGate, DailyDecisionHero, DailyPlanGroup, DetailTopBar, DevicesTrustPanel, EvidenceSheet, ExerciseMediaGuide, FoodClarificationControl, FoodReviewSheet, FoodVisualThumb, FullscreenFlow, HealthConsentGate, IconButton, KryvioGlyph, LegalAcceptanceGate, LegalDocument, MealCompositionPanel, MealFeedbackPanel, MorningBriefing, NutritionIntelligence, NutritionProductHeader, PlanUpdatedNotice, PreparedByKryvio, ProductState, ProductStateNotice, ReadinessSummary, RecoveryCheckInFlow, RecoveryDriverList, RecoveryEvidenceSheet, RecoveryHero, RootContent, RootTopBar, ScreenTransition, TimeAwareGreeting, TitaniumLogo, TodaySecondaryDetails, TrainingProductHeader, TrainingSetupFlow, WearableConsentGate, WorkoutPlanBuilder, buildCoachExperienceView, buildDailyIntelligenceView, classifyProductState, coachActionMatchesDecision, coachCopy, coachProductiveActionCopy, confidenceLabel, createBriefingReceipt, dailyCopy, defaultTrainingSetupAnswers, emptyPostWorkoutFeedback, formatProductStateFreshness, getFoundationCopy, getProductStatePresentation, getSubscriptionCopy, hasUnseenBriefingPreparation, resolveBriefingPresentationMode, shouldPresentBriefing, type BriefingLaunchReason, type BriefingPresentationMode, type BriefingReceipt, type ProductStateContext, type ProductStateKind, type TrainingSetupAnswers } from "@kryvio/product-ui"
import type { ActivityType, FoodScanItemV2, FoodSearchResult, MealCoachReview, MealType, RecipeDetail, RecipePreview, WorkoutSession, WorkoutTemplate } from "../../lib/types"
import { shouldAutosaveWorkout, workoutAutosaveSnapshot } from "../../lib/training"
import { acceptLegal, addMeal, askCoach, completeMobileTrainingSetup, confirmMealCoachReview, createWorkoutTemplate, deleteMeal, deleteWorkoutTemplate, loadAnalytics, loadFoodReference, loadMobileData, loadMobileTrainingAdaptations, loadMobileTrainingSystem, loadRecipeDetail, loadRecipeFavorites, loadRecipes, lookupBarcode, previewMobilePostWorkoutReview, previewMobileTrainingSetup, reconcileFoodScan, reconcileMealCoachReview, recordMobileDailyEvent, resolveCoachAction, resolveMobilePostWorkoutReview, revertMobileTrainingAdaptation, reviewMealWithCoach, saveMobileCheckIn, saveMobileTrainingSetupDraft, saveWorkoutTemplate, scanFood, searchFoods, setMobileHealthConsent, setMobileWearableConsent, setRecipeFavorite, skipMobileTrainingSetup, startAdaptiveWorkout, startWorkout, undoCoachAction, updateMeal, updateWorkout, type MobileData, type MobilePostWorkoutReviewRequest, type MobileTrainingSystemResponse } from "./api"
import { cancelNativeBarcodeScan, nativeBarcodeTorchAvailable, scanNativeBarcode, toggleNativeBarcodeTorch } from "./barcode"
import { buildNativeHealthData, checkHealthAccess, clearHealthRetryData, countAvailableCurrentHealthSignals, healthAvailability, readNativeHealthSnapshot, requestHealthAccess, resolveCurrentHealthMetrics, syncSummaries, type NativeHealthReadState } from "./health"
import { getFreshMobileSession, mobileConfigured, supabase } from "./supabase"
import { clearOfflineOperations, flushOfflineOperations, offlineOperationDiagnostics, pendingOfflineOperations } from "./offline"
import { currentAccountStorageScope } from "./accountScope"
import { accountLastSyncKey, clearMobileAccountPreferences } from "./accountCleanup"
import { executeAtomicLogout } from "./logoutController"
import { browserDeviceLanguages, commitLocalePresentation, createLocalePresentationSnapshot, resolveMobileLocale, type AccountLocaleSelection } from "./locale"
import { platformCapabilities, requestMorningBriefing } from "./platform"
import { applyNativeHealthSync } from "./healthSyncState"
import { CommunityMobileScreen, FeedbackMobileScreen, MembershipScreen, MobileOnboarding, MoreHub, ProfileSettingsScreen, SupplementsMobileScreen } from "./secondary"
import { nativeBackDispatcher, type NativeBackLayer } from "./back-navigation"
import { triggerSemanticHaptic } from "./haptics"
import { readMobileBriefingReceipt, writeMobileBriefingReceipt } from "./briefingStorage"
import { createNativeDevicesTrustView } from "./devices-view"
import { BootstrapCoordinator } from "./bootstrapCoordinator"
import { readMobileTodayCache, writeMobileTodayCache, type MobileTodayCache } from "./bootstrapCache"
import { RootTabContentSkeleton, TodayBootstrapShell } from "./bootstrapPresentation"
import { markStartup } from "./startupMetrics"
import { activeWorkoutWithQueuedCompletion, workoutsWithQueuedCompletion } from "./workoutOffline"
import { RootNavigationScheduler, accountNavigation, rootNavigation, selectRootNavigation, type AppNavigationSnapshot, type RootTabId } from "./rootNavigation"
import { ActionGate, LatestWriteQueue } from "./actionState"
import { configureQaRuntimeControls, recordQaAction, recordQaLifecycle, recordQaNavigation } from "./qaRuntime"
import { handoffBarcodeScanToManualLookup } from "./barcodeFallback"
import { FoodScanRequestIdentity } from "./foodScanRequest"
import { clearQaTestClock, readQaTestClock, setQaTestClock } from "./qaTestClock"
import { clearMobileTrainingSetupDraft, readMobileTrainingSetupDraft, writeMobileTrainingSetupDraft } from "./trainingSetupDraftStorage"

const LazyPostWorkoutReviewFlow = lazy(() => import("@kryvio/product-ui/post-workout-review").then((module) => ({ default: module.PostWorkoutReviewFlow })))

type Locale = SupportedLocale
type Tab = RootTabId | "more"
type TrainingView = "today" | "plans" | "history"
type MoreView = "hub" | "devices" | "community" | "premium" | "profile" | "feedback" | "supplements" | LegalDocumentKind
type TemplateEditor = { id?: string; name: string; activityType: ActivityType; durationMin: number; exercises: WorkoutExerciseDraft[]; favorite: boolean }
type TrainingAdaptationContext = { planId: string; planVersion: number; sessionId: string }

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
    sync: "Synchronisieren", connect: "Health verbinden", syncing: "Health wird synchronisiert", synced: "Sync abgeschlossen",
    denied: "Berechtigungen fehlen oder wurden widerrufen.", unavailable: "Health Connect ist auf diesem Gerät nicht verfügbar.",
    offline: "Offline gespeichert. Kryvio sendet beim nächsten Start erneut.", upgrade: "Device Sync ist mit Pro oder Ultra verfügbar.",
    nutritionTitle: "Fuel für deinen Tag", nutritionBody: "Suche weltweit oder erfasse ein Produkt per Barcode.",
    searchFood: "Lebensmittel oder Marke suchen", search: "Suchen", scanBarcode: "Barcode scannen", scanBody: "EAN oder UPC automatisch erkennen",
    scanning: "Barcode ruhig halten", confirming: "Automatische Prüfung läuft", scanTimeout: "Kein Barcode erkannt. Halte ihn vollständig in den Rahmen und versuche es erneut.", cameraDenied: "Kamerazugriff fehlt. Erlaube ihn in den Android-Einstellungen.", scanFailed: "Scanner konnte nicht gestartet werden.", noMeals: "Noch nichts erfasst",
    noMealsBody: "Starte mit deiner ersten Mahlzeit.",
    calories: "Kalorien", protein: "Protein", grams: "Gramm", meals: "Mahlzeiten", todayLogged: "Heute erfasst", saveMeal: "Mahlzeit speichern",
    productNotFound: "Kein passendes Produkt gefunden.", noResults: "Keine Treffer. Versuche Marke, Produktname oder Grundzutat.", cancel: "Abbrechen",
    cookbook: "Kochbuch", recoveryFuel: "Recovery Fuel", fuelBody: "Kryvio passt diese Mahlzeit an deinen Körperzustand und Tagesplan an.", illustrative: "Beispielbild",
    ingredients: "Zutaten", preparation: "Zubereitung", favoriteRecipe: "Favorit speichern", removeFavorite: "Favorit entfernen", macrosWithPro: "Makros mit Pro", macrosPending: "Nährwerte werden aktualisiert",
    proteinOpen: "g Protein offen", trainingMatch: "Passend zum heutigen Training", recoveryMatch: "Unterstützt deinen Recovery-Fokus", planMatch: "Passt zu deinem heutigen Plan",
    trainingTitle: "Heutiges Training", trainingBody: "Dein Plan und die aktuelle Anpassung.",
    trainingToday: "Heute", plans: "Pläne", history: "Verlauf", recommended: "Empfohlen für heute", start: "Training starten",
    continue: "Fortsetzen", pause: "Pausieren", finish: "Abschließen", noPlans: "Noch kein Trainingsplan gespeichert.",
    noPlansBody: "Schließe die Kalibrierung ab oder erstelle einen Plan. Danach ist er hier wiederverwendbar.",
    noHistory: "Noch keine abgeschlossene Session.", noHistoryBody: "Deine abgeschlossenen Trainings erscheinen hier mit Dauer und Belastung.", incomplete: "Unvollständig",
    explicit: "Keine Session startet ohne deine Aktion.", focusedSession: "Fokussierte Session", minutes: "Minuten",
    createPlan: "Plan erstellen", editPlan: "Plan bearbeiten", planName: "Planname", activity: "Aktivität",
    strength: "Kraft", run: "Laufen", ride: "Radfahren", mobility: "Mobility", cardio: "Freies Cardio",
    savePlan: "Plan speichern",
    duplicate: "Duplizieren", favorite: "Favorit", delete: "Löschen", activeExists: "Eine Session läuft bereits.", pauseTraining: "Training pausieren und Beschwerden abklären", trainingBlocked: "Training wurde wegen deiner heutigen Angaben gestoppt. Pausiere und hole bei starken, neuen oder zunehmenden Beschwerden medizinische Einschätzung ein.", noSafeExercises: "Alle Übungen dieses Plans belasten einen markierten Bereich. Wähle Mobility oder einen anderen Plan.",
    sessionSaved: "Session gespeichert", rpe: "RPE", weight: "Gewicht", reps: "Wdh.", addSet: "Satz hinzufügen", completeSet: "Satz abschließen", reopenSet: "Satz wieder öffnen",
    distance: "Distanz", effort: "Belastung", caloriesActive: "Aktive kcal", avgHeartRate: "Ø Herzfrequenz", confirmDelete: "Plan wirklich löschen?",
    coachTitle: "Coach", coachBody: "Dein Tagesstatus, Erklärungen und bestätigbare Aktionen.",
    ask: "Frage zu Training, Ernährung oder Recovery", send: "Coach fragen", quickQuestions: "Schnell fragen",
    promptRecovery: "Wie soll ich heute trainieren?", promptFood: "Was fehlt mir heute noch?", promptTraining: "Passe mein Training an meine Recovery an.",
    coachPrivacy: "Vorschläge werden nie ungefragt übernommen.", mealsContext: "Mahlzeiten heute", recoveryContext: "Erholungsstatus",
    devices: "Geräte & Datenschutz", deviceBody: "Gesundheitsdaten bleiben unter deiner Kontrolle.", privacy: "Rohdaten bleiben auf dem Gerät. Kryvio synchronisiert nur tägliche Summaries.",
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
    sync: "Sync", connect: "Connect health", syncing: "Syncing health", synced: "Sync complete",
    denied: "Permissions are missing or were revoked.", unavailable: "Health Connect is unavailable on this device.",
    offline: "Saved offline. Kryvio will retry on the next app start.", upgrade: "Device Sync is available with Pro or Ultra.",
    nutritionTitle: "Fuel your day", nutritionBody: "Search globally or capture a product by barcode.",
    searchFood: "Search food or brand", search: "Search", scanBarcode: "Scan barcode", scanBody: "Detect EAN or UPC automatically",
    scanning: "Hold barcode steady", confirming: "Automatic verification in progress", scanTimeout: "No barcode detected. Keep it fully inside the frame and try again.", cameraDenied: "Camera access is missing. Allow it in Android settings.", scanFailed: "The scanner could not be started.", noMeals: "Nothing logged yet",
    noMealsBody: "Start with your first meal.",
    calories: "Calories", protein: "Protein", grams: "Grams", meals: "Meals", todayLogged: "Logged today", saveMeal: "Save meal",
    productNotFound: "No matching product found.", noResults: "No results. Try a brand, product name or staple food.", cancel: "Cancel",
    cookbook: "Cookbook", recoveryFuel: "Recovery Fuel", fuelBody: "Kryvio matches this meal to your body state and daily plan.", illustrative: "Illustrative",
    ingredients: "Ingredients", preparation: "Preparation", favoriteRecipe: "Save favorite", removeFavorite: "Remove favorite", macrosWithPro: "Macros with Pro", macrosPending: "Nutrition values are updating",
    proteinOpen: "g protein remaining", trainingMatch: "Matched to today's training", recoveryMatch: "Supports your recovery focus", planMatch: "Fits today's plan",
    trainingTitle: "Today's training", trainingBody: "Your plan and its current adjustment.",
    trainingToday: "Today", plans: "Plans", history: "History", recommended: "Recommended today", start: "Start training",
    continue: "Continue", pause: "Pause", finish: "Finish", noPlans: "No training plan saved yet.",
    noPlansBody: "Complete calibration or create a plan. It will be reusable here.",
    noHistory: "No completed session yet.", noHistoryBody: "Completed workouts appear here with duration and load.", incomplete: "Incomplete",
    explicit: "No session starts without your action.", focusedSession: "Focused session", minutes: "Minutes",
    createPlan: "Create plan", editPlan: "Edit plan", planName: "Plan name", activity: "Activity",
    strength: "Strength", run: "Run", ride: "Ride", mobility: "Mobility", cardio: "Free cardio",
    savePlan: "Save plan",
    duplicate: "Duplicate", favorite: "Favorite", delete: "Delete", activeExists: "A session is already active.", pauseTraining: "Pause training and review your symptoms", trainingBlocked: "Training was stopped because of today's information. Pause and seek medical assessment for severe, new, or worsening symptoms.", noSafeExercises: "Every exercise in this plan loads a selected area. Choose mobility or another plan.",
    sessionSaved: "Session saved", rpe: "RPE", weight: "Weight", reps: "Reps", addSet: "Add set", completeSet: "Complete set", reopenSet: "Reopen set",
    distance: "Distance", effort: "Effort", caloriesActive: "Active kcal", avgHeartRate: "Avg heart rate", confirmDelete: "Delete this plan?",
    coachTitle: "Coach", coachBody: "Your day status, explanations, and confirmable actions.",
    ask: "Ask about training, food or recovery", send: "Ask coach", quickQuestions: "Quick questions",
    promptRecovery: "How should I train today?", promptFood: "What am I missing today?", promptTraining: "Adapt my training to my recovery.",
    coachPrivacy: "Suggestions are never applied without confirmation.", mealsContext: "Meals today", recoveryContext: "Recovery status",
    devices: "Devices & Privacy", deviceBody: "Your health data stays under your control.", privacy: "Raw records stay on device. Kryvio syncs daily summaries only.",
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
    sync: "Senkronize et", connect: "Health'i bağla", syncing: "Health senkronize ediliyor", synced: "Senkronizasyon tamamlandı",
    denied: "İzinler eksik veya iptal edildi.", unavailable: "Health Connect bu cihazda kullanılamıyor.",
    offline: "Çevrimdışı kaydedildi. Kryvio sonraki açılışta tekrar dener.", upgrade: "Device Sync Pro veya Ultra ile kullanılabilir.",
    nutritionTitle: "Gününü besle", nutritionBody: "Dünya çapında ara veya barkodla ürün ekle.",
    searchFood: "Yiyecek veya marka ara", search: "Ara", scanBarcode: "Barkod tara", scanBody: "EAN veya UPC'yi otomatik algıla",
    scanning: "Barkodu sabit tut", confirming: "Otomatik doğrulama sürüyor", scanTimeout: "Barkod algılanmadı. Tamamını çerçevede tutup yeniden dene.", cameraDenied: "Kamera erişimi yok. Android ayarlarından izin ver.", scanFailed: "Tarayıcı başlatılamadı.", noMeals: "Henüz bir şey kaydedilmedi",
    noMealsBody: "İlk öğününle başla.",
    calories: "Kalori", protein: "Protein", grams: "Gram", meals: "Öğün", todayLogged: "Bugün kaydedilen", saveMeal: "Öğünü kaydet",
    productNotFound: "Eşleşen ürün bulunamadı.", noResults: "Sonuç yok. Marka, ürün adı veya temel gıda dene.", cancel: "İptal",
    cookbook: "Yemek Kitabı", recoveryFuel: "Toparlanma Yakıtı", fuelBody: "Kryvio bu öğünü vücut durumuna ve günlük planına göre eşleştirir.", illustrative: "Temsili",
    ingredients: "Malzemeler", preparation: "Hazırlama", favoriteRecipe: "Favoriye ekle", removeFavorite: "Favoriden çıkar", macrosWithPro: "Makrolar Pro ile", macrosPending: "Besin değerleri güncelleniyor",
    proteinOpen: "g protein kaldı", trainingMatch: "Bugünkü antrenmana uygun", recoveryMatch: "Toparlanma odağını destekler", planMatch: "Bugünkü planına uygun",
    trainingTitle: "Bugünkü antrenman", trainingBody: "Planın ve güncel ayarlaması.",
    trainingToday: "Bugün", plans: "Planlar", history: "Geçmiş", recommended: "Bugün önerilen", start: "Antrenmanı başlat",
    continue: "Devam et", pause: "Duraklat", finish: "Bitir", noPlans: "Henüz kayıtlı antrenman planı yok.",
    noPlansBody: "Kalibrasyonu tamamla veya plan oluştur. Burada tekrar kullanabilirsin.",
    noHistory: "Henüz tamamlanan seans yok.", noHistoryBody: "Tamamlanan antrenmanların süre ve yük ile burada görünür.", incomplete: "Tamamlanmadı",
    explicit: "Senin eylemin olmadan hiçbir seans başlamaz.", focusedSession: "Odaklı seans", minutes: "Dakika",
    createPlan: "Plan oluştur", editPlan: "Planı düzenle", planName: "Plan adı", activity: "Aktivite",
    strength: "Kuvvet", run: "Koşu", ride: "Bisiklet", mobility: "Mobility", cardio: "Serbest kardiyo",
    savePlan: "Planı kaydet",
    duplicate: "Çoğalt", favorite: "Favori", delete: "Sil", activeExists: "Zaten aktif bir seans var.", pauseTraining: "Antrenmana ara ver ve şikayetlerini değerlendir", trainingBlocked: "Bugünkü bilgilerin nedeniyle antrenman durduruldu. Şiddetli, yeni veya artan şikayetlerde antrenmana ara ver ve tıbbi değerlendirme al.", noSafeExercises: "Bu plandaki tüm egzersizler seçilen bir bölgeyi yüklüyor. Mobility veya başka bir plan seç.",
    sessionSaved: "Seans kaydedildi", rpe: "RPE", weight: "Ağırlık", reps: "Tekrar", addSet: "Set ekle", completeSet: "Seti tamamla", reopenSet: "Seti yeniden aç",
    distance: "Mesafe", effort: "Efor", caloriesActive: "Aktif kcal", avgHeartRate: "Ort. nabız", confirmDelete: "Bu plan silinsin mi?",
    coachTitle: "Koç", coachBody: "Günlük durumun, açıklamalar ve onaylanabilir eylemler.",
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
  const [localeSnapshot, setLocaleSnapshot] = useState(() => createLocalePresentationSnapshot(resolveMobileLocale({ userId: null, device: browserDeviceLanguages() })))
  const locale = localeSnapshot.locale
  const commitLocale = useCallback((next: Locale) => {
    setLocaleSnapshot((current) => commitLocalePresentation(current, next))
  }, [])
  const c = copy[locale]
  const foundation = getFoundationCopy(locale)
  const [session, setSession] = useState<Session | null>(null)
  const [data, setData] = useState<MobileData | null>(null)
  const [cachedToday, setCachedToday] = useState<MobileTodayCache | null>(null)
  const [loading, setLoading] = useState(true)
  const [bootstrapError, setBootstrapError] = useState<MobileBootstrapError | null>(null)
  const [bootstrapRetryBusy, setBootstrapRetryBusy] = useState(false)
  const [reconnectNotice, setReconnectNotice] = useState<{ id: number; context: "today_refresh" | "recovery_refresh" } | null>(null)
  const [navigation, setNavigation] = useState<AppNavigationSnapshot>(() => rootNavigation("today"))
  const rootNavigationSchedulerRef = useRef(new RootNavigationScheduler())
  const tab: Tab = navigation.surface === "root" ? navigation.tabId : "more"
  const setTab = useCallback((next: Tab) => {
    if (next === "more") {
      recordQaNavigation("account", "pending")
      rootNavigationSchedulerRef.current.cancel()
      setNavigation((current) => accountNavigation(current.surface === "root" ? current.tabId : current.returnTabId))
      recordQaNavigation("account", "success")
      return
    }
    recordQaNavigation(next, "pending")
    rootNavigationSchedulerRef.current.request(next, (tabId) => {
      setNavigation((current) => selectRootNavigation(current, tabId))
      recordQaNavigation(tabId, "success")
    })
  }, [])
  const [moreView, setMoreView] = useState<MoreView>("hub")
  const [legalReturnView, setLegalReturnView] = useState<"premium" | "profile">("profile")
  const [authFlow, setAuthFlow] = useState<"default" | "update_password">("default")
  const [syncing, setSyncing] = useState(false)
  const [healthRead, setHealthRead] = useState<NativeHealthReadState>({ phase: "idle", snapshot: null })
  const [message, setMessage] = useState("")
  const [lastSync, setLastSync] = useState("")
  const [pendingOperations, setPendingOperations] = useState(0)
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
  const bootstrapCoordinatorRef = useRef(new BootstrapCoordinator())
  const bootstrapRetryFlightRef = useRef<Promise<void> | null>(null)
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

  useLayoutEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = "ltr"
    document.documentElement.dataset.kryvioLocale = locale
  }, [locale])

  useEffect(() => () => rootNavigationSchedulerRef.current.cancel(), [])

  useEffect(() => {
    let active = true
    void platformCapabilities.storage.get("kryvio-locale").then((value) => {
      if (!active) return
      storedLocaleRef.current = isSupportedLocale(value) ? value : null
      commitLocale(resolveMobileLocale({
        userId: latestSessionRef.current?.user.id ?? null,
        selected: selectedLocaleRef.current,
        profile: profileLocaleRef.current,
        stored: storedLocaleRef.current,
        device: browserDeviceLanguages(),
      }))
    })
    return () => { active = false }
  }, [commitLocale])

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
    commitLocale(next)
    void platformCapabilities.storage.set("kryvio-locale", next)
  }

  function acceptSession(next: Session | null) {
    const previousUserId = latestSessionRef.current?.user.id ?? null
    const nextUserId = next?.user.id ?? null
    if (previousUserId !== nextUserId) {
      selectedLocaleRef.current = null
      profileLocaleRef.current = null
      latestDataRef.current = null
      setData(null)
      setCachedToday(null)
      setBootstrapError(null)
      bootstrapCoordinatorRef.current.clear()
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
    if (!sessionAtStart) { setData(null); setCachedToday(null); setBootstrapError(null); setHealthRead({ phase: "idle", snapshot: null }); return }

    const sessionToken = sessionAtStart.access_token
    void bootstrapCoordinatorRef.current.run({
      key: sessionToken,
      readCache: async () => {
        const cache = await readMobileTodayCache(platformCapabilities.storage, currentAccountStorageScope(sessionAtStart.user.id))
        if (!cache?.requiresAal2) return cache
        if (!supabase) return null
        const assurance = await withOperationDeadline(supabase.auth.mfa.getAuthenticatorAssuranceLevel()).catch(() => null)
        return assurance && !assurance.error && assurance.data.currentLevel === "aal2" ? cache : null
      },
      loadNetwork: async () => {
        const next = await refreshRef.current(sessionAtStart)
        if (!next.mfaRequired && next.betaAccess.granted && latestSessionTokenRef.current === sessionToken) {
          schedulePostBootstrap(next, latestSessionRef.current ?? sessionAtStart)
        }
        return next
      },
      isCurrent: () => latestSessionTokenRef.current === sessionToken && latestSessionRef.current?.user.id === sessionAtStart.user.id && latestDataRef.current === null,
      onCache: (cache) => setCachedToday(cache),
    }).catch(() => undefined)

    let appListener: Awaited<ReturnType<typeof CapacitorApp.addListener>> | undefined
    void CapacitorApp.addListener("appStateChange", ({ isActive }) => {
      recordQaLifecycle(isActive ? "app-resume" : "app-background", isActive ? "pending" : "success")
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
            .then(async (next) => {
              if (next.mfaRequired || !next.betaAccess.granted) return undefined
              await flushOfflineOperations(fresh)
              if (latestSessionTokenRef.current !== fresh.access_token) return undefined
              setPendingOperations(await pendingOfflineOperations(fresh.user.id))
              return synchronizeRef.current(false, true, fresh, next.wearableConsent)
            })
        })
        .then(() => recordQaLifecycle("app-resume", "success", "success"))
        .catch((error) => {
          recordQaLifecycle("app-resume", isOperationTimeout(error) ? "timed_out" : "error", isOperationTimeout(error) ? "timed_out" : "error")
        })
    }).then((listener) => { appListener = listener })
    return () => { void appListener?.remove() }
  }, [session?.access_token])

  function schedulePostBootstrap(next: MobileData, activeSession: Session) {
    window.setTimeout(() => {
      if (latestSessionTokenRef.current !== activeSession.access_token) return
      void (async () => {
        await flushOfflineOperations(activeSession)
        if (latestSessionTokenRef.current !== activeSession.access_token) return
        setPendingOperations(await pendingOfflineOperations(activeSession.user.id))
        await synchronizeRef.current(false, true, activeSession, next.wearableConsent)
      })().catch(() => undefined)
    }, 0)
  }

  useEffect(() => {
    if (contentRef.current) contentRef.current.scrollTop = 0
  }, [tab, moreView])

  useEffect(() => {
    if (!reconnectNotice) return
    const timer = window.setTimeout(() => {
      setReconnectNotice((current) => current?.id === reconnectNotice.id ? null : current)
    }, 3600)
    return () => window.clearTimeout(timer)
  }, [reconnectNotice])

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

  useNativeBackHandler(quickAddOpen, () => setQuickAddOpen(false), "sheet")
  useNativeBackHandler(tab === "more", () => {
    if (isLegalMoreView(moreView)) setMoreView(legalReturnView)
    else if (moreView !== "hub") setMoreView("hub")
    else setTab(navigation.surface === "account" ? navigation.returnTabId : "today")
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
      markStartup("bootstrap_start")
      try {
        const next = await loadMobileData(activeSession)
        if (latestSessionTokenRef.current === activeSession.access_token) {
          latestDataRef.current = next
          setData(next)
          setCachedToday(null)
          setBootstrapError(null)
          void writeMobileTodayCache(platformCapabilities.storage, currentAccountStorageScope(activeSession.user.id), next).catch(() => undefined)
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
        commitLocale(resolvedLocale)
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
          if (latestSessionTokenRef.current === activeSession.access_token) setCachedToday(null)
        }
        if (latestSessionTokenRef.current === activeSession.access_token) {
          setBootstrapError(failure)
          setMessage(c.loadError)
        }
        throw failure
      } finally {
        markStartup("bootstrap_end")
      }
    })()
    refreshFlightRef.current = { token: activeSession.access_token, promise }
    const clearFlight = () => {
      if (refreshFlightRef.current?.promise === promise) refreshFlightRef.current = null
    }
    void promise.then(clearFlight, clearFlight)
    return promise
  }

  function retryBootstrap(context: "today_refresh" | "recovery_refresh") {
    if (bootstrapRetryFlightRef.current) return bootstrapRetryFlightRef.current
    const activeSession = latestSessionRef.current
    if (!activeSession) return Promise.resolve()
    setBootstrapRetryBusy(true)
    setReconnectNotice(null)
    const retry = refresh(activeSession)
      .then(() => { setReconnectNotice({ id: Date.now(), context }) })
      .catch(() => undefined)
      .finally(() => {
        if (bootstrapRetryFlightRef.current === retry) bootstrapRetryFlightRef.current = null
        setBootstrapRetryBusy(false)
      })
    bootstrapRetryFlightRef.current = retry
    return retry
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
        if (!silent) setMessage(snapshot.hasData ? c.synced : healthReadText(locale).emptyTitle)
        const applied = latestDataRef.current ? applyNativeHealthSync(latestDataRef.current, result) : null
        if (applied) {
          latestDataRef.current = applied
          setData(applied)
          void writeMobileTodayCache(platformCapabilities.storage, currentAccountStorageScope(activeSession.user.id), applied).catch(() => undefined)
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

  useEffect(() => {
    const activeSession = session
    if (!activeSession) {
      configureQaRuntimeControls(null)
      return
    }
    let active = true
    configureQaRuntimeControls({
      offlineQueue: () => offlineOperationDiagnostics(activeSession.user.id),
      testClock: () => readQaTestClock(activeSession.user.id),
      setTestClock: async (instant) => {
        await setQaTestClock(activeSession.user.id, instant)
        if (active) await refreshRef.current(activeSession)
        return readQaTestClock(activeSession.user.id)
      },
      clearTestClock: async () => {
        await clearQaTestClock(activeSession.user.id)
        if (active) await refreshRef.current(activeSession)
        return readQaTestClock(activeSession.user.id)
      },
    })
    void readQaTestClock(activeSession.user.id)
    return () => {
      active = false
      configureQaRuntimeControls(null)
    }
  }, [session?.access_token, session?.user.id])

  async function clearSignedOutAccountData(userId: string) {
    const scope = currentAccountStorageScope(userId)
    await Promise.allSettled([
      clearOfflineOperations(userId),
      clearHealthRetryData(userId),
      clearQaTestClock(userId),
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
        setBootstrapRetryBusy(false)
        setReconnectNotice(null)
        bootstrapRetryFlightRef.current = null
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
        rootNavigationSchedulerRef.current.cancel()
        setNavigation(rootNavigation("today"))
        setMoreView("hub")
        setMessage("")
      },
      stopAuthRefresh() { client?.auth.stopAutoRefresh() },
      clearOfflineQueue: () => clearOfflineOperations(activeSession.user.id),
      clearHealthRetries: () => clearHealthRetryData(activeSession.user.id),
      clearAccountPreferences: async () => {
        await Promise.all([
          clearMobileAccountPreferences(platformCapabilities.storage, scope),
          clearQaTestClock(activeSession.user.id),
        ])
      },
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

  if (!mobileConfigured) return <Centered><LockKeyhole /><h1>Kryvio Native</h1><p>{c.setup}</p></Centered>
  if (loading) return <TodayBootstrapShell locale={locale} />
  if (!session) return <Login locale={locale} externalError={message} />
  if (authFlow === "update_password") return <UpdatePassword locale={locale} onDone={() => setAuthFlow("default")} />
  if (data?.mfaRequired) return <MobileMfaGate locale={locale} onDone={async (verifiedSession) => { acceptSession(verifiedSession); const next = await refresh(verifiedSession); if (next.mfaRequired) throw new MobileBootstrapError("mfa_required", { status: 403, retryable: true }) }} onLogout={() => void logout()} />
  if (!data && cachedToday) return <CachedTodayRoot locale={locale} cache={cachedToday} error={bootstrapError} retryBusy={bootstrapRetryBusy} onRetry={() => retryBootstrap("today_refresh")} />
  if (!data && bootstrapError) return <BootstrapFailure locale={locale} error={bootstrapError} actionBusy={bootstrapRetryBusy} onRetry={() => retryBootstrap("today_refresh")} onLogout={() => void logout()} />
  if (!data) return <TodayBootstrapShell locale={locale} />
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
  const rootTitle = navigation.surface === "root" ? {
    today: c.today,
    nutrition: c.nutrition,
    training: c.training,
    recoveryNav: c.recoveryNav,
    coach: c.coach,
  }[navigation.titleKey] : null
  const tabTitle = rootTitle ?? (moreView === "hub" ? c.more : moreView === "devices" ? c.devices : moreView === "premium" ? c.premium : moreView === "community" ? c.community : moreView === "feedback" ? c.feedback : moreView === "supplements" ? foundation.common.supplements : isLegalMoreView(moreView) ? buildLegalDocument(moreView, locale, mobileLegalProvider).title : c.profile)
  const contentTransitionKey = navigation.surface === "root" ? navigation.contentKey : `${navigation.contentKey}:${moreView}`
  const syncPresentation = nativeSyncPresentation({ data, locale, healthRead, syncing, pendingOperations, message, offlineMessage: c.offline, loadErrorMessage: c.loadError, lastSync })

  return (
    <main
      className="native-shell"
      data-kryvio-locale={locale}
      data-kryvio-locale-revision={localeSnapshot.revision}
      data-navigation-key={navigation.contentKey}
      data-root-route={navigation.route}
      data-root-tab={navigation.surface === "root" ? navigation.tabId : undefined}
      data-screen-id={navigation.surface === "root" ? navigation.tabId : moreView}
    >
      {navigation.surface === "root"
        ? <RootTopBar
            className="native-foundation-topbar"
            title={tabTitle}
            navigationKey={navigation.contentKey}
            status={<span className={`native-sync-dot ${syncPresentation.tone}`} title={syncPresentation.label} aria-label={syncPresentation.label}><i /></span>}
            quickAction={<IconButton data-kryvio-action="quick-add:open" label={foundation.actions.quickAdd} onClick={() => setQuickAddOpen(true)}><TabPlus weight="bold" /></IconButton>}
            accountAction={<IconButton data-kryvio-action="account:open" label={foundation.actions.openAccount} onClick={() => { setTab("more"); setMoreView("hub") }}><TabUser weight="duotone" /></IconButton>}
          />
        : <DetailTopBar
            className="native-foundation-topbar"
            title={tabTitle}
            backLabel={foundation.actions.back}
            onBack={() => { if (isLegalMoreView(moreView)) setMoreView(legalReturnView); else if (moreView !== "hub") setMoreView("hub"); else setTab(navigation.surface === "account" ? navigation.returnTabId : "today") }}
          />}
      <div className="native-content" ref={contentRef}><ScreenTransition transitionKey={contentTransitionKey}>
        {navigation.surface === "root"
          ? <Suspense fallback={<RootTabContentSkeleton locale={locale} tabId={navigation.tabId} />}>
              {navigation.tabId === "today" && <TodayScreen session={session} data={data} bootstrapError={bootstrapError} retryBusy={bootstrapRetryBusy} reconnected={reconnectNotice?.context === "today_refresh"} copy={c} locale={locale} briefingLaunch={briefingLaunch} onBriefingLaunchHandled={clearBriefingLaunch} onSync={() => void synchronize(false)} onConnect={() => { if (!data?.wearableConsent.granted) { setTab("more"); setMoreView("devices"); return }; void synchronize(true) }} onRefresh={() => retryBootstrap("today_refresh")} onNutrition={() => setTab("nutrition")} onTraining={() => setTab("training")} onWeight={() => { setTab("more"); setMoreView("profile") }} onSupplements={() => { setTab("more"); setMoreView("supplements") }} onReview={() => { if (data?.betaReview.eligible) void recordMobileDailyEvent(session, { event: "beta_review_viewed", locale, day: data.betaReview.day }).catch(() => undefined); setTab("more"); setMoreView("feedback") }} />}
              {navigation.tabId === "nutrition" && <NutritionScreen session={session} data={data} copy={c} locale={locale} quickAction={nutritionQuickAction} onRefresh={() => void refresh().catch(() => undefined)} onPremium={() => { setTab("more"); setMoreView("premium") }} />}
              {navigation.tabId === "training" && <TrainingScreen session={session} data={data} copy={c} locale={locale} onRefresh={() => refresh().catch(() => undefined)} />}
              {navigation.tabId === "recovery" && <RecoveryMobileScreen session={session} data={data} bootstrapError={bootstrapError} retryBusy={bootstrapRetryBusy} reconnected={reconnectNotice?.context === "recovery_refresh"} copy={c} locale={locale} openCheckInKey={recoveryQuickCheckIn} onRefresh={() => retryBootstrap("recovery_refresh")} onConnect={() => { setTab("more"); setMoreView("devices") }} onPremium={() => { setTab("more"); setMoreView("premium") }} onNavigate={(route) => {
                if (route.includes("nutrition")) setTab("nutrition")
                else if (route.includes("workout")) setTab("training")
                else if (route.includes("connect")) { setTab("more"); setMoreView("devices") }
                else if (route.includes("profile")) { setTab("more"); setMoreView("profile") }
                else setTab("today")
              }} />}
              {navigation.tabId === "coach" && <CoachScreen session={session} data={data} copy={c} locale={locale} onRefresh={() => void refresh().catch(() => undefined)} onPremium={() => { setTab("more"); setMoreView("premium") }} onNavigate={(route) => setTab(route.includes("nutrition") ? "nutrition" : route.includes("workout") ? "training" : "today")} />}
            </Suspense>
          : <>
              {moreView === "hub" && <MoreHub locale={locale} data={data} onOpen={setMoreView} onLogout={() => void logout()} />}
              {moreView === "devices" && <MoreScreen session={session} data={data} copy={c} locale={locale} healthRead={healthRead} lastSync={lastSync} message={message} syncing={syncing} onSync={() => void synchronize(false)} onConnect={() => void synchronize(true)} onRefresh={() => void refresh().catch(() => undefined)} onLogout={() => void logout()} />}
              {moreView === "premium" && <MembershipScreen session={session} data={data} locale={locale} onRefresh={() => void refresh().catch(() => undefined)} onOpenLegal={(kind) => { setLegalReturnView("premium"); setMoreView(kind) }} />}
              {moreView === "profile" && <ProfileSettingsScreen session={session} data={data} locale={locale} onLocale={selectLocale} onRefresh={() => void refresh().catch(() => undefined)} onOpenLegal={(kind) => { setLegalReturnView("profile"); setMoreView(kind) }} onMembership={() => setMoreView("premium")} onDevices={() => setMoreView("devices")} onLogout={() => void logout()} />}
              {moreView === "community" && <CommunityMobileScreen session={session} locale={locale} />}
              {moreView === "feedback" && <FeedbackMobileScreen session={session} locale={locale} reviewMode={Boolean(data?.betaReview.eligible)} reviewDay={data?.betaReview.day ?? 0} onSubmitted={() => void refresh().catch(() => undefined)} />}
              {moreView === "supplements" && <SupplementsMobileScreen session={session} data={data} locale={locale} onRefresh={() => void refresh().catch(() => undefined)} />}
              {isLegalMoreView(moreView) && <section className="screen secondary-screen"><LegalDocument kind={moreView} locale={locale} provider={mobileLegalProvider} onBack={() => setMoreView(legalReturnView)} showBack={false} /></section>}
            </>}
      </ScreenTransition></div>
      {navigation.surface === "root" && !quickAddOpen && <BottomNavigation navigationKey={navigation.contentKey} className="native-foundation-nav" label="Kryvio" items={[
        { id: "today", label: foundation.navigation.today, active: navigation.tabId === "today", icon: <KryvioGlyph name="today" size={24} />, onSelect: () => setTab("today") },
        { id: "nutrition", label: foundation.navigation.nutrition, active: navigation.tabId === "nutrition", icon: <KryvioGlyph name="nutrition" size={24} />, onSelect: () => setTab("nutrition") },
        { id: "training", label: foundation.navigation.training, active: navigation.tabId === "training", icon: <KryvioGlyph name="training" size={24} />, onSelect: () => setTab("training") },
        { id: "recovery", label: foundation.navigation.recovery, active: navigation.tabId === "recovery", icon: <KryvioGlyph name="recovery" size={24} />, onSelect: () => setTab("recovery") },
        { id: "coach", label: foundation.navigation.coach, active: navigation.tabId === "coach", icon: <KryvioGlyph name="coach" size={24} />, onSelect: () => setTab("coach") },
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

function CachedTodayRoot({ locale, cache, error, retryBusy, onRetry }: { locale: Locale; cache: MobileTodayCache; error: MobileBootstrapError | null; retryBusy: boolean; onRetry: () => void }) {
  const c = copy[locale]
  const foundation = getFoundationCopy(locale)
  const dailyView = useMemo(() => buildDailyIntelligenceView({
    truth: cache.payload.truth,
    presentationLocale: locale,
    dashboard: cache.payload.dashboard,
    workoutTemplates: cache.payload.workoutTemplates,
    workoutDisplayLocale: locale,
    supplements: cache.payload.supplements,
    intelligenceActivity: cache.payload.intelligenceActivity,
    now: new Date(),
  }), [cache, locale])

  useLayoutEffect(() => {
    markStartup("app_shell")
    markStartup("first_meaningful_content")
    markStartup("today_decision")
    markStartup("interactive")
  }, [])

  const stateKind = error
    ? classifyProductState(error, { online: error.code === "offline" ? false : true, fallback: "data_error" })
    : "stale"
  const staleLabel = getProductStatePresentation({ locale, context: "today_refresh", kind: "stale" }).title

  return <main className="native-shell native-cached-shell" data-kryvio-locale={locale} data-bootstrap-source="cache">
    <RootTopBar
      className="native-foundation-topbar"
      title={c.today}
      status={<span className="native-sync-dot attention" title={staleLabel} aria-label={staleLabel}><i /></span>}
      accountAction={<span className="native-bootstrap-icon-skeleton" aria-hidden="true" />}
    />
    <div className="native-content">
      <RootContent className="native-today-root native-cached-today">
        <section className="kui-daily-experience">
          <TimeAwareGreeting greeting={dailyView.greeting} />
          <ProductStateNotice locale={locale} context="today_refresh" compact layout="inline" kind={stateKind} detail={formatProductStateFreshness(locale, cache.payload.truth.lastUpdatedAt || cache.storedAt)} onAction={onRetry} actionBusy={retryBusy} />
          <DailyDecisionHero decision={dailyView.decision} locale={locale} adaptive={dailyView.adaptiveExperience} primaryDisabled onPrimary={onRetry} />
          <ReadinessSummary readiness={dailyView.readiness} locale={locale} />
          <DailyPlanGroup rows={dailyView.dailyPlan} locale={locale} disabled onOpen={() => undefined} />
        </section>
      </RootContent>
    </div>
    <div className="native-bootstrap-nav-skeleton" aria-label={foundation.navigation.today}>{Array.from({ length: 5 }, (_, index) => <i key={index} aria-hidden="true" />)}</div>
  </main>
}

function BootstrapFailure({ locale, error, actionBusy, onRetry, onLogout }: { locale: Locale; error: MobileBootstrapError; actionBusy: boolean; onRetry: () => void; onLogout: () => void }) {
  const c = dailyCopy(locale)
  return <main className="native-bootstrap-failure">
    <ProductStateNotice
      locale={locale}
      context="bootstrap"
      compact={false}
      layout="cold"
      kind={classifyProductState(error, { online: error.code === "offline" ? false : true, fallback: "data_error" })}
      onAction={onRetry}
      actionBusy={actionBusy}
      secondaryActionLabel={c.anotherAccount}
      onSecondaryAction={onLogout}
    />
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

function RecoveryMobileScreen({ session, data, bootstrapError, retryBusy, reconnected, copy: c, locale, openCheckInKey, onRefresh, onConnect, onPremium, onNavigate }: { session: Session; data: MobileData; bootstrapError: MobileBootstrapError | null; retryBusy: boolean; reconnected: boolean; copy: Copy; locale: Locale; openCheckInKey: number; onRefresh: () => void; onConnect: () => void; onPremium: () => void; onNavigate: (route: string) => void }) {
  const [analytics, setAnalytics] = useState<AnalyticsPayload>(data.compactTrends)
  const [analyticsLoading, setAnalyticsLoading] = useState(false)
  const [analyticsError, setAnalyticsError] = useState("")
  const [analyticsFailureKind, setAnalyticsFailureKind] = useState<ProductStateKind | null>(null)
  const [checkInOpen, setCheckInOpen] = useState(false)
  const [savingCheckIn, setSavingCheckIn] = useState(false)
  const checkInActionRef = useRef(new ActionGate(recordQaAction))
  const [evidenceOpen, setEvidenceOpen] = useState(false)
  const [trendsOpen, setTrendsOpen] = useState(false)
  const dailyView = useMemo(() => buildDailyIntelligenceView({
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
    now: new Date(),
  }), [data, locale])
  const analyticsRanges = useMemo(() => analyticsRangesForMaxDays(data.capabilities.analyticsMaxDays), [data.capabilities.analyticsMaxDays])
  const subscription = getSubscriptionCopy(locale)

  useEffect(() => { setAnalytics(data.compactTrends) }, [data.compactTrends])
  useEffect(() => { if (openCheckInKey > 0) setCheckInOpen(true) }, [openCheckInKey])
  useEffect(() => { void recordMobileDailyEvent(session, { event: "recovery_opened", locale, action: "recovery" }).catch(() => undefined) }, [locale, session])
  useNativeBackHandler(checkInOpen, () => setCheckInOpen(false), "sheet")
  useNativeBackHandler(evidenceOpen, () => setEvidenceOpen(false), "sheet")

  async function changeRange(range: AnalyticsRange, force = false) {
    if (!analyticsRanges.includes(range) || (!force && range === analytics.range) || analyticsLoading) return
    setAnalyticsLoading(true)
    setAnalyticsError("")
    setAnalyticsFailureKind(null)
    try { setAnalytics(await loadAnalytics(session, range)) }
    catch (error) {
      setAnalyticsError(c.loadError)
      setAnalyticsFailureKind(classifyProductState(error, { online: typeof navigator === "undefined" ? true : navigator.onLine, fallback: "data_error" }))
    }
    finally { setAnalyticsLoading(false) }
  }

  async function saveCheckIn(values: RecoveryCheckInValues) {
    return checkInActionRef.current.run("recovery:check-in-save", async () => {
      setSavingCheckIn(true)
      try {
        await saveMobileCheckIn(session, { ...values, notes: String(data.checkIn?.notes || ""), locale })
        setCheckInOpen(false)
        onRefresh()
      } finally { setSavingCheckIn(false) }
    })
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
    {bootstrapError && <ProductStateNotice locale={locale} context="recovery_refresh" compact layout="inline" kind={classifyProductState(bootstrapError, { online: bootstrapError.code === "offline" ? false : true, fallback: "data_error" })} detail={formatProductStateFreshness(locale, dailyView.lastUpdatedAt)} onAction={onRefresh} actionBusy={retryBusy} />}
    {!bootstrapError && reconnected && <ProductStateNotice locale={locale} context="recovery_refresh" compact layout="inline" kind="reconnected" />}
    <RecoveryHero view={dailyView} onPrimary={openDecision} onWhy={() => {
      setEvidenceOpen(true)
      void recordMobileDailyEvent(session, { event: "recommendation_explanation_opened", locale, action: "recovery" }).catch(() => undefined)
    }} />
    <RecoveryDriverList rows={dailyView.recoveryDrivers} locale={locale} onRepair={repair} />
    <CompactTrendSummary locale={locale} detail={data.capabilities.analyticsMaxDays === 0 ? subscription.gates.analytics.title : analytics.series.readiness.status === "empty" ? dailyCopy(locale).noTrends : dailyCopy(locale).trendAvailable} onOpen={() => setTrendsOpen((value) => !value)} />
    {trendsOpen && <section aria-label={dailyCopy(locale).trends}>{data.capabilities.analyticsMaxDays === 0
      ? <ContextualEntitlementGate locale={locale} feature="analytics" compact onUpgrade={onPremium} />
      : <AnalyticsHub locale={locale} analytics={analytics} loading={analyticsLoading} readinessDisplay={dailyView.readiness.value} ranges={analyticsRanges} onRange={(range) => void changeRange(range)} />}</section>}
    {analyticsError && analyticsFailureKind && <ProductStateNotice locale={locale} context="recovery_refresh" kind={analyticsFailureKind} onAction={() => void changeRange(analytics.range, true)} actionBusy={analyticsLoading} />}
  </section><RecoveryEvidenceSheet open={evidenceOpen} view={dailyView} onClose={() => setEvidenceOpen(false)} onRepair={repair} />{checkInOpen && <MobileCheckInSheet copy={c} locale={locale} initial={data.checkIn} busy={savingCheckIn} onClose={() => setCheckInOpen(false)} onSave={(values) => void saveCheckIn(values).catch(() => undefined)} />}</>
}

function TodayScreen({ session, data, bootstrapError, retryBusy, reconnected, copy: c, locale, briefingLaunch, onBriefingLaunchHandled, onSync, onConnect, onRefresh, onNutrition, onTraining, onWeight, onSupplements, onReview }: { session: Session; data: MobileData | null; bootstrapError: MobileBootstrapError | null; retryBusy: boolean; reconnected: boolean; copy: Copy; locale: Locale; briefingLaunch: { id: number; reason: BriefingLaunchReason } | null; onBriefingLaunchHandled: () => void; onSync: () => void; onConnect: () => void; onRefresh: () => void; onNutrition: () => void; onTraining: () => void; onWeight: () => void; onSupplements: () => void; onReview: () => void }) {
  const [checkInOpen, setCheckInOpen] = useState(false)
  const [savingCheckIn, setSavingCheckIn] = useState(false)
  const checkInActionRef = useRef(new ActionGate(recordQaAction))
  const reflectionActionRef = useRef(new ActionGate(recordQaAction))
  const [reflectionStatus, setReflectionStatus] = useState("")
  const [consentBusy, setConsentBusy] = useState(false)
  const [evidenceOpen, setEvidenceOpen] = useState(false)
  const [briefingOpen, setBriefingOpen] = useState(false)
  const [briefingMode, setBriefingMode] = useState<BriefingPresentationMode>("full")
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
    presentationLocale: locale,
    dashboard: data.dashboard,
    workoutTemplates: data.templates,
    workoutDisplayLocale: locale,
    supplements: {
      completed: data.supplementToday.filter((item) => item.log !== null).length,
      total: data.supplementToday.length,
    },
    intelligenceActivity: data.intelligenceActivity,
    now: new Date(),
    questionDismissed: Boolean(briefingReceipt?.questionDismissedAt),
  }) : null, [briefingReceipt?.questionDismissedAt, data, locale])

  useLayoutEffect(() => {
    if (!dailyView) return
    markStartup("app_shell")
    markStartup("first_meaningful_content")
    markStartup("today_decision")
  }, [dailyView])

  useEffect(() => {
    if (dailyView) markStartup("interactive")
  }, [dailyView])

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
    const significantPreparation = hasUnseenBriefingPreparation(dailyView.prepared, briefingReceipt)
    if (!shouldPresentBriefing({
      reason,
      enabled: data.truth.notificationState.morningBriefingEnabled,
      dayKey: dailyView.dayKey,
      recommendationVersion: dailyView.decision.recommendationVersion,
      receipt: briefingReceipt,
      activeWorkout: Boolean(data.truth.currentWorkout),
      blockingOverlay: checkInOpen || evidenceOpen,
      significantPreparation,
    })) return
    setBriefingMode(resolveBriefingPresentationMode({ dayKey: dailyView.dayKey, receipt: briefingReceipt, significantPreparation }))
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
    const significantPreparation = hasUnseenBriefingPreparation(dailyView.prepared, briefingReceipt)
    setBriefingMode(resolveBriefingPresentationMode({ dayKey: dailyView.dayKey, receipt: briefingReceipt, significantPreparation }))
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
    return checkInActionRef.current.run("today:check-in-save", async () => {
      setSavingCheckIn(true)
      try {
        await saveMobileCheckIn(session, { ...values, notes: String(data?.checkIn?.notes || ""), locale })
        setCheckInOpen(false)
        onRefresh()
      } finally { setSavingCheckIn(false) }
    })
  }
  async function saveReflection(outcome: "followed" | "adjusted" | "missed") {
    if (!data?.checkIn) { setCheckInOpen(true); return }
    const checkIn = data.checkIn
    return reflectionActionRef.current.run("today:evening-reflection", async () => {
      setReflectionStatus("")
      const notes = String(checkIn.notes || "").replace(/\s*\[evening:(followed|adjusted|missed)\]/g, "").trim()
      try {
        await saveMobileCheckIn(session, { sleepHours: Number(checkIn.sleep_hours || 0), energy: Number(checkIn.energy || 3), stress: Number(checkIn.stress || 3), soreness: Number(checkIn.soreness || 3), notes, locale, eveningOutcome: outcome })
        onRefresh()
      } catch (error) {
        setReflectionStatus(c.loadError)
        throw error
      }
    })
  }
  if (!data || !dailyView) return null
  return <>
    <MorningBriefing open={briefingOpen} view={dailyView} mode={briefingMode} onSkip={skipBriefing} onContinue={completeBriefing} onWhy={openEvidence} onQuestion={dailyView.briefingQuestion ? answerBriefingQuestion : undefined} />
    <EvidenceSheet open={evidenceOpen} evidence={dailyView.evidence} readiness={dailyView.readiness} locale={locale} onClose={() => setEvidenceOpen(false)} onRepair={(action) => repairSignal({ repairAction: action })} />
    <RootContent className="native-today-root">
      <section className="kui-daily-experience">
        <TimeAwareGreeting greeting={dailyView.greeting} actionLabel={dailyCopy(locale).openBriefing} actionId="briefing:open" onAction={openBriefingExplicitly} />
        {bootstrapError && <ProductStateNotice locale={locale} context="today_refresh" compact layout="inline" kind={classifyProductState(bootstrapError, { online: bootstrapError.code === "offline" ? false : true, fallback: "data_error" })} detail={formatProductStateFreshness(locale, dailyView.lastUpdatedAt)} onAction={onRefresh} actionBusy={retryBusy} />}
        {!bootstrapError && reconnected && <ProductStateNotice locale={locale} context="today_refresh" compact layout="inline" kind="reconnected" />}
        <DailyDecisionHero decision={dailyView.decision} locale={locale} adaptive={dailyView.adaptiveExperience} onPrimary={primary} onWhy={dailyView.decision.recommendationId ? openEvidence : undefined} />
        <ReadinessSummary readiness={dailyView.readiness} locale={locale} onDetails={() => setEvidenceOpen(true)} />
        <DailyPlanGroup rows={dailyView.dailyPlan} locale={locale} onOpen={(row) => navigateRoute(row.route)} />
        <PlanUpdatedNotice visible={planUpdatedVisible} locale={locale} onOpen={() => { setPlanUpdatedVisible(false); setEvidenceOpen(true) }} />
        <PreparedByKryvio items={dailyView.prepared} locale={locale} onOpen={(item) => {
          void recordMobileDailyEvent(session, { event: "prepared_by_kryvio_opened", locale, action: normalizeDecisionAction(dailyView.decision.category) }).catch(() => undefined)
          if (item.route) navigateRoute(item.route)
        }} />
        <TodaySecondaryDetails primary={dailyView.primarySignals} secondary={dailyView.secondarySignals} evidence={dailyView.evidence} locale={locale} onRepair={repairSignal} onEvidence={openEvidence} />
        {!data.healthConsent.granted && <HealthConsentGate locale={locale} busy={consentBusy} onGrant={async () => { setConsentBusy(true); try { await setMobileHealthConsent(session, true); onRefresh() } finally { setConsentBusy(false) } }} />}
      </section>
      {dailyView.period === "evening" && <section className="evening-review"><div><p className="eyebrow">{c.evening}</p><h2>{c.eveningBody}</h2></div><div>{([{ value: "followed", label: c.followed, icon: Check }, { value: "adjusted", label: c.adjusted, icon: Edit3 }, { value: "missed", label: c.missed, icon: CircleDot }] as const).map(({ value, label, icon: Icon }) => <button key={value} type="button" className={eveningOutcome === value ? "active" : ""} onClick={() => void saveReflection(value).catch(() => undefined)}><Icon />{label}</button>)}</div>{reflectionStatus && <p className="error">{reflectionStatus}</p>}</section>}
      {data.betaReview.eligible && <section className="beta-review-prompt"><div><p className="eyebrow">Closed Beta / {betaReviewCopy[locale].day} {data.betaReview.day}</p><h2>{betaReviewCopy[locale].title}</h2><p>{betaReviewCopy[locale].body}</p></div><button className="primary" type="button" onClick={onReview}><MessageCircle />{betaReviewCopy[locale].action}</button></section>}
    </RootContent>
    {checkInOpen && <MobileCheckInSheet copy={c} locale={locale} initial={data.checkIn} busy={savingCheckIn} onClose={() => setCheckInOpen(false)} onSave={(values) => void saveCheckIn(values).catch(() => undefined)} />}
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
    de: { retry: "Erneut analysieren", retake: "Neues Foto", manualFood: "Manuell erfassen", torch: "Licht", manual: "EAN manuell", lookup: "Prüfen", sourceTitle: "Mahlzeit erfassen", sourceBody: "Nimm ein neues Foto auf oder wähle eine vorhandene Aufnahme.", camera: "Foto aufnehmen", gallery: "Galerie öffnen", reviewTitle: "Mahlzeit prüfen", resultTitle: "Analyse prüfen", feedbackTitle: "Mahlzeiten-Feedback", consentTitle: "Gesundheitsdaten freigeben" },
    en: { retry: "Analyze again", retake: "New photo", manualFood: "Log manually", torch: "Torch", manual: "Enter EAN", lookup: "Look up", sourceTitle: "Capture meal", sourceBody: "Take a new photo or choose an existing image.", camera: "Take photo", gallery: "Open gallery", reviewTitle: "Review meal", resultTitle: "Review analysis", feedbackTitle: "Meal feedback", consentTitle: "Allow health data" },
    tr: { retry: "Yeniden analiz et", retake: "Yeni fotoğraf", manualFood: "Elle ekle", torch: "Işık", manual: "EAN gir", lookup: "Kontrol et", sourceTitle: "Öğünü ekle", sourceBody: "Yeni bir fotoğraf çek veya galeriden bir görsel seç.", camera: "Fotoğraf çek", gallery: "Galeriyi aç", reviewTitle: "Öğünü kontrol et", resultTitle: "Analizi kontrol et", feedbackTitle: "Öğün geri bildirimi", consentTitle: "Sağlık verilerine izin ver" },
  }[locale]
  const [view, setView] = useState<"today" | "cookbook">("today")
  const [query, setQuery] = useState("")
  const [searchOpen, setSearchOpen] = useState(false)
  const [results, setResults] = useState<FoodSearchResult[]>([])
  const [searched, setSearched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [selected, setSelected] = useState<FoodReviewDraft | null>(null)
  const [editingMealId, setEditingMealId] = useState<string | null>(null)
  const [error, setError] = useState("")
  const [flowFailure, setFlowFailure] = useState<{ context: ProductStateContext; kind: ProductStateKind } | null>(null)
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
  const nutritionActionRef = useRef(new ActionGate(recordQaAction))
  const nutritionFlightRef = useRef<Promise<void> | null>(null)
  const foodScanRequestRef = useRef(new FoodScanRequestIdentity())
  const searchInputRef = useRef<HTMLInputElement>(null)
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

  function openFoodSearch() {
    setSearchOpen(true)
    window.requestAnimationFrame(() => searchInputRef.current?.focus())
  }

  function runNutritionAction(actionId: string, operation: () => Promise<void>) {
    if (nutritionFlightRef.current) return nutritionFlightRef.current
    const promise = nutritionActionRef.current.run(actionId, async () => {
      setBusy(true)
      try { await operation() }
      finally { setBusy(false) }
    })
    nutritionFlightRef.current = promise
    const clear = () => {
      if (nutritionFlightRef.current === promise) nutritionFlightRef.current = null
    }
    void promise.then(clear, clear)
    return promise
  }

  useNativeBackHandler(hasDismissibleLayer, () => {
    if (nativeScanning) { void cancelNativeBarcodeScan(); setNativeScanning(false); return }
    if (photoSourceOpen) { setPhotoSourceOpen(false); return }
    if (capturedImage) { closeFoodScan(); return }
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

  async function runSearch() {
    if (query.trim().length < 2) return
    return runNutritionAction("nutrition:search", async () => {
      setError(""); setFlowFailure(null); setSearched(true)
      try {
        const next = await searchFoods(session, query, locale)
        setResults(next)
        if (!next.length) setFlowFailure({ context: "nutrition_search", kind: "no_result" })
      } catch (requestError) {
        setResults([])
        setFlowFailure({ context: "nutrition_search", kind: classifyProductState(requestError, { online: typeof navigator === "undefined" ? true : navigator.onLine }) })
      }
    })
  }
  function submit(event: FormEvent) {
    event.preventDefault()
    void runSearch()
  }
  function viewSavedFoods() {
    setQuery("")
    setResults([])
    setSearched(false)
    setFlowFailure(null)
  }
  async function scan() {
    return runNutritionAction("nutrition:barcode-scan", async () => {
      setNativeScanning(true); setError(""); setFlowFailure(null); setTorchOn(false)
      void nativeBarcodeTorchAvailable().then(setTorchAvailable)
      try {
        const code = await scanNativeBarcode()
        try {
          setEditingMealId(null)
          setSelected(draftFromSearchResult(await lookupBarcode(session, code, locale), "Mittagessen"))
          triggerSemanticHaptic("success")
        }
        catch (lookupError) { setFlowFailure({ context: "barcode", kind: classifyProductState(lookupError, { online: typeof navigator === "undefined" ? true : navigator.onLine }) }) }
      } catch (scanError) {
        const reason = (scanError as Error).message
        if (reason !== "scan_cancelled") setFlowFailure({ context: "barcode", kind: classifyProductState({ code: reason }, { online: typeof navigator === "undefined" ? true : navigator.onLine }) })
      } finally {
        setNativeScanning(false)
      }
    })
  }
  async function submitManualBarcode(event: FormEvent) {
    event.preventDefault()
    const code = manualBarcode.replace(/\D/g, "")
    if (!/^\d{8,14}$/.test(code)) return
    const scanning = nutritionFlightRef.current
    return handoffBarcodeScanToManualLookup(scanning, cancelNativeBarcodeScan, async () => {
      setNativeScanning(false)
      return runNutritionAction("nutrition:barcode-manual", async () => {
        setError(""); setFlowFailure(null)
        try {
          setEditingMealId(null)
          setSelected(draftFromSearchResult(await lookupBarcode(session, code, locale), "Mittagessen"))
          setManualBarcode("")
        } catch (lookupError) {
          setFlowFailure({ context: "barcode", kind: classifyProductState(lookupError, { online: typeof navigator === "undefined" ? true : navigator.onLine }) })
        }
      })
    })
  }
  async function scanPhoto(source?: "camera" | "gallery") {
    if (!data?.healthConsent.granted) { setConsentOpen(true); return }
    if (!source) { setPhotoSourceOpen(true); return }
    return runNutritionAction("nutrition:food-capture", async () => {
      setPhotoSourceOpen(false)
      setError(""); setFlowFailure(null); setFoodScanResult(null)
      try {
        const photo = await platformCapabilities.camera.captureFood(source)
        setCapturedImage(photo.dataUrl)
        await analyzeCapturedFoodUnlocked(photo.dataUrl)
      } catch (scanError) {
        if ((scanError as Error).message !== "camera_cancelled") setFlowFailure({ context: "food_scan", kind: classifyProductState(scanError, { online: typeof navigator === "undefined" ? true : navigator.onLine, fallback: "permission_denied" }) })
      }
    })
  }
  async function analyzeCapturedFood(image: string) {
    if (!image) return
    return runNutritionAction("nutrition:food-analysis", () => analyzeCapturedFoodUnlocked(image))
  }
  async function analyzeCapturedFoodUnlocked(image: string) {
    setError("")
    setFlowFailure(null)
    setFoodScanResult(null)
    setScanDrafts([])
    try {
      const result = await scanFood(session, image, locale, foodScanRequestRef.current.forImage(image))
      if (result.needsRetake || !result.items.length) {
        setFlowFailure({ context: "food_scan", kind: "no_result" })
        return
      }
      setFoodScanResult(result)
      setScanDrafts(result.items.map((item, index) => ({ ...draftFromScanItem(item, "Mittagessen", index), estimatedGrams: item.estimatedGrams })))
      triggerSemanticHaptic("success")
    } catch (scanError) {
      setFlowFailure({ context: "food_scan", kind: classifyProductState(scanError, { online: typeof navigator === "undefined" ? true : navigator.onLine }) })
    }
  }
  async function save() {
    if (!selected) return
    return runNutritionAction("nutrition:meal-save", async () => {
      try {
        const result = editingMealId ? await updateMeal(session, editingMealId, locale, selected) : await addMeal(session, locale, selected.mealType as MealType, [selected])
        setMealFeedback(result.feedback); setSelected(null); setEditingMealId(null); setResults([]); setQuery(""); setSearched(false); onRefresh()
      }
      catch { setError(c.loadError) }
    })
  }
  async function saveFoodScan() {
    if (!scanDrafts.length) return
    return runNutritionAction("nutrition:food-scan-save", async () => {
      try {
        const result = await addMeal(session, locale, "Mittagessen", scanDrafts)
        setMealFeedback(result.feedback); closeFoodScan(); onRefresh()
      } catch { setError(c.loadError) }
    })
  }

  async function answerClarification(answer: string) {
    if (!foodScanResult?.clarification) return
    const resultSnapshot = foodScanResult
    const clarification = foodScanResult.clarification
    return runNutritionAction("nutrition:food-clarification", async () => {
      try {
        const optionId = resultSnapshot.assumption?.options.find((option) => option.label === answer)?.id
        const result = await reconcileFoodScan(session, locale, resultSnapshot, { type: clarification.type, answer, optionId, customGrams: optionId ? undefined : Number(answer) || undefined })
        setFoodScanResult(result)
        setScanDrafts(result.items.map((item, index) => ({ ...draftFromScanItem(item, "Mittagessen", index), estimatedGrams: item.estimatedGrams })))
      } catch { setError(c.loadError) }
    })
  }
  async function rematchDraft(scope: "selected" | "scan", index: number, name: string) {
    return runNutritionAction(`nutrition:food-rematch:${scope}:${index}`, async () => {
      setError("")
      try {
        const payload = await loadFoodReference(session, name, locale)
        if (!payload.nutrientProfile) throw new Error("nutrition_reference_required")
        if (scope === "selected" && selected) setSelected(createFoodReviewDraft({ id: selected.id, name, originalName: name, brand: payload.reference?.brand || selected.brand, barcode: payload.reference?.barcode || selected.barcode, mealType: selected.mealType, grams: selected.grams, profile: payload.nutrientProfile }))
        if (scope === "scan") setScanDrafts((current) => current.map((draft, itemIndex) => itemIndex === index ? { ...createFoodReviewDraft({ id: draft.id, name, originalName: name, brand: payload.reference?.brand || draft.brand, barcode: payload.reference?.barcode || draft.barcode, mealType: draft.mealType, grams: draft.grams, profile: payload.nutrientProfile! }), estimatedGrams: draft.estimatedGrams } : draft))
      } catch { setError(c.loadError) }
    })
  }
  async function removeLoggedMeal(mealId: string) {
    return runNutritionAction("nutrition:meal-delete", async () => {
      setError("")
      try { await deleteMeal(session, mealId); onRefresh() } catch { setError(c.loadError) }
    })
  }
  async function openRecipe(recipe: RecipePreview) {
    if (recipe.locked) { onPremium(); return }
    return runNutritionAction(`nutrition:recipe-open:${recipe.slug}`, async () => {
      try { setRecipeDetail(await loadRecipeDetail(session, String(recipe.slug), locale) as RecipeDetail) } catch { setError(c.loadError) }
    })
  }
  async function toggleRecipeFavorite(recipe: RecipePreview) {
    if (recipe.locked) { onPremium(); return }
    return runNutritionAction(`nutrition:recipe-favorite:${recipe.slug}`, async () => {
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
    })
  }

  function focusSearch() {
    setSearchOpen(true)
    window.requestAnimationFrame(() => searchInputRef.current?.focus())
  }

  function openManualBarcode() {
    setFlowFailure(null)
    setNativeScanning(true)
    window.requestAnimationFrame(() => document.getElementById("native-barcode-input")?.focus())
  }

  function closeFoodScan() {
    foodScanRequestRef.current.clear()
    setCapturedImage("")
    setFoodScanResult(null)
    setScanDrafts([])
    setError("")
    setFlowFailure(null)
  }

  function openManualFood() {
    closeFoodScan()
    focusSearch()
  }

  function retryFlowFailure() {
    if (!flowFailure || busy) return
    if (flowFailure.context === "nutrition_search") { void runSearch(); return }
    if (flowFailure.context === "barcode") { void scan(); return }
    if (capturedImage) void analyzeCapturedFood(capturedImage)
    else void scanPhoto()
  }

  const rootFailure = flowFailure && (!capturedImage || flowFailure.context !== "food_scan") ? flowFailure : null
  const rootFailurePrimary = rootFailure?.context === "nutrition_search" && rootFailure.kind === "offline"
    ? viewSavedFoods
    : rootFailure?.context === "nutrition_search" && rootFailure.kind === "no_result"
      ? focusSearch
      : rootFailure?.context === "barcode" && rootFailure.kind === "no_result"
        ? openManualBarcode
        : retryFlowFailure
  const rootFailureSecondary = rootFailure?.context === "nutrition_search"
    ? rootFailure.kind === "offline" ? retryFlowFailure : viewSavedFoods
    : rootFailure?.context === "barcode"
      ? openManualBarcode
      : openManualFood

  return (
    <section className="screen nutrition-root">
      <NutritionProductHeader locale={locale} calories={totals.calories} caloriesTarget={data?.nutritionToday.targets.calories || 0} protein={totals.protein} proteinTarget={data?.nutritionToday.targets.protein || 0} mealCount={data?.meals.length || 0} nutritionToday={data?.nutritionToday} onFoodScan={() => void scanPhoto()} onBarcode={() => void scan()} onSearch={openFoodSearch} />
      <div className="segmented-control nutrition-tabs" role="tablist">
        <button className={view === "today" ? "active" : ""} onClick={() => setView("today")}><Utensils />{c.today}</button>
        <button className={view === "cookbook" ? "active" : ""} onClick={() => setView("cookbook")}><BookOpen />{c.cookbook}</button>
      </div>
      {view === "today" && <>
      {(searchOpen || query.trim().length > 0 || searched || results.length > 0 || Boolean(error)) && <form className="search-form nutrition-search-form" onSubmit={submit}>
        <Search />
        <input ref={searchInputRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={c.searchFood} />
        <button aria-label={c.search} disabled={busy || query.trim().length < 2}>{busy ? <Loader2 className="spin" /> : <ArrowRight />}</button>
      </form>}
      {error && <p className="error" role="status">{error}</p>}
      {rootFailure && <ProductStateNotice
        locale={locale}
        context={rootFailure.context}
        kind={rootFailure.kind}
        actionLabel={rootFailure.context === "nutrition_search" && rootFailure.kind === "no_result" ? c.search : undefined}
        onAction={rootFailurePrimary}
        onSecondaryAction={rootFailureSecondary}
        actionBusy={busy}
      />}

      {!!results.length && <div className="result-list">{results.map((food) => {
        const display = foodSearchDisplay(food, locale)
        return <button key={food.id} onClick={() => { setEditingMealId(null); setSelected(draftFromSearchResult(food, "Mittagessen")) }}>
          <FoodVisualThumb visual={food.visual || food.nutrientProfile?.visual} name={display.displayName} />
          <span><strong>{display.displayName}</strong>{display.aliasApplied && <small>{display.originalName}</small>}<small>{food.brand || food.sourceLabel} / {food.servingLabel}</small></span>
          <span className="macro">{Math.round(food.calories)} kcal<br />{Math.round(food.protein)} g P</span>
        </button>
      })}</div>}
      {searched && !busy && !results.length && !error && !flowFailure && <EmptyState icon={Search} title={c.noResults} />}

      {Boolean(data?.meals.length) && <><div className="section-heading spaced"><span>{c.todayLogged}</span><small>{new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short" }).format(new Date())}</small></div>
      <div className="meal-list">{(data?.meals || []).map((meal) => {
        const display = persistedMealDisplay(meal, locale)
        return <div key={meal.id}><FoodVisualThumb visual={meal.nutrition_reference?.visual || meal.nutrient_profile?.visual} name={display.displayName} /><button className="meal-open" onClick={() => { setEditingMealId(String(meal.id)); setSelected(draftFromMealRow(meal)) }}><strong>{display.displayName}</strong><small>{meal.brand || "Kryvio"}</small></button><span className="macro">{formatNumber(Number(meal.calories || 0), locale, { maximumFractionDigits: 0 })} kcal<br />{formatNumber(Number(meal.protein || 0), locale, { maximumFractionDigits: 0 })} g P</span><button className="meal-delete" aria-label={c.delete} onClick={() => void removeLoggedMeal(String(meal.id))}><Trash2 /></button></div>
      })}</div>
      {data?.nutritionToday && <NutritionIntelligence locale={locale} today={data.nutritionToday} />}</>}

      {selected && <AppSheet open title={scanRecoveryCopy.reviewTitle} closeLabel={c.cancel} onClose={() => { setSelected(null); setEditingMealId(null) }} className="native-sheet">
        <FoodReviewSheet locale={locale} drafts={[selected]} nutritionToday={data?.nutritionToday || { consumed: { calories: 0, protein: 0, carbs: 0, fat: 0 }, targets: { calories: 0, protein: 0, carbs: 0, fat: 0 }, remaining: { calories: 0, protein: 0, carbs: 0, fat: 0 }, generatedAt: new Date().toISOString() }} busy={busy} allowStoredReference={Boolean(editingMealId)} onDrafts={(drafts) => setSelected(drafts[0] || null)} onRematch={(index, name) => void rematchDraft("selected", index, name)} onSave={() => void save()} />
      </AppSheet>}
      {nativeScanning && <div className="native-scanner-chrome" data-kryvio-overlay="camera" data-overlay-open="true" data-screen-id="barcode-scanner"><div className="scan-frame" /><p>{c.scanning}</p><strong>{c.confirming}</strong><div className="native-scanner-actions">{torchAvailable && <button type="button" data-kryvio-action="barcode:torch" aria-pressed={torchOn} onClick={() => void toggleNativeBarcodeTorch().then(setTorchOn)}><Flashlight />{scanRecoveryCopy.torch}</button>}<button type="button" data-kryvio-action="barcode:cancel" data-kryvio-overlay-close="true" onClick={() => void cancelNativeBarcodeScan()}>{c.cancel}</button></div><form className="native-scanner-manual" onSubmit={(event) => void submitManualBarcode(event)}><label htmlFor="native-barcode-input">{scanRecoveryCopy.manual}</label><div><input id="native-barcode-input" inputMode="numeric" autoComplete="off" value={manualBarcode} onChange={(event) => setManualBarcode(event.target.value.replace(/\D/g, "").slice(0, 14))} /><button type="submit" data-kryvio-action="barcode:manual-lookup" disabled={!/^\d{8,14}$/.test(manualBarcode)}>{scanRecoveryCopy.lookup}</button></div></form></div>}
      </>}

      {photoSourceOpen && <PhotoSourceSheet title={scanRecoveryCopy.sourceTitle} body={scanRecoveryCopy.sourceBody} cameraLabel={scanRecoveryCopy.camera} galleryLabel={scanRecoveryCopy.gallery} closeLabel={c.cancel} onClose={() => setPhotoSourceOpen(false)} onSelect={(source) => void scanPhoto(source)} />}

      {view === "cookbook" && <>
        {recoveryFuel && <section className="recovery-fuel"><button className="recovery-fuel-image" onClick={() => void openRecipe(recoveryFuel)} aria-label={`${c.recoveryFuel}: ${recoveryFuel.title}`}><img src={recoveryFuel.image} alt={recoveryFuel.title} /><span>{c.illustrative}</span></button><div><p className="eyebrow"><HeartPulse />{c.recoveryFuel}</p><h2>{recoveryFuel.title}</h2><p>{recoveryFuelReason}. {c.fuelBody}</p><small>{recoveryFuel.locked ? c.macrosWithPro : hasRecipeMacros(recoveryFuel) ? `${recoveryFuel.calories} kcal · ${recoveryFuel.protein} g P · ${recoveryFuel.minutes} min` : c.macrosPending}</small></div><button className="recovery-fuel-action" onClick={() => void openRecipe(recoveryFuel)} aria-label={recoveryFuel.title}>{recoveryFuel.locked ? <LockKeyhole /> : <ArrowRight />}</button></section>}
        <div className="recipe-grid">{busy && !recipes.length ? <Loader2 className="spin" /> : recipes.map((recipe) => <button key={recipe.slug} onClick={() => void openRecipe(recipe)}><span className="recipe-image"><img src={recipe.image} alt={recipe.title} /><i>{recipe.locked ? <LockKeyhole /> : recipeFavorites.has(recipe.slug) ? <Star className="filled" /> : <BookOpen />}{recipe.locked ? "Pro" : String(data?.plan || "pro")}</i><em>{c.illustrative}</em></span><span><strong>{recipe.title}</strong><small>{recipe.minutes} min / {(recipe.tags || []).slice(0, 2).join(" / ")}</small><span className="recipe-macros">{recipe.locked ? <small>{c.macrosWithPro}</small> : hasRecipeMacros(recipe) ? <><b>{recipe.calories} kcal</b><b>{recipe.protein} g P</b></> : <small>{c.macrosPending}</small>}</span></span></button>)}</div>
      </>}

      {capturedImage && <AppSheet open title={foodScanResult?.dishName || scanRecoveryCopy.resultTitle} closeLabel={c.cancel} onClose={closeFoodScan} className="native-sheet food-photo-sheet"><div className="captured-food"><img src={capturedImage} alt={capturedFoodLabel(locale)} />{busy && <AiProcessingState locale={locale} />}</div>{!busy && !foodScanResult && flowFailure?.context === "food_scan" && <ProductStateNotice locale={locale} context="food_scan" kind={flowFailure.kind} onAction={() => void analyzeCapturedFood(capturedImage)} onSecondaryAction={openManualFood} actionBusy={busy} />}{foodScanResult && <><div className="scan-quality"><span>{imageQualityLabel(locale, foodScanResult.imageQuality)}</span><strong>{c.confidence}: {confidenceLabel(locale, foodScanResult.confidence, { context: "ai_estimate" })}</strong></div><MealCompositionPanel locale={locale} dishName={foodScanResult.dishName} insights={foodScanResult.compositionInsights} /><FoodReviewSheet locale={locale} drafts={scanDrafts} nutritionToday={data?.nutritionToday || { consumed: { calories: 0, protein: 0, carbs: 0, fat: 0 }, targets: { calories: 0, protein: 0, carbs: 0, fat: 0 }, remaining: { calories: 0, protein: 0, carbs: 0, fat: 0 }, generatedAt: new Date().toISOString() }} busy={busy} aiGenerated clarification={foodScanResult.clarification} onDrafts={setScanDrafts} onAnswer={(answer) => void answerClarification(answer)} onRematch={(index, name) => void rematchDraft("scan", index, name)} onSave={() => void saveFoodScan()} />{foodScanResult.warnings.map((warning) => <p className="scan-warning" key={warning}><Info />{warning}</p>)}</>}</AppSheet>}

      {mealFeedback && <AppSheet open title={scanRecoveryCopy.feedbackTitle} closeLabel={c.cancel} onClose={() => setMealFeedback(null)} className="native-sheet"><MealFeedbackPanel locale={locale} feedback={mealFeedback} onClose={() => setMealFeedback(null)} /></AppSheet>}

      {consentOpen && <AppSheet open title={scanRecoveryCopy.consentTitle} closeLabel={c.cancel} onClose={() => setConsentOpen(false)} className="native-sheet consent-sheet"><HealthConsentGate locale={locale} busy={busy} onGrant={async () => { setBusy(true); try { await setMobileHealthConsent(session, true); setConsentOpen(false); onRefresh() } finally { setBusy(false) } }} /></AppSheet>}

      {recipeDetail && <AppSheet open title={recipeDetail.title} closeLabel={c.cancel} onClose={() => setRecipeDetail(null)} className="native-sheet recipe-detail"><p className="eyebrow"><BookOpen />Kryvio {c.cookbook}</p><p>{recipeDetail.description}</p><p className="recipe-image-note"><Info />{c.illustrative}</p><div className="summary-strip"><Metric label="kcal" value={formatNumber(recipeDetail.calories, locale)} /><Metric label={c.protein} value={`${formatNumber(recipeDetail.protein, locale)} g`} /><Metric label={timeLabel(locale)} value={`${formatNumber(recipeDetail.minutes, locale)} min`} /></div><button className="quiet-toggle" onClick={() => void toggleRecipeFavorite(recipeDetail)}><Star className={recipeFavorites.has(recipeDetail.slug) ? "filled" : ""} />{recipeFavorites.has(recipeDetail.slug) ? c.removeFavorite : c.favoriteRecipe}</button><h3>{c.ingredients}</h3><div className="ingredient-list">{(recipeDetail.ingredients || []).map((item, index) => <p key={`${item.name}-${index}`}><span>{item.name}</span><strong>{formatNumber(Number(item.amount), locale)} {item.unit}</strong></p>)}</div><h3>{c.preparation}</h3><ol>{(recipeDetail.steps || []).map((step, index) => <li key={step}><span>{index + 1}</span>{step}</li>)}</ol></AppSheet>}
    </section>
  )
}

function TrainingScreen({ session, data, copy: c, locale, onRefresh }: { session: Session; data: MobileData | null; copy: Copy; locale: Locale; onRefresh: () => Promise<unknown> }) {
  const [queuedCompletion, setQueuedCompletion] = useState<WorkoutSession | null>(null)
  const workouts = data?.workouts || []
  const active = activeWorkoutWithQueuedCompletion(workouts, queuedCompletion)
  const serverCompleted = workouts.filter((workout) => workout.status === "completed")
  const completed = workoutsWithQueuedCompletion(workouts, queuedCompletion)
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
  const [trainingSystem, setTrainingSystem] = useState<MobileTrainingSystemResponse | null>(null)
  const [trainingSystemBusy, setTrainingSystemBusy] = useState(false)
  const [trainingSystemError, setTrainingSystemError] = useState("")
  const [setupOpen, setSetupOpen] = useState(false)
  const [localTrainingDraft, setLocalTrainingDraft] = useState<TrainingSetupDraftSnapshot | null>(null)
  const [localTrainingDraftReady, setLocalTrainingDraftReady] = useState(false)
  const trainingDraftTimer = useRef<number | null>(null)
  const trainingActionRef = useRef(new ActionGate(recordQaAction))
  const trainingFlightRef = useRef<Promise<void> | null>(null)
  useNativeBackHandler(Boolean(editor), () => setEditor(null), "sheet")
  useNativeBackHandler(Boolean(selected), () => setSelected(null), "detail")
  useEffect(() => {
    setSelected((current) => current && active?.id === current.id ? active : current)
  }, [active])
  useEffect(() => {
    if (queuedCompletion && serverCompleted.some((workout) => workout.id === queuedCompletion.id)) setQueuedCompletion(null)
  }, [queuedCompletion, serverCompleted])
  useEffect(() => {
    let activeRequest = true
    void loadMobileTrainingSystem(session).then((snapshot) => {
      if (activeRequest) { setTrainingSystem(snapshot); setTrainingSystemError("") }
    }).catch(() => {
      if (activeRequest) setTrainingSystemError(c.loadError)
    })
    return () => { activeRequest = false }
  }, [c.loadError, session])
  useEffect(() => {
    let activeRequest = true
    setLocalTrainingDraftReady(false)
    void readMobileTrainingSetupDraft(platformCapabilities.storage, currentAccountStorageScope(session.user.id)).then((draft) => {
      if (activeRequest) { setLocalTrainingDraft(draft); setLocalTrainingDraftReady(true) }
    }).catch(() => {
      if (activeRequest) { setLocalTrainingDraft(null); setLocalTrainingDraftReady(true) }
    })
    return () => { activeRequest = false }
  }, [session.user.id])
  useEffect(() => () => { if (trainingDraftTimer.current !== null) window.clearTimeout(trainingDraftTimer.current) }, [])

  const canonicalTrainingSystem = trainingSystem ?? (data?.truth.adaptiveTraining ? {
    ...data.truth.adaptiveTraining,
    planHistory: [],
  } : null)
  const trainingSetupInProgress = canonicalTrainingSystem?.receipt?.currentPhase === "welcome"
    || canonicalTrainingSystem?.receipt?.currentPhase === "questions"
    || canonicalTrainingSystem?.receipt?.currentPhase === "preview"
  const effectiveTrainingDraft = latestTrainingSetupDraft(canonicalTrainingSystem?.receipt?.draftSnapshot, localTrainingDraft)
  const adaptiveNextSession = canonicalTrainingSystem?.activePlan?.sessions[0] ?? null
  const trainingSetupVisible = view === "today"
    && canonicalTrainingSystem?.schemaAvailable === true
    && localTrainingDraftReady
    && (setupOpen || trainingSetupInProgress || (!canonicalTrainingSystem.receipt && !canonicalTrainingSystem.activePlan))
    && !active
  const headerRecommendation = active
    ? { name: localizedWorkoutName(active, locale), body: `${active.progress}% / ${formatTime(active.elapsedSeconds || 0)}` }
    : !trainingSetupVisible && adaptiveNextSession
      ? { name: localizedAdaptiveSessionName(adaptiveNextSession.nameKey, locale), body: `${adaptiveNextSession.estimatedDurationMin} min / ${trainingGuidance(band, c)}` }
      : !trainingSetupVisible && recommendation
        ? { name: localizedWorkoutName(recommendation, locale), body: `${recommendation.durationMin} min / ${trainingGuidance(band, c)}` }
        : null
  useNativeBackHandler((setupOpen || trainingSetupInProgress) && Boolean(canonicalTrainingSystem?.activePlan), () => setSetupOpen(false), "sheet")
  useEffect(() => {
    const phase = canonicalTrainingSystem?.receipt?.currentPhase
    if (!localTrainingDraft || (phase !== "completed" && phase !== "skipped")) return
    void clearMobileTrainingSetupDraft(platformCapabilities.storage, currentAccountStorageScope(session.user.id)).catch(() => undefined)
    setLocalTrainingDraft(null)
  }, [canonicalTrainingSystem?.receipt?.currentPhase, localTrainingDraft, session.user.id])

  function runTrainingAction(actionId: string, operation: () => Promise<void>) {
    if (trainingFlightRef.current) return trainingFlightRef.current
    const promise = trainingActionRef.current.run(actionId, async () => {
      setBusy(true)
      try { await operation() }
      finally { setBusy(false) }
    })
    trainingFlightRef.current = promise
    const clear = () => {
      if (trainingFlightRef.current === promise) trainingFlightRef.current = null
    }
    void promise.then(clear, clear)
    return promise
  }

  async function start(template: WorkoutTemplate) {
    if (active) { setSelected(active); return }
    return runTrainingAction("training:start", async () => {
      setError("")
      try { const workout = await startWorkout(session, template); setSelected(workout); await onRefresh() }
      catch (startError) {
        const code = (startError as Error).message
        setError(code === "active_session_exists" ? c.activeExists : code === "training_blocked_safety" ? c.trainingBlocked : code === "no_unaffected_exercises_available" ? c.noSafeExercises : c.loadError)
      }
    })
  }
  async function previewAdaptiveTraining(answers: TrainingSetupAnswers) {
    setTrainingSystemBusy(true)
    setTrainingSystemError("")
    try { return await previewMobileTrainingSetup(session, answers) }
    finally { setTrainingSystemBusy(false) }
  }
  function queueAdaptiveTrainingDraft(answers: TrainingSetupAnswers, step: 0 | 1 | 2, phase: "questions" | "preview") {
    if (!canonicalTrainingSystem?.schemaAvailable) return
    const snapshot = { answers, step, phase, updatedAt: new Date().toISOString() } satisfies TrainingSetupDraftSnapshot
    void writeMobileTrainingSetupDraft(platformCapabilities.storage, currentAccountStorageScope(session.user.id), snapshot).catch(() => setTrainingSystemError(c.loadError))
    setLocalTrainingDraft(snapshot)
    if (trainingDraftTimer.current !== null) window.clearTimeout(trainingDraftTimer.current)
    trainingDraftTimer.current = window.setTimeout(() => {
      trainingDraftTimer.current = null
      void saveMobileTrainingSetupDraft(session, { answers, step, phase }).catch(() => setTrainingSystemError(c.loadError))
    }, 350)
  }
  async function skipAdaptiveTrainingSetup() {
    if (trainingSystemBusy) return
    setTrainingSystemBusy(true)
    setTrainingSystemError("")
    try {
      await skipMobileTrainingSetup(session)
      await clearMobileTrainingSetupDraft(platformCapabilities.storage, currentAccountStorageScope(session.user.id))
      setLocalTrainingDraft(null)
      setTrainingSystem(await loadMobileTrainingSystem(session))
      setSetupOpen(false)
    } catch { setTrainingSystemError(c.loadError) }
    finally { setTrainingSystemBusy(false) }
  }
  async function confirmAdaptiveTraining(answers: TrainingSetupAnswers) {
    if (trainingSystemBusy) return
    setTrainingSystemBusy(true)
    setTrainingSystemError("")
    try {
      const snapshot = await completeMobileTrainingSetup(session, answers)
      await clearMobileTrainingSetupDraft(platformCapabilities.storage, currentAccountStorageScope(session.user.id))
      setLocalTrainingDraft(null)
      setTrainingSystem(snapshot)
      setSetupOpen(false)
      await onRefresh()
    } catch { setTrainingSystemError(c.loadError) }
    finally { setTrainingSystemBusy(false) }
  }
  async function startAdaptive(plan: AdaptiveTrainingPlan, adaptiveSession: AdaptiveTrainingPlan["sessions"][number]) {
    if (active) { setSelected(active); return }
    return runTrainingAction("training:adaptive-start", async () => {
      setError("")
      try {
        const workout = await startAdaptiveWorkout(session, plan.id, adaptiveSession.id)
        setSelected(workout)
        await onRefresh()
      } catch (startError) {
        const code = (startError as Error).message
        setError(code === "active_session_exists" ? c.activeExists : code === "training_blocked_safety" ? c.trainingBlocked : code === "no_unaffected_exercises_available" ? c.noSafeExercises : c.loadError)
      }
    })
  }
  async function saveEditor(event: FormEvent) {
    event.preventDefault()
    if (!editor?.name.trim()) return
    if (editor.activityType === "strength" && workoutExerciseDraftErrors(editor.exercises).length) return
    const existing = editor.id ? templates.find((template) => template.id === editor.id) : undefined
    const templateBase = {
      name: existing ? workoutNameForPersistence(existing, editor.name, locale) : editor.name.trim(),
      activityType: editor.activityType,
      type: activityToWorkoutType(editor.activityType),
      durationMin: Math.max(1, Number(editor.durationMin || 45)),
      exercises: editor.activityType === "strength" ? workoutExercisesFromDrafts(editor.exercises) : [],
      favorite: editor.favorite,
    }
    await runTrainingAction("training:plan-save", async () => {
      setError("")
      try {
        if (editor.id) {
          if (existing) await saveWorkoutTemplate(session, { ...existing, ...templateBase, updatedAt: new Date().toISOString() })
        } else {
          await createWorkoutTemplate(session, templateBase)
        }
        setEditor(null)
        await onRefresh()
      } catch { setError(c.loadError) }
    })
  }
  async function duplicate(template: WorkoutTemplate) {
    return runTrainingAction("training:plan-duplicate", async () => {
      setError("")
      try {
        await createWorkoutTemplate(session, { name: `${localizedWorkoutName(template, locale)} Copy`, activityType: template.activityType, type: template.type, durationMin: template.durationMin, exercises: template.exercises.map((exercise) => ({ ...exercise, name: localizedExerciseName(exercise, locale) })), favorite: false })
        await onRefresh()
      } catch { setError(c.loadError) }
    })
  }
  async function toggleFavorite(template: WorkoutTemplate) {
    return runTrainingAction("training:plan-favorite", async () => {
      setError("")
      try { await saveWorkoutTemplate(session, { ...template, favorite: !template.favorite, updatedAt: new Date().toISOString() }); await onRefresh() }
      catch { setError(c.loadError) }
    })
  }
  async function remove(template: WorkoutTemplate) {
    if (!window.confirm(c.confirmDelete)) return
    return runTrainingAction("training:plan-delete", async () => {
      setError("")
      try { await deleteWorkoutTemplate(session, template.id); await onRefresh() }
      catch { setError(c.loadError) }
    })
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
  const selectedAdaptiveSession = selected && canonicalTrainingSystem?.activePlan
    ? canonicalTrainingSystem.activePlan.sessions.find((candidate) => selected.templateId === `adaptive-${session.user.id}-${canonicalTrainingSystem.activePlan!.version}-${candidate.id}`)
    : null
  const adaptationContext: TrainingAdaptationContext | null = selectedAdaptiveSession && canonicalTrainingSystem?.activePlan
    ? { planId: canonicalTrainingSystem.activePlan.id, planVersion: canonicalTrainingSystem.activePlan.version, sessionId: selectedAdaptiveSession.id }
    : null
  if (selected) return <WorkoutSessionScreen session={session} workout={selected} adaptationContext={adaptationContext} exerciseMedia={data?.exerciseMedia || []} copy={c} locale={locale} onChange={setSelected} onProductRefresh={() => onRefresh()} onDone={({ workout }) => {
    setQueuedCompletion(workout)
    setSelected(null)
  }} />

  return (
    <section className="screen">
      <TrainingProductHeader locale={locale} view={view} recommendation={headerRecommendation} recoveryLabel={recoveryLabel} actionLabel={active ? c.continue : undefined} onView={setView} onStart={() => active ? setSelected(active) : adaptiveNextSession && canonicalTrainingSystem?.activePlan ? void startAdaptive(canonicalTrainingSystem.activePlan, adaptiveNextSession) : recommendation ? void start(recommendation) : undefined} />

      {error && <p className="error" role="status">{error}</p>}
      {view === "today" && trainingSystemError && <p className="error" role="alert">{trainingSystemError}</p>}
      {view === "today" && canonicalTrainingSystem?.schemaAvailable === false && <AdaptiveTrainingUnavailable locale={locale} />}
      {view === "today" && canonicalTrainingSystem?.schemaAvailable && localTrainingDraftReady && (setupOpen || trainingSetupInProgress || (!canonicalTrainingSystem.receipt && !canonicalTrainingSystem.activePlan)) && !active && <TrainingSetupFlow locale={locale} initial={effectiveTrainingDraft?.answers ?? defaultTrainingSetupAnswers(canonicalTrainingSystem.profile)} currentPlan={canonicalTrainingSystem.activePlan} initialStep={effectiveTrainingDraft?.step ?? 0} busy={trainingSystemBusy} error={trainingSystemError} canSkip={Boolean(canonicalTrainingSystem.activePlan || templates.some((template) => template.activityType !== "strength" || template.exercises.length > 0))} onPreview={previewAdaptiveTraining} onConfirm={(answers) => confirmAdaptiveTraining(answers)} onDraftChange={queueAdaptiveTrainingDraft} onSkip={skipAdaptiveTrainingSetup} onCancel={canonicalTrainingSystem.activePlan ? () => setSetupOpen(false) : undefined} />}
      {view === "today" && canonicalTrainingSystem?.activePlan && !setupOpen && !active && <AdaptiveTrainingHome locale={locale} plan={canonicalTrainingSystem.activePlan} onReview={() => setSetupOpen(true)} onRebuild={() => setSetupOpen(true)} />}
      {view === "today" && <div className="training-today-context"><div className="summary-strip"><Metric label={c.recovery} value={recoveryLabel} /><Metric label={c.plans} value={String(templates.length)} /><Metric label={c.history} value={String(completed.length)} /></div><p className="trust-copy"><Info />{c.explicit}</p>{!recommendation && <EmptyState icon={Dumbbell} title={c.noPlans} body={c.noPlansBody} />}</div>}

      {view === "plans" && <><button className="primary full" onClick={() => edit()} disabled={busy}><Plus />{c.createPlan}</button>{templates.length ? <div className="plan-list">{templates.map((template) => (
        <article key={template.id}><div><ActivityTypeIcon type={template.activityType} /><span><strong>{localizedWorkoutName(template, locale)}</strong><small>{activityLabel(template.activityType, c)} · {template.durationMin} min · {template.exercises.length} exercises</small></span></div><button aria-label={`${localizedWorkoutName(template, locale)}. ${c.start}`} onClick={() => void start(template)} disabled={busy}><Play /></button><div className="plan-actions"><button aria-label={c.favorite} disabled={busy} onClick={() => void toggleFavorite(template)}><Star className={template.favorite ? "filled" : ""} /></button><button aria-label={c.editPlan} disabled={busy} onClick={() => edit(template)}><Edit3 /></button><button aria-label={c.duplicate} disabled={busy} onClick={() => void duplicate(template)}><Copy /></button><button aria-label={c.delete} disabled={busy} onClick={() => void remove(template)}><Trash2 /></button></div></article>
      ))}</div> : <EmptyState icon={Dumbbell} title={c.noPlans} body={c.noPlansBody} />}</>}
      {view === "history" && (completed.length ? <div className="history-list">{completed.slice(0, 12).map((workout) => (
        <div className="history-row" key={workout.id}><CalendarDays /><span><strong>{localizedWorkoutName(workout, locale)}</strong><small>{new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(new Date(workout.endedAt || workout.createdAt))}{queuedCompletion?.id === workout.id ? ` · ${c.offline}` : ""}</small></span><strong>{workout.elapsedSeconds && workout.elapsedSeconds >= 60 ? `${Math.round(workout.elapsedSeconds / 60)} min` : c.incomplete}</strong></div>
      ))}</div> : <EmptyState icon={History} title={c.noHistory} body={c.noHistoryBody} />)}
      {editor && <AppSheet open title={editor.id ? c.editPlan : c.createPlan} closeLabel={c.cancel} onClose={() => setEditor(null)} className="native-sheet plan-editor-sheet"><form className="plan-editor" onSubmit={saveEditor}><label><span>{c.planName}</span><input value={editor.name} onChange={(event) => setEditor({ ...editor, name: event.target.value })} required /></label><label><span>{c.activity}</span><select value={editor.activityType} onChange={(event) => setEditor({ ...editor, activityType: event.target.value as ActivityType })}>{(["strength", "run", "ride", "mobility", "cardio"] as ActivityType[]).map((type) => <option key={type} value={type}>{activityLabel(type, c)}</option>)}</select></label><label><span>{c.minutes}</span><input type="number" min={1} max={1440} value={editor.durationMin} onChange={(event) => setEditor({ ...editor, durationMin: Number(event.target.value) })} /></label>{editor.activityType === "strength" && <WorkoutPlanBuilder locale={locale} value={editor.exercises} onChange={(exercises) => setEditor({ ...editor, exercises })} disabled={busy} />}<button type="button" className="quiet-toggle" onClick={() => setEditor({ ...editor, favorite: !editor.favorite })}><Star className={editor.favorite ? "filled" : ""} />{c.favorite}</button><button className="primary full" disabled={busy || (editor.activityType === "strength" && workoutExerciseDraftErrors(editor.exercises).length > 0)}><Check />{c.savePlan}</button></form></AppSheet>}
    </section>
  )
}

function WorkoutSessionScreen({ session, workout, adaptationContext, exerciseMedia, copy: c, locale, onChange, onProductRefresh, onDone }: { session: Session; workout: WorkoutSession; adaptationContext: TrainingAdaptationContext | null; exerciseMedia: ExerciseMedia[]; copy: Copy; locale: Locale; onChange: (workout: WorkoutSession) => void; onProductRefresh: (event: "workout_completed" | "training_adaptation_recorded") => Promise<unknown>; onDone: (result: { workout: WorkoutSession; queued: boolean }) => void }) {
  const [current, setCurrent] = useState(workout)
  const [elapsed, setElapsed] = useState(workout.elapsedSeconds || 0)
  const [writeBusy, setWriteBusy] = useState(false)
  const [saveError, setSaveError] = useState("")
  const [postWorkoutOpen, setPostWorkoutOpen] = useState(false)
  const [postWorkoutFeedback, setPostWorkoutFeedback] = useState<PostWorkoutFeedback>(() => emptyPostWorkoutFeedback())
  const [postWorkoutReview, setPostWorkoutReview] = useState<PostWorkoutReview | null>(null)
  const [postWorkoutVersion, setPostWorkoutVersion] = useState<string | null>(null)
  const [postWorkoutHistory, setPostWorkoutHistory] = useState<TrainingAdaptationEvent[]>([])
  const [postWorkoutEvent, setPostWorkoutEvent] = useState<TrainingAdaptationEvent | null>(null)
  const [postWorkoutBusy, setPostWorkoutBusy] = useState(false)
  const [postWorkoutError, setPostWorkoutError] = useState(false)
  const [postWorkoutPendingSync, setPostWorkoutPendingSync] = useState(false)
  const currentRef = useRef(workout)
  const elapsedRef = useRef(workout.elapsedSeconds || 0)
  const persistedElapsedRef = useRef(workout.elapsedSeconds || 0)
  const writeQueueRef = useRef(new LatestWriteQueue<WorkoutSession, Awaited<ReturnType<typeof updateWorkout>>>())
  const writeSequenceRef = useRef(0)
  const visibleWritesRef = useRef(0)
  const sessionActionRef = useRef(new ActionGate(recordQaAction))
  const cardio = Boolean(current.activityType && current.activityType !== "strength")
  const postWorkoutRequest = (): MobilePostWorkoutReviewRequest | null => adaptationContext ? {
    workoutId: currentRef.current.id,
    planId: adaptationContext.planId,
    planVersion: adaptationContext.planVersion,
    sessionId: adaptationContext.sessionId,
    feedback: postWorkoutFeedback,
  } : null
  useEffect(() => {
    if (writeQueueRef.current.pending() && workout.id === currentRef.current.id) return
    const nextElapsed = workout.elapsedSeconds || 0
    setCurrent(workout)
    setElapsed(nextElapsed)
    currentRef.current = workout
    elapsedRef.current = nextElapsed
    persistedElapsedRef.current = nextElapsed
  }, [workout])
  useEffect(() => { currentRef.current = current }, [current])
  useEffect(() => { elapsedRef.current = elapsed }, [elapsed])
  useEffect(() => { if (current.status !== "active") return; const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000); return () => window.clearInterval(timer) }, [current.status])
  useEffect(() => {
    if (current.status !== "active") return
    const timer = window.setInterval(() => {
      const elapsedSeconds = elapsedRef.current
      if (!shouldAutosaveWorkout(currentRef.current.status, elapsedSeconds, persistedElapsedRef.current)) return
      const snapshot = workoutAutosaveSnapshot(currentRef.current, elapsedSeconds)
      void enqueuePersist(snapshot, false).catch(() => undefined)
    }, 10_000)
    return () => window.clearInterval(timer)
  }, [current.id, current.status, session])

  useEffect(() => {
    let listener: Awaited<ReturnType<typeof CapacitorApp.addListener>> | undefined
    void CapacitorApp.addListener("appStateChange", ({ isActive }) => {
      if (isActive || currentRef.current.status === "completed") return
      const snapshot = workoutAutosaveSnapshot(currentRef.current, elapsedRef.current)
      void enqueuePersist(snapshot, false).catch(() => undefined)
    }).then((next) => { listener = next })
    return () => { void listener?.remove() }
  }, [session])

  function applyLocal(next: WorkoutSession) {
    currentRef.current = next
    setCurrent(next)
    onChange(next)
  }

  async function enqueuePersist(payload: WorkoutSession, visible = true) {
    const sequence = ++writeSequenceRef.current
    if (visible) {
      visibleWritesRef.current += 1
      setWriteBusy(true)
      setSaveError("")
    }
    try {
      const result = await writeQueueRef.current.enqueue(payload, (snapshot) => updateWorkout(session, snapshot))
      persistedElapsedRef.current = Math.max(persistedElapsedRef.current, payload.elapsedSeconds || 0)
      if (sequence === writeSequenceRef.current && result && "workout" in result && result.workout) applyLocal(result.workout)
      return result
    } finally {
      if (visible) {
        visibleWritesRef.current = Math.max(0, visibleWritesRef.current - 1)
        if (visibleWritesRef.current === 0) setWriteBusy(false)
      }
    }
  }

  async function persist(next: WorkoutSession, visible = true) {
    const payload = workoutAutosaveSnapshot(next, elapsedRef.current)
    applyLocal(payload)
    return enqueuePersist(payload, visible)
  }

  function runSessionAction(actionId: string, action: () => Promise<void>) {
    const promise = sessionActionRef.current.run(actionId, action)
    void promise.catch(() => setSaveError(c.loadError))
    return promise
  }
  function updateSet(exerciseIndex: number, setIndex: number, patch: Record<string, number | boolean>) {
    setCurrent((value) => {
      const next = { ...value, exercises: value.exercises.map((exercise, exIndex) => exIndex !== exerciseIndex ? exercise : { ...exercise, sets: exercise.sets.map((set, sIndex) => sIndex === setIndex ? { ...set, ...patch } : set) }) }
      currentRef.current = next
      return next
    })
  }
  async function toggleSet(exerciseIndex: number, setIndex: number) {
    return runSessionAction(`workout:set:${exerciseIndex}:${setIndex}`, async () => {
      const snapshot = currentRef.current
      const exercises = snapshot.exercises.map((exercise, exIndex) => exIndex !== exerciseIndex ? exercise : { ...exercise, sets: exercise.sets.map((set, sIndex) => sIndex === setIndex ? { ...set, done: !set.done } : set) })
      const total = exercises.flatMap((exercise) => exercise.sets).length
      const done = exercises.flatMap((exercise) => exercise.sets).filter((set) => set.done).length
      await persist({ ...snapshot, exercises, progress: total ? Math.round(done / total * 100) : 0, elapsedSeconds: elapsedRef.current })
    })
  }
  async function addSet(exerciseIndex: number) {
    return runSessionAction(`workout:add-set:${exerciseIndex}`, async () => {
      const snapshot = currentRef.current
      const exercises = snapshot.exercises.map((exercise, exIndex) => exIndex !== exerciseIndex ? exercise : { ...exercise, sets: [...exercise.sets, { id: `set-${crypto.randomUUID()}`, weight: exercise.sets.at(-1)?.weight || 0, reps: exercise.sets.at(-1)?.reps || 8, rpe: 7, done: false }] })
      await persist({ ...snapshot, exercises })
    })
  }
  async function pauseResume() {
    return runSessionAction("workout:pause-resume", async () => {
      const snapshot = currentRef.current
      await persist({ ...snapshot, status: snapshot.status === "paused" ? "active" : "paused", pausedAt: snapshot.status === "paused" ? undefined : new Date().toISOString(), elapsedSeconds: elapsedRef.current })
    })
  }
  async function finish() {
    return runSessionAction("workout:finish", async () => {
      const snapshot = currentRef.current
      const elapsedSeconds = elapsedRef.current
      const completedWorkout = { ...snapshot, status: "completed" as const, completed: true, progress: 100, elapsedSeconds, endedAt: new Date().toISOString(), metrics: { ...(snapshot.metrics || {}), durationSeconds: elapsedSeconds } }
      const result = await persist(completedWorkout)
      await onProductRefresh("workout_completed")
      if (!result?.queued && adaptationContext) {
        setPostWorkoutOpen(true)
        setPostWorkoutError(false)
        void refreshAdaptationHistory()
        return
      }
      onDone({ workout: completedWorkout, queued: Boolean(result?.queued) })
    })
  }
  async function refreshAdaptationHistory() {
    if (!adaptationContext) return
    try {
      setPostWorkoutHistory(await loadMobileTrainingAdaptations(session, { planVersion: adaptationContext.planVersion, sessionId: adaptationContext.sessionId }))
    } catch { /* History is secondary; the review remains usable. */ }
  }
  async function previewPostWorkout() {
    const request = postWorkoutRequest()
    if (!request || postWorkoutBusy) return
    setPostWorkoutBusy(true)
    setPostWorkoutError(false)
    try {
      const result = await previewMobilePostWorkoutReview(session, request)
      setPostWorkoutReview(result.review)
      setPostWorkoutVersion(result.reviewVersion)
    } catch { setPostWorkoutError(true) }
    finally { setPostWorkoutBusy(false) }
  }
  async function resolvePostWorkout(resolution: "accepted" | "rejected" | "recorded") {
    const request = postWorkoutRequest()
    if (!request || !postWorkoutVersion || postWorkoutBusy) return
    setPostWorkoutBusy(true)
    setPostWorkoutError(false)
    try {
      const result = await resolveMobilePostWorkoutReview(session, { ...request, reviewVersion: postWorkoutVersion, resolution })
      if (result.queued) {
        setPostWorkoutPendingSync(true)
        return
      }
      setPostWorkoutEvent(result.event)
      await onProductRefresh("training_adaptation_recorded").catch(() => undefined)
      await refreshAdaptationHistory()
    } catch { setPostWorkoutError(true) }
    finally { setPostWorkoutBusy(false) }
  }
  async function revertPostWorkout(event: TrainingAdaptationEvent) {
    if (postWorkoutBusy) return
    setPostWorkoutBusy(true)
    setPostWorkoutError(false)
    try {
      const result = await revertMobileTrainingAdaptation(session, event.id)
      if (result.queued) {
        setPostWorkoutPendingSync(true)
        return
      }
      setPostWorkoutEvent(result.event)
      await onProductRefresh("training_adaptation_recorded").catch(() => undefined)
      await refreshAdaptationHistory()
    } catch { setPostWorkoutError(true) }
    finally { setPostWorkoutBusy(false) }
  }
  function closePostWorkout() {
    setPostWorkoutOpen(false)
    onDone({ workout: currentRef.current, queued: false })
  }
  function setMetric(key: string, value: number) {
    setCurrent((currentValue) => {
      const next = { ...currentValue, metrics: { ...(currentValue.metrics || { durationSeconds: elapsedRef.current }), [key]: value, durationSeconds: elapsedRef.current } }
      currentRef.current = next
      return next
    })
  }
  const postWorkoutSummary = {
    durationSeconds: current.elapsedSeconds || elapsed,
    plannedSets: current.exercises.flatMap((exercise) => exercise.sets).length,
    completedSets: current.exercises.flatMap((exercise) => exercise.sets).filter((set) => set.done).length,
  }
  return <><section className="screen session-screen">
    <p className="eyebrow"><ActivityTypeIcon type={current.activityType || "strength"} />{c.focusedSession}</p>
    <div className="session-heading"><div><h1>{localizedWorkoutName(current, locale)}</h1><p>{new Intl.DateTimeFormat(locale, { weekday: "long", hour: "2-digit", minute: "2-digit" }).format(new Date())}</p></div><strong>{formatTime(elapsed)}</strong></div>
    <div className="session-progress"><span style={{ width: `${current.progress}%` }} /></div>
    {!cardio && current.exercises.length ? <div className="exercise-list editable">{current.exercises.map((exercise, exerciseIndex) => <article key={exercise.id}><div className="exercise-heading"><span>{exerciseIndex + 1}</span><h2>{localizedExerciseName(exercise, locale)}</h2></div>{mediaForExercise(exerciseMedia, exercise.name) && <ExerciseMediaGuide media={mediaForExercise(exerciseMedia, exercise.name)!} locale={locale} />}{exercise.sets.map((set, setIndex) => <div key={set.id} className={`set-row ${set.done ? "done" : ""}`}><span>{setIndex + 1}</span><label><small>{c.weight}</small><input type="number" value={set.weight} onChange={(event) => updateSet(exerciseIndex, setIndex, { weight: Number(event.target.value) })} onBlur={() => void persist(currentRef.current, false).catch(() => setSaveError(c.loadError))} /></label><label><small>{c.reps}</small><input type="number" value={set.reps} onChange={(event) => updateSet(exerciseIndex, setIndex, { reps: Number(event.target.value) })} onBlur={() => void persist(currentRef.current, false).catch(() => setSaveError(c.loadError))} /></label><label><small>{c.rpe}</small><select value={set.rpe} onChange={(event) => updateSet(exerciseIndex, setIndex, { rpe: Number(event.target.value) })} onBlur={() => void persist(currentRef.current, false).catch(() => setSaveError(c.loadError))}>{[6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((value) => <option key={value}>{value}</option>)}</select></label><button aria-label={`${set.done ? c.reopenSet : c.completeSet} ${setIndex + 1}: ${localizedExerciseName(exercise, locale)}`} disabled={writeBusy} onClick={() => void toggleSet(exerciseIndex, setIndex)}>{set.done ? <Check aria-hidden="true" /> : <Dumbbell aria-hidden="true" />}</button></div>)}<button className="quiet-action" disabled={writeBusy} onClick={() => void addSet(exerciseIndex)}><Plus />{c.addSet}</button></article>)}</div> : <div className="cardio-live editor"><Timer /><strong>{Math.round(elapsed / 60)}</strong><span>{c.minutes}</span><div className="cardio-grid"><label><span>{c.distance}</span><input type="number" step="0.1" value={Number(current.metrics?.distanceKm || 0)} onChange={(event) => setMetric("distanceKm", Number(event.target.value))} /></label><label><span>{c.avgHeartRate}</span><input type="number" value={Number(current.metrics?.averageHeartRate || 0)} onChange={(event) => setMetric("averageHeartRate", Number(event.target.value))} /></label><label><span>{c.caloriesActive}</span><input type="number" value={Number(current.metrics?.calories || 0)} onChange={(event) => setMetric("calories", Number(event.target.value))} /></label><label><span>{c.rpe}</span><input type="range" min="1" max="10" value={Number(current.metrics?.perceivedExertion || 6)} onChange={(event) => setMetric("perceivedExertion", Number(event.target.value))} /></label></div></div>}
    {saveError && <p className="error" role="alert">{saveError}</p>}
    <div className="session-actions"><button className="secondary" disabled={writeBusy} aria-busy={writeBusy || undefined} onClick={() => void pauseResume()}>{current.status === "paused" ? <Play /> : <Pause />}{current.status === "paused" ? c.continue : c.pause}</button><button className="primary" disabled={writeBusy} aria-busy={writeBusy || undefined} onClick={() => void finish()}><Check />{c.finish}</button></div>
  </section>{postWorkoutOpen && <FullscreenFlow open title={localizedWorkoutName(current, locale)} closeLabel={c.cancel} onClose={closePostWorkout} className="native-post-workout-flow"><Suspense fallback={<div className="native-post-workout-loading" role="status">{c.loading}</div>}><LazyPostWorkoutReviewFlow locale={locale} summary={postWorkoutSummary} feedback={postWorkoutFeedback} review={postWorkoutReview} reviewVersion={postWorkoutVersion} history={postWorkoutHistory} busy={postWorkoutBusy} error={postWorkoutError} pendingSync={postWorkoutPendingSync} resolvedEvent={postWorkoutEvent} onFeedback={setPostWorkoutFeedback} onReview={() => void previewPostWorkout()} onResolve={(resolution) => void resolvePostWorkout(resolution)} onSkip={closePostWorkout} onRetry={() => void previewPostWorkout()} onRevert={(event) => void revertPostWorkout(event)} /></Suspense></FullscreenFlow>}</>
}
function CoachScreen({ session, data, copy: c, locale, onNavigate, onRefresh, onPremium }: { session: Session; data: MobileData | null; copy: Copy; locale: Locale; onNavigate: (route: string) => void; onRefresh: () => void; onPremium: () => void }) {
  const coachUi = coachCopy(locale)
  const mealCopy = {
    de: { photo: "Mahlzeit mit Coach prüfen", analyzing: "Sichtbare Lebensmittel werden geprüft", confirm: "Bestätigen und speichern", retry: "Erneut analysieren", retake: "Neues Foto", private: "Kryvio speichert das Foto nicht. Es wird einmalig ohne Metadaten an den AI-Dienst übertragen.", ingredients: "Erkannte Lebensmittel", reference: "Nährwertabdeckung", error: "Die Mahlzeit konnte nicht sicher analysiert werden.", actionError: "Die Aktion konnte nicht sicher bestätigt werden.", meal: "Mahlzeit", fit: "Passung zum Tagesziel", accept: "Vorschlag übernehmen", dismiss: "Vorschlag verwerfen", photoAlt: "Aufgenommenes Mahlzeitenfoto", breakfast: "Frühstück", lunch: "Mittagessen", dinner: "Abendessen", snacks: "Snacks", sourceTitle: "Coach-Foto", sourceBody: "Nimm die gesamte Mahlzeit auf oder wähle ein vorhandenes Bild.", camera: "Foto aufnehmen", gallery: "Galerie öffnen", protein: "Protein", carbs: "Kohlenhydrate", fat: "Fett", matchRequired: "Nährwertquelle erforderlich", reviewChanged: "Mengen oder Lebensmittel wurden geändert. Der finale Score wird beim Speichern neu berechnet." },
    en: { photo: "Review meal with Coach", analyzing: "Checking visible foods", confirm: "Confirm and save", retry: "Analyze again", retake: "New photo", private: "Kryvio does not store the photo. It is sent once without metadata to the AI service.", ingredients: "Detected foods", reference: "Nutrition coverage", error: "The meal could not be analyzed safely.", actionError: "The action could not be confirmed securely.", meal: "Meal", fit: "Fit for today's target", accept: "Apply suggestion", dismiss: "Dismiss suggestion", photoAlt: "Captured meal photo", breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner", snacks: "Snacks", sourceTitle: "Coach photo", sourceBody: "Capture the full meal or choose an existing image.", camera: "Take photo", gallery: "Open gallery", protein: "Protein", carbs: "Carbohydrates", fat: "Fat", matchRequired: "Nutrition source required", reviewChanged: "Amounts or foods changed. The final score is recalculated when you save." },
    tr: { photo: "Öğünü Koç ile incele", analyzing: "Görünen yiyecekler inceleniyor", confirm: "Onayla ve kaydet", retry: "Yeniden analiz et", retake: "Yeni fotoğraf", private: "Kryvio fotoğrafı saklamaz. Meta veriler kaldırılarak AI hizmetine bir kez gönderilir.", ingredients: "Algılanan yiyecekler", reference: "Besin verisi kapsamı", error: "Öğün güvenli biçimde analiz edilemedi.", actionError: "Eylem güvenli şekilde onaylanamadı.", meal: "Öğün", fit: "Günlük hedefe uyum", accept: "Öneriyi uygula", dismiss: "Öneriyi reddet", photoAlt: "Çekilen öğün fotoğrafı", breakfast: "Kahvaltı", lunch: "Öğle yemeği", dinner: "Akşam yemeği", snacks: "Atıştırmalıklar", sourceTitle: "Koç fotoğrafı", sourceBody: "Öğünün tamamını çek veya galeriden bir görsel seç.", camera: "Fotoğraf çek", gallery: "Galeriyi aç", protein: "Protein", carbs: "Karbonhidrat", fat: "Yağ", matchRequired: "Besin kaynağı gerekli", reviewChanged: "Miktarlar veya yiyecekler değişti. Son puan kaydederken yeniden hesaplanır." },
  }[locale]
  const [message, setMessage] = useState("")
  const [response, setResponse] = useState<{ output: string; basis: string[]; confidence: number; safety: { disposition: "clear" | "stop"; trainingAllowed: boolean }; actions: Array<{ actionId: string; proposalId: string; title: string; summary: string; actionType: "open_nutrition" | "start_workout" | "adjust_targets" | "adjust_calorie_target" | "recovery_checkin"; route: string; payload: Record<string, string | number | boolean>; requiresConfirmation: true; status?: "pending" | "proposed"; expiresAt?: string; resultVersion?: number }> } | null>(null)
  const [actionResult, setActionResult] = useState<ProductiveCoachActionResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [coachRequestPending, setCoachRequestPending] = useState(false)
  const [coachError, setCoachError] = useState("")
  const [coachFailureKind, setCoachFailureKind] = useState<ProductStateKind | null>(null)
  const [mealError, setMealError] = useState("")
  const [mealFailureKind, setMealFailureKind] = useState<ProductStateKind | null>(null)
  const [capturedImage, setCapturedImage] = useState("")
  const [mealReview, setMealReview] = useState<MealCoachReview | null>(null)
  const [mealType, setMealType] = useState<MealType>("Mittagessen")
  const [photoSourceOpen, setPhotoSourceOpen] = useState(false)
  const coachRequestInFlightRef = useRef(false)
  const lastCoachPromptRef = useRef("")
  const coachActionRef = useRef(new ActionGate(recordQaAction))
  const coachFlightRef = useRef<Promise<void> | null>(null)
  const coachLayerOpen = photoSourceOpen || Boolean(capturedImage)
  useNativeBackHandler(coachLayerOpen, () => {
    if (photoSourceOpen) {
      setPhotoSourceOpen(false)
      return
    }
    setCapturedImage("")
    setMealReview(null)
    setMealError("")
    setMealFailureKind(null)
  }, photoSourceOpen ? "picker" : "fullscreen")
  const dailyView = useMemo(() => data ? buildDailyIntelligenceView({
    truth: data.truth,
    presentationLocale: locale,
    dashboard: data.dashboard,
    workoutTemplates: data.templates,
    workoutDisplayLocale: locale,
    supplements: { completed: data.supplementToday.filter((item) => item.log !== null).length, total: data.supplementToday.length },
    intelligenceActivity: data.intelligenceActivity,
  }) : null, [data, locale])
  const coachView = useMemo(() => dailyView ? buildCoachExperienceView(dailyView) : null, [dailyView])
  const responseActions = coachView && response ? response.actions.filter((action) => coachActionMatchesDecision(action.route, coachView.decision)) : []
  const persistedActionResult = useMemo(() => productiveResultFromMobileRows(data?.coachProposals ?? []), [data?.coachProposals])
  const displayedActionResult = actionResult ?? persistedActionResult

  function runCoachAction(actionId: string, operation: () => Promise<void>) {
    if (coachFlightRef.current) return coachFlightRef.current
    const gated = coachActionRef.current.run(actionId, operation)
    const promise = gated.catch(() => undefined)
    coachFlightRef.current = promise
    const clear = () => {
      if (coachFlightRef.current === promise) coachFlightRef.current = null
    }
    void promise.then(clear, clear)
    return promise
  }

  if (!data || !coachView) return <section className="screen"><ProductState kind="loading" compact title={coachUi.processing} body={coachUi.processing} /></section>
  const liveCoachContextRef = coachView.contextRef

  const coachHeader = <CoachProductHeader
    locale={locale}
    view={coachView}
    onDecision={() => onNavigate(coachView.decision.route)}
    onReadiness={() => onNavigate("/recovery")}
    onTask={(task) => onNavigate(task.route)}
  />

  if (!data.capabilities.coachAnalysis) return <section className="screen">
    {coachHeader}
    <ContextualEntitlementGate locale={locale} feature="coach" onUpgrade={onPremium} />
  </section>

  async function sendCoachMessage(content: string) {
    const clean = content.trim()
    if (!clean || coachRequestInFlightRef.current) return
    return runCoachAction("coach:message-send", async () => {
      coachRequestInFlightRef.current = true
      lastCoachPromptRef.current = clean
      setBusy(true)
      setCoachRequestPending(true)
      setCoachError("")
      setCoachFailureKind(null)
      setMessage("")
      try { setResponse(await askCoach(session, clean, locale, liveCoachContextRef)) }
      catch (requestError) {
        if (isKryvioApiError(requestError) && (requestError.serverCode === "coach_context_stale" || requestError.serverCode === "coach_context_changed")) onRefresh()
        const localizedError = aiFailureMessage(requestError, locale, c.loadError)
        setCoachError(hasSpecificAiFailureCopy(requestError) ? localizedError : "")
        setCoachFailureKind(classifyProductState(requestError, { online: typeof navigator === "undefined" ? true : navigator.onLine }))
        throw requestError
      }
      finally {
        coachRequestInFlightRef.current = false
        setCoachRequestPending(false)
        setBusy(false)
      }
    })
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    void sendCoachMessage(message)
  }

  async function captureMeal(source?: "camera" | "gallery") {
    if (!source) { setPhotoSourceOpen(true); return }
    return runCoachAction("coach:meal-capture", async () => {
      setBusy(true)
      setPhotoSourceOpen(false)
      setMealError("")
      setMealFailureKind(null)
      setMealReview(null)
      try {
        const photo = await platformCapabilities.camera.captureFood(source)
        setCapturedImage(photo.dataUrl)
        await analyzeCapturedMealUnlocked(photo.dataUrl)
      } catch (requestError) {
        if (!(requestError instanceof Error && requestError.message === "camera_cancelled")) {
          const cameraError = cameraFailureMessage(requestError, locale)
          const localizedError = aiFailureMessage(requestError, locale, mealCopy.error)
          setMealError(hasSpecificAiFailureCopy(requestError) ? localizedError : cameraError)
          setMealFailureKind(classifyProductState(requestError, { online: typeof navigator === "undefined" ? true : navigator.onLine, fallback: "permission_denied" }))
        }
        throw requestError
      } finally {
        setBusy(false)
      }
    })
  }

  async function analyzeCapturedMeal(image: string) {
    if (!image) return
    return runCoachAction("coach:meal-analysis", async () => {
      setBusy(true)
      try { await analyzeCapturedMealUnlocked(image) }
      finally { setBusy(false) }
    })
  }

  async function analyzeCapturedMealUnlocked(image: string) {
    setMealError("")
    setMealFailureKind(null)
    setMealReview(null)
    try {
      const review = await reviewMealWithCoach(session, image, locale, mealType)
      setMealReview(review)
      setMealType(review.mealType)
    } catch (requestError) {
      const localizedError = aiFailureMessage(requestError, locale, mealCopy.error)
      setMealError(hasSpecificAiFailureCopy(requestError) ? localizedError : "")
      setMealFailureKind(classifyProductState(requestError, { online: typeof navigator === "undefined" ? true : navigator.onLine }))
      throw requestError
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
    if (!mealReview?.clarification) return
    return runCoachAction("coach:meal-clarification", async () => {
      setBusy(true)
      setMealError("")
      try { setMealReview(await reconcileMealCoachReview(session, mealReview, locale, mealType, answer)) }
      catch (error) {
        setMealError(mealCopy.error)
        setMealFailureKind(classifyProductState(error, { online: typeof navigator === "undefined" ? true : navigator.onLine }))
        throw error
      }
      finally { setBusy(false) }
    })
  }

  async function confirmMeal() {
    if (!mealReview) return
    return runCoachAction("coach:meal-confirm", async () => {
      setBusy(true)
      setMealError("")
      try {
        await confirmMealCoachReview(session, mealReview, mealType)
        setCapturedImage("")
        setMealReview(null)
        onRefresh()
        onNavigate("/nutrition")
      } catch (error) {
        setMealError(mealCopy.error)
        setMealFailureKind(classifyProductState(error, { online: typeof navigator === "undefined" ? true : navigator.onLine }))
        throw error
      }
      finally { setBusy(false) }
    })
  }

  async function resolveAction(action: { proposalId: string; route: string; actionType: string }, status: "accepted" | "dismissed") {
    return runCoachAction(`coach:proposal:${status}:${action.proposalId}`, async () => {
      setBusy(true)
      setCoachError("")
      try {
        const resolved = await resolveCoachAction(session, action.proposalId, status)
        if (action.actionType === "adjust_calorie_target" && "actionType" in resolved) {
          setActionResult(resolved.status === "applied" || resolved.status === "undone" ? resolved : null)
        }
        setResponse((current) => current ? { ...current, actions: current.actions.filter((item) => item.proposalId !== action.proposalId) } : current)
        onRefresh()
        if (status === "accepted" && action.actionType !== "adjust_calorie_target") onNavigate(action.route)
      } catch (error) {
        setCoachError(coachProductiveErrorMessage(error, locale, mealCopy.actionError))
        throw error
      }
      finally { setBusy(false) }
    })
  }

  async function undoAction(result: ProductiveCoachActionResult) {
    return runCoachAction(`coach:proposal:undo:${result.proposalId}`, async () => {
      setBusy(true)
      setCoachError("")
      try {
        const undone = await undoCoachAction(session, result.proposalId)
        setActionResult(undone)
        onRefresh()
      } catch (error) {
        setCoachError(coachProductiveErrorMessage(error, locale, mealCopy.actionError))
        throw error
      } finally {
        setBusy(false)
      }
    })
  }

  const mealScore = mealReview?.scoreRange ? `${formatNumber(mealReview.scoreRange.low, locale)}–${formatNumber(mealReview.scoreRange.high, locale)}/10` : mealReview?.score !== null && mealReview?.score !== undefined ? `${formatNumber(mealReview.score, locale, { maximumFractionDigits: 1 })}/10` : "–"
  if (!data.healthConsent.granted) return <section className="screen">{coachHeader}<HealthConsentGate locale={locale} busy={busy} compact onGrant={async () => { setBusy(true); try { await setMobileHealthConsent(session, true); onRefresh() } finally { setBusy(false) } }} /></section>
  return <section className="screen">
    {coachHeader}
    <CoachQuickQuestions locale={locale} prompts={coachUi.prompts} busy={coachRequestPending} onQuestion={(prompt) => void sendCoachMessage(prompt)} />
    <section className="kui-coach-conversation" aria-labelledby="native-coach-conversation-title">
      <h2 id="native-coach-conversation-title">{coachUi.conversation}</h2>
      {displayedActionResult && <CoachProductiveActionResult locale={locale} result={displayedActionResult} busy={busy} onUndo={displayedActionResult.status === "applied" ? () => void undoAction(displayedActionResult) : undefined} />}
      {response && <><CoachStructuredResponse locale={locale} answer={response.output} view={coachView} safetyStop={response.safety.disposition === "stop"}>
        {responseActions.length ? responseActions.map((action) => <article className="kui-coach-proposal" key={action.proposalId}><div className="kui-coach-proposal-heading"><Bot aria-hidden="true" /><span><small>{coachUi.action}</small><strong>{action.title}</strong><p>{action.summary}</p></span></div><CoachProposalDiff locale={locale} payload={action.payload} />{action.actionType === "adjust_calorie_target" && <CoachProductiveActionDetails locale={locale} />}<div className="kui-coach-proposal-actions"><button className="primary" aria-label={coachUi.accept} title={coachUi.accept} disabled={busy} onClick={() => void resolveAction(action, "accepted")}><Check />{coachUi.accept}</button><button className="secondary" aria-label={coachUi.dismiss} title={coachUi.dismiss} disabled={busy} onClick={() => void resolveAction(action, "dismissed")}><X />{coachUi.dismiss}</button></div><p className="kui-coach-proposal-trust"><ShieldCheck aria-hidden="true" />{coachUi.reviewBeforeApply}</p></article>) : undefined}
      </CoachStructuredResponse><AiSafetyNotice locale={locale} compact /></>}
      {coachRequestPending && <CoachProcessingState locale={locale} />}
      {coachFailureKind && <ProductStateNotice locale={locale} context="coach" compact kind={coachFailureKind} body={coachError || undefined} actionLabel={lastCoachPromptRef.current ? coachUi.retry : null} onAction={lastCoachPromptRef.current ? () => void sendCoachMessage(lastCoachPromptRef.current) : undefined} onSecondaryAction={() => onNavigate("/")} actionBusy={coachRequestPending} />}
      <form className="kui-coach-form native-coach-form" onSubmit={submit}><textarea value={message} onChange={(event) => setMessage(event.target.value)} placeholder={coachUi.questionPlaceholder} disabled={coachRequestPending} /><button className="primary" aria-label={coachUi.send} title={coachUi.send} disabled={coachRequestPending || !message.trim()}>{coachRequestPending ? <Loader2 className="spin" /> : <Send />}</button></form>
    </section>
    <button className="coach-meal-action" onClick={() => void captureMeal()} disabled={busy}><span><Camera /><strong>{mealCopy.photo}</strong><small>{mealCopy.private}</small></span><ChevronRight /></button>
    <p className="trust-copy"><ShieldCheck />{c.coachPrivacy}</p>
    {photoSourceOpen && <PhotoSourceSheet title={mealCopy.sourceTitle} body={mealCopy.sourceBody} cameraLabel={mealCopy.camera} galleryLabel={mealCopy.gallery} closeLabel={c.cancel} onClose={() => setPhotoSourceOpen(false)} onSelect={(source) => void captureMeal(source)} />}
    {capturedImage && <AppSheet open title={mealReview?.dishName || mealCopy.photo} closeLabel={c.cancel} onClose={() => { setCapturedImage(""); setMealReview(null); setMealError(""); setMealFailureKind(null) }} className="native-sheet coach-meal-sheet"><div className="captured-food"><img src={capturedImage} alt={mealCopy.photoAlt} />{busy && <AiProcessingState locale={locale} />}</div>{!busy && !mealReview && mealFailureKind && <ProductStateNotice locale={locale} context="food_scan" kind={mealFailureKind} body={mealError || undefined} onAction={() => void analyzeCapturedMeal(capturedImage)} onSecondaryAction={() => onNavigate("/nutrition")} actionBusy={busy} />}{mealReview && <><MealCompositionPanel locale={locale} dishName={mealReview.dishName} insights={mealReview.compositionInsights || []} /><div className="coach-score"><div><small>{mealCopy.fit}</small><strong>{mealScore}</strong></div><span>{mealCopy.reference}<b>{formatNumber(mealReview.referenceCoverage * 100, locale, { maximumFractionDigits: 0 })}%</b></span></div><p className="coach-meal-headline">{mealReview.headline}</p><div className="coach-meal-reasons">{mealReview.reasons.slice(0, 3).map((reason) => <p key={reason}>{reason}</p>)}</div><AiSafetyNotice locale={locale} compact />{mealReview.clarification && <FoodClarificationControl locale={locale} clarification={mealReview.clarification} busy={busy} onAnswer={(answer) => void answerMealClarification(answer)} />}<div className="section-heading spaced"><span>{mealCopy.ingredients}</span></div><div className="coach-meal-items">{mealReview.items.map((item, index) => <div key={`${item.name}-${index}`}><FoodVisualThumb visual={item.visual || item.reference?.visual} name={item.name} locale={locale} /><input value={item.name} onChange={(event) => updateMealItem(index, "name", event.target.value)} /><label><input type="number" min="1" max="3000" value={Math.round(item.estimatedGrams)} onChange={(event) => updateMealItem(index, "estimatedGrams", Number(event.target.value))} /><span>g</span></label><CoachMealItemMacros item={item} locale={locale} copy={mealCopy} /></div>)}</div><label className="coach-meal-type"><span>{mealCopy.meal}</span><select value={mealType} onChange={(event) => setMealType(event.target.value as MealType)}><option value="Frühstück">{mealCopy.breakfast}</option><option value="Mittagessen">{mealCopy.lunch}</option><option value="Abendessen">{mealCopy.dinner}</option><option value="Snacks">{mealCopy.snacks}</option></select></label><button className="primary full" disabled={busy || Boolean(mealReview.clarification) || mealReview.items.some((item) => !item.name.trim() || item.estimatedGrams <= 0)} onClick={() => void confirmMeal()}>{busy ? <Loader2 className="spin" /> : <Check />}{mealCopy.confirm}</button></>}</AppSheet>}
  </section>
}

function productiveResultFromMobileRows(rows: Array<Record<string, any>>): ProductiveCoachActionResult | null {
  const row = rows.find((item) => item.action_type === "adjust_calorie_target" && (item.status === "applied" || item.status === "undone"))
  if (!row) return null
  const before = Number(row.before_snapshot?.caloriesTarget ?? row.payload?.before)
  const after = Number(row.proposed_after_snapshot?.caloriesTarget ?? row.payload?.after)
  if (!Number.isFinite(before) || !Number.isFinite(after)) return null
  return {
    actionId: String(row.id),
    proposalId: String(row.id),
    status: row.status,
    actionType: "adjust_calorie_target",
    route: "/nutrition",
    beforeSnapshot: { caloriesTarget: before },
    afterSnapshot: { caloriesTarget: after },
    appliedAt: row.applied_at ? String(row.applied_at) : null,
    undoneAt: row.undone_at ? String(row.undone_at) : null,
    resultVersion: Number(row.result_version || 0),
    replayed: true,
  }
}

function coachProductiveErrorMessage(error: unknown, locale: Locale, fallback: string) {
  const code = isKryvioApiError(error) ? error.serverCode || error.code : error instanceof Error ? error.message : ""
  const c = coachProductiveActionCopy(locale)
  if (code === "action_expired") return c.expired
  if (code === "stale_recommendation" || code === "stale_product_truth") return c.stale
  if (code === "action_conflict" || code === "undo_conflict") return c.conflict
  if (code === "proposal_already_resolved" || code === "action_not_applied") return c.alreadyResolved
  if (code === "coach_action_unavailable" || code === "undo_failed" || code === "resolve_failed") return c.unavailable
  return fallback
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

function MoreScreen({ session, data, copy: c, locale, healthRead, lastSync, message, syncing, onSync, onConnect, onRefresh, onLogout }: { session: Session; data: MobileData | null; copy: Copy; locale: Locale; healthRead: NativeHealthReadState; lastSync: string; message: string; syncing: boolean; onSync: () => void; onConnect: () => void; onRefresh: () => void; onLogout: () => void }) {
  const [consentBusy, setConsentBusy] = useState(false)
  const permission = data?.device?.permission_status || {}
  const entries = Object.entries(permission)
  const granted = entries.filter(([, value]) => value === "granted").length
  const permissionState = entries.length ? granted === entries.length ? "granted" : granted ? "partial" : "denied" : "not_requested"
  const connected = data?.device?.status === "connected" || granted > 0
  const syncOrRequestPermissions = permissionState === "granted" ? onSync : onConnect
  const provider = Capacitor.getPlatform() === "ios" ? "Apple Health" : "Health Connect"
  const trustView = createNativeDevicesTrustView({
    locale,
    provider,
    connected,
    permissions: permission,
    signals: data?.healthSignals || [],
    healthRead,
    syncing,
    offline: typeof navigator !== "undefined" && !navigator.onLine,
    usedSignalKeys: data?.truth.recommendation?.evidence.map((evidence) => evidence.signal) ?? [],
    lastSyncedAt: data?.device?.last_sync_at || lastSync || null,
  })
  const repairSignal = (action: "connect_health" | "grant_permission" | "sync_now" | "add_weight" | null) => {
    if (action === "connect_health" || action === "grant_permission") onConnect()
    else onSync()
  }
  if (!data?.healthConsent.granted) return <section className="screen devices-screen"><DevicesTrustPanel view={trustView} /><HealthConsentGate locale={locale} busy={consentBusy} compact onGrant={async () => { setConsentBusy(true); try { await setMobileHealthConsent(session, true); onRefresh() } finally { setConsentBusy(false) } }} /><button className="account-action" onClick={onLogout}><LogOut />{c.logout}</button></section>
  if (!data.wearableConsent.granted) return <section className="screen devices-screen"><DevicesTrustPanel view={trustView} /><WearableConsentGate locale={locale} busy={consentBusy} compact onGrant={async () => { setConsentBusy(true); try { await setMobileWearableConsent(session, true); onRefresh() } finally { setConsentBusy(false) } }} /><button className="account-action" onClick={onLogout}><LogOut />{c.logout}</button></section>
  return <section className="screen">
    <DevicesTrustPanel view={trustView} onPrimary={syncOrRequestPermissions} onRepair={repairSignal} />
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
    sleepMinutes !== null ? `${formatMetric(sleepMinutes / 60, "h", locale, { maximumFractionDigits: 1 })} ${c.sleep}` : null,
    hrv !== null ? `${formatMetric(hrv, "ms", locale, { maximumFractionDigits: 0 })} ${c.hrv}` : null,
  ].filter((value): value is string => Boolean(value))
  const details = [
    restingHeartRate !== null ? `${formatMetric(restingHeartRate, "bpm", locale, { maximumFractionDigits: 0 })} ${c.restingHeartRate}` : averageHeartRate !== null ? `${formatMetric(averageHeartRate, "bpm", locale, { maximumFractionDigits: 0 })} ${text.averageHeartRate}` : null,
    steps !== null ? `${formatMetric(steps, "steps", locale, { maximumFractionDigits: 0 })}` : null,
    activeEnergy !== null ? `${formatMetric(activeEnergy, "kcal", locale, { maximumFractionDigits: 0 })} ${c.activeEnergy}` : null,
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
function aiFailureMessage(error: unknown, locale: Locale, fallback: string, plan?: "free" | "pro" | "ultra") {
  if (!isKryvioApiError(error)) return fallback
  const copy = {
    de: { consent: "Aktiviere zuerst die ausdrückliche Einwilligung für personalisierte Analysen.", limit: "Dein AI-Limit ist für diesen Zeitraum erreicht.", config: "Der AI-Dienst ist noch nicht vollständig konfiguriert.", timeout: "Die Analyse hat zu lange gedauert. Dein Foto wurde nicht gespeichert.", offline: "Keine Verbindung. AI-Aufrufe werden nicht automatisch wiederholt.", auth: "Deine Sitzung ist abgelaufen. Melde dich erneut an." },
    en: { consent: "Grant explicit consent before using personalized analysis.", limit: "Your AI limit has been reached for this period.", config: "The AI service is not fully configured yet.", timeout: "The analysis took too long. Your photo was not stored.", offline: "No connection. AI requests are not retried automatically.", auth: "Your session has expired. Sign in again." },
    tr: { consent: "Kişiselleştirilmiş analiz için önce açık izin ver.", limit: "Bu dönem için AI limitine ulaştın.", config: "AI hizmeti henüz tam yapılandırılmadı.", timeout: "Analiz çok uzun sürdü. Fotoğrafın saklanmadı.", offline: "Bağlantı yok. AI istekleri otomatik tekrarlanmaz.", auth: "Oturumun sona erdi. Yeniden giriş yap." },
  }[locale]
  if (error.serverCode === "ai_scan_limit_reached") return plan === "free" ? {
    de: "Deine 3 kostenlosen Food Scans sind heute verwendet. Suche Lebensmittel, nutze den Barcode oder erfasse die Mahlzeit manuell.",
    en: "You have used today's 3 free Food Scans. Search for food, use the barcode, or log the meal manually.",
    tr: "Bugünkü 3 ücretsiz Food Scan hakkını kullandın. Yiyecek ara, barkodu kullan veya öğünü elle ekle.",
  }[locale] : {
    de: "Dein Food-Scan-Kontingent ist verwendet. Suche Lebensmittel, nutze den Barcode oder erfasse die Mahlzeit manuell.",
    en: "Your Food Scan allowance is used. Search for food, use the barcode, or log the meal manually.",
    tr: "Food Scan hakkın kullanıldı. Yiyecek ara, barkodu kullan veya öğünü elle ekle.",
  }[locale]
  if (error.serverCode === "fair_use_throttled") return {
    de: "Food Scan wurde wegen ungewöhnlich hoher Anfragefrequenz vorübergehend gedrosselt. Normale persönliche Nutzung bleibt unbegrenzt.",
    en: "Food Scan was temporarily throttled because of unusually high request frequency. Normal personal use remains unlimited.",
    tr: "Olağandışı yüksek istek sıklığı nedeniyle Food Scan geçici olarak yavaşlatıldı. Normal kişisel kullanım sınırsız kalır.",
  }[locale]
  if (error.code === "health_consent_required") return copy.consent
  if (error.code === "limit_reached") return copy.limit
  if (error.code === "configuration_missing") return copy.config
  if (error.code === "timeout") return copy.timeout
  if (error.code === "offline") return copy.offline
  if (error.code === "unauthorized") return copy.auth
  return fallback
}
function hasSpecificAiFailureCopy(error: unknown) {
  if (!isKryvioApiError(error)) return false
  return error.code === "health_consent_required"
    || error.code === "limit_reached"
    || error.code === "configuration_missing"
    || error.code === "unauthorized"
    || error.serverCode === "ai_scan_limit_reached"
    || error.serverCode === "fair_use_throttled"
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
