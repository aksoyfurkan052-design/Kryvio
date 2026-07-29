"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { AlertTriangle, Barcode, Camera, ImageUp, RotateCcw, Search, ShieldCheck, X } from "lucide-react"
import { Button } from "@/components/ui/Button"
import { Input, Select } from "@/components/ui/Input"
import { useOverlayViewport } from "@/components/ui/useOverlayViewport"
import { useFitCore } from "@/components/providers/FitCoreProvider"
import { captureProductEvent } from "@/lib/analytics"
import { canUseAiFood, canUseBarcode } from "@/lib/rewards"
import { mealLabel, t } from "@/lib/i18n"
import { AiProcessingState, FoodReviewSheet, MealCompositionPanel, MealFeedbackPanel, ProductStateNotice, classifyProductState, type ProductStateKind } from "@kryvio/product-ui"
import { createFoodReviewDraft, createNutritionToday, type FoodReviewDraft, type MealCoachFeedback } from "@kryvio/core"
import { confirmMealDrafts } from "@/lib/mealApi"
import { reviewDraftFromScanItem, reviewDraftFromSearchResult } from "@/lib/nutritionProfile"
import type { FoodAssumption, FoodClarification, FoodScanItemV2, MealCompositionInsight } from "@/lib/types"
import type { FoodSearchResult, Locale, MealType, ScanFlowState } from "@/lib/types"

type ScannerMode = "barcode" | "food"
type AiItem = FoodScanItemV2
type DetectorResult = { rawValue?: string }

declare global {
  interface Window {
    BarcodeDetector?: new (options?: { formats?: string[] }) => { detect: (source: CanvasImageSource) => Promise<DetectorResult[]> }
  }
}

const meals: MealType[] = ["Frühstück", "Mittagessen", "Abendessen", "Snacks"]
const copy = {
  de: { title: "Smart Scan", barcode: "Barcode", food: "Essen", point: "Barcode ruhig im Rahmen halten", pointFood: "Mahlzeit vollständig ins Bild bringen", confirming: "Code wird bestätigt", found: "Produkt gefunden", notFound: "Kein Produkt gefunden. Du kannst den EAN prüfen oder manuell suchen.", cameraDenied: "Kamerazugriff fehlt. Erlaube die Kamera oder wähle ein Foto.", cameraUnavailable: "Auf diesem Gerät ist keine Kamera verfügbar.", capture: "Foto aufnehmen", choosePhoto: "Foto wählen", analyzing: "Foto wird lokal vorbereitet und einmal analysiert", review: "Vor dem Speichern prüfen", retake: "Neues Foto", imageBad: "Das Bild ist zu dunkel, unscharf oder zeigt kein erkennbares Essen.", noResult: "Es wurden keine Lebensmittel erfunden. Nutze ein neues Foto oder die manuelle Eingabe.", manualEan: "EAN manuell eingeben", source: "Quelle", quality: "Datenqualität", age: "Stand", privacy: "Kryvio speichert das Bild nicht. Es wird verkleinert, von Metadaten befreit und einmalig an den AI-Dienst übertragen.", close: "Scanner schließen", scanAgain: "Erneut scannen", sessionExpired: "Deine Sitzung ist abgelaufen. Melde dich erneut an.", consentRequired: "Aktiviere zuerst die Einwilligung für personalisierte Fitnessdaten.", scanLimitReached: "Dein Food-Scan-Kontingent ist verwendet. Suche Lebensmittel, nutze den Barcode oder erfasse die Mahlzeit manuell.", fairUseThrottled: "Food Scan wurde wegen ungewöhnlich hoher Anfragefrequenz vorübergehend gedrosselt. Normale persönliche Nutzung bleibt unbegrenzt.", rateLimited: "Zu viele Anfragen. Warte kurz und versuche es erneut.", serviceUnavailable: "Der Dienst ist gerade nicht erreichbar. Dein Bild wurde nicht gespeichert." },
  en: { title: "Smart Scan", barcode: "Barcode", food: "Food", point: "Hold the barcode steady inside the frame", pointFood: "Keep the full meal inside the frame", confirming: "Confirming code", found: "Product found", notFound: "No product found. Check the EAN or use manual search.", cameraDenied: "Camera access is missing. Allow the camera or choose a photo.", cameraUnavailable: "No camera is available on this device.", capture: "Take photo", choosePhoto: "Choose photo", analyzing: "Preparing the image locally and analyzing it once", review: "Review before saving", retake: "New photo", imageBad: "The image is too dark, blurry or contains no recognizable food.", noResult: "No foods were invented. Use a new photo or manual entry.", manualEan: "Enter EAN manually", source: "Source", quality: "Data quality", age: "Updated", privacy: "Kryvio does not store the image. It is resized, stripped of metadata and sent once to the AI service.", close: "Close scanner", scanAgain: "Scan again", sessionExpired: "Your session expired. Sign in again.", consentRequired: "Enable consent for personalized fitness data first.", scanLimitReached: "Your Food Scan allowance is used. Search for food, use the barcode, or log the meal manually.", fairUseThrottled: "Food Scan was temporarily throttled because of unusually high request frequency. Normal personal use remains unlimited.", rateLimited: "Too many requests. Wait briefly and try again.", serviceUnavailable: "The service is currently unavailable. Your image was not stored." },
  tr: { title: "Akıllı Tarama", barcode: "Barkod", food: "Yemek", point: "Barkodu çerçevenin içinde sabit tut", pointFood: "Öğünün tamamını çerçeveye al", confirming: "Kod doğrulanıyor", found: "Ürün bulundu", notFound: "Ürün bulunamadı. EAN kodunu kontrol et veya elle ara.", cameraDenied: "Kamera izni yok. Kameraya izin ver veya fotoğraf seç.", cameraUnavailable: "Bu cihazda kamera kullanılamıyor.", capture: "Fotoğraf çek", choosePhoto: "Fotoğraf seç", analyzing: "Görsel cihazda hazırlanıyor ve bir kez analiz ediliyor", review: "Kaydetmeden önce kontrol et", retake: "Yeni fotoğraf", imageBad: "Görsel çok karanlık, bulanık veya tanınabilir yemek içermiyor.", noResult: "Yiyecek uydurulmadı. Yeni fotoğraf veya manuel giriş kullan.", manualEan: "EAN kodunu elle gir", source: "Kaynak", quality: "Veri kalitesi", age: "Güncelleme", privacy: "Kryvio görseli saklamaz. Küçültülür, meta verileri kaldırılır ve AI hizmetine bir kez gönderilir.", close: "Tarayıcıyı kapat", scanAgain: "Tekrar tara", sessionExpired: "Oturumun sona erdi. Yeniden giriş yap.", consentRequired: "Önce kişiselleştirilmiş fitness verileri iznini etkinleştir.", scanLimitReached: "Food Scan hakkın kullanıldı. Yiyecek ara, barkodu kullan veya öğünü elle ekle.", fairUseThrottled: "Olağandışı yüksek istek sıklığı nedeniyle Food Scan geçici olarak yavaşlatıldı. Normal kişisel kullanım sınırsız kalır.", rateLimited: "Çok fazla istek gönderildi. Kısa süre bekleyip tekrar dene.", serviceUnavailable: "Hizmete şu anda ulaşılamıyor. Görselin kaydedilmedi." },
} as const

export function ScannerOverlay({ open, onClose, initialMode = "barcode", onManual }: { open: boolean; onClose: () => void; initialMode?: ScannerMode; onManual?: () => void }) {
  const { state, stats, targets, dispatch, session, reloadLiveData } = useFitCore()
  const locale = state.settings.locale
  const c = copy[locale]
  const viewportHeight = useOverlayViewport(open)
  const reduceMotion = useReducedMotion()
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const controlsRef = useRef<{ stop: () => void } | null>(null)
  const detectorLoopRef = useRef<number | null>(null)
  const startTimerRef = useRef<number | null>(null)
  const lastDetectionRef = useRef({ code: "", count: 0, at: 0 })
  const analyzedImageRef = useRef("")
  const resetCaptureRef = useRef<(nextMode?: ScannerMode) => void>(() => undefined)
  const analyzeFoodRef = useRef<(image: string) => Promise<void>>(async () => undefined)
  const [mode, setMode] = useState<ScannerMode>(initialMode)
  const [flow, setFlow] = useState<ScanFlowState>("idle")
  const [message, setMessage] = useState("")
  const [failureState, setFailureState] = useState<ProductStateKind | null>(null)
  const [snapshot, setSnapshot] = useState("")
  const [foodImage, setFoodImage] = useState("")
  const [ean, setEan] = useState("")
  const [meal, setMeal] = useState<MealType>("Mittagessen")
  const [items, setItems] = useState<AiItem[]>([])
  const [drafts, setDrafts] = useState<Array<FoodReviewDraft & { estimatedGrams?: number }>>([])
  const [feedback, setFeedback] = useState<MealCoachFeedback | null>(null)
  const [clarification, setClarification] = useState<FoodClarification | null>(null)
  const [warnings, setWarnings] = useState<string[]>([])
  const [dishName, setDishName] = useState("")
  const [assumption, setAssumption] = useState<FoodAssumption | null>(null)
  const [compositionInsights, setCompositionInsights] = useState<MealCompositionInsight[]>([])
  const barcodeAllowed = canUseBarcode(state.user.plan, state.rewardWallet)
  const foodAllowed = canUseAiFood(state.user.plan, state.rewardWallet)
  const busy = flow === "looking_up" || flow === "analyzing" || flow === "requesting_permission"
  const nutritionToday = useMemo(() => createNutritionToday({ calories: stats.calories, protein: stats.protein, carbs: stats.carbs, fat: stats.fat }, { calories: targets.caloriesTarget, protein: targets.proteinTarget, carbs: targets.carbsTarget, fat: targets.fatTarget }), [stats.calories, stats.carbs, stats.fat, stats.protein, targets.caloriesTarget, targets.carbsTarget, targets.fatTarget, targets.proteinTarget])

  resetCaptureRef.current = resetCapture
  analyzeFoodRef.current = analyzeFood

  useEffect(() => {
    if (!open) { stopCamera(); return }
    setMode(initialMode)
    resetCaptureRef.current(initialMode)
    return () => stopCamera()
  }, [initialMode, open])

  useEffect(() => {
    if (!open || mode !== "food" || !foodImage || analyzedImageRef.current === foodImage) return
    analyzedImageRef.current = foodImage
    void analyzeFoodRef.current(foodImage)
  }, [foodImage, mode, open])

  function resetCapture(nextMode = mode) {
    stopCamera()
    setFlow("idle")
    setMessage("")
    setFailureState(null)
    setSnapshot("")
    setFoodImage("")
    setItems([])
    setDrafts([])
    setFeedback(null)
    setClarification(null)
    setWarnings([])
    setDishName("")
    setAssumption(null)
    setCompositionInsights([])
    setEan("")
    analyzedImageRef.current = ""
    lastDetectionRef.current = { code: "", count: 0, at: 0 }
    if (open) startTimerRef.current = window.setTimeout(() => { startTimerRef.current = null; void startCamera(nextMode) }, 60)
  }

  function switchMode(next: ScannerMode) {
    if (next === mode) return
    setMode(next)
    resetCapture(next)
  }

  async function startCamera(nextMode: ScannerMode) {
    if (!navigator.mediaDevices?.getUserMedia) { setFlow("error"); setFailureState("error"); setMessage(c.cameraUnavailable); return }
    setFlow("requesting_permission")
    setMessage("")
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
      streamRef.current = stream
      const video = videoRef.current
      if (!video) { stopCamera(); return }
      video.srcObject = stream
      await video.play()
      setFlow("detecting")
      if (nextMode === "barcode") await startBarcodeDetection(video)
    } catch (error) {
      setFlow("error")
      setFailureState(classifyProductState(error, { online: navigator.onLine, fallback: "permission_denied" }))
      setMessage(c.cameraDenied)
    }
  }

  async function startBarcodeDetection(video: HTMLVideoElement) {
    if (window.BarcodeDetector) {
      const detector = new window.BarcodeDetector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128"] })
      let lastFrame = 0
      const scan = async (time: number) => {
        if (!streamRef.current) return
        if (time - lastFrame > 160 && video.readyState >= 2) {
          lastFrame = time
          try {
            const results = await detector.detect(video)
            const code = results[0]?.rawValue?.replace(/\D/g, "")
            if (code) confirmDetection(code)
          } catch {}
        }
        detectorLoopRef.current = window.requestAnimationFrame(scan)
      }
      detectorLoopRef.current = window.requestAnimationFrame(scan)
      return
    }
    try {
      const { BrowserMultiFormatReader } = await import("@zxing/browser")
      const reader = new BrowserMultiFormatReader()
      controlsRef.current = await reader.decodeFromVideoElement(video, (result) => {
        const code = result?.getText().replace(/\D/g, "")
        if (code) confirmDetection(code)
      })
    } catch {
      setMessage(c.manualEan)
    }
  }

  function confirmDetection(code: string) {
    if (busy || drafts.length) return
    const now = Date.now()
    const last = lastDetectionRef.current
    const count = last.code === code && now - last.at < 1600 ? last.count + 1 : 1
    lastDetectionRef.current = { code, count, at: now }
    setEan(code)
    setMessage(`${c.confirming} · ${count}/3`)
    if (count >= 3) void freezeAndLookup(code)
  }

  async function freezeAndLookup(code: string) {
    const frame = await captureVideoFrame(videoRef.current)
    if (frame) setSnapshot(frame)
    stopCamera()
    await lookupBarcode(code)
  }

  async function lookupBarcode(code: string) {
    const clean = code.replace(/\D/g, "")
    if (!clean || !barcodeAllowed) return
    setFlow("looking_up")
    setMessage("")
    setFailureState(null)
    try {
      if (!session?.access_token) throw Object.assign(new Error("authentication_required"), { status: 401, code: "authentication_required" })
      const response = await fetchWithDeadline(`/api/barcode/${encodeURIComponent(clean)}?locale=${locale}`, { headers: { Authorization: `Bearer ${session.access_token}`, "X-Request-ID": crypto.randomUUID() } }, 10_000)
      const payload = await response.json().catch(() => null)
      if (!response.ok) throw Object.assign(new Error(scanApiError(locale, payload?.error, c.notFound)), { status: response.status, code: payload?.error })
      if (!payload?.found || !payload.product) throw Object.assign(new Error(c.notFound), { status: 404, code: "not_found" })
      const result = normalizeProduct(payload.product, locale)
      setDrafts([reviewDraftFromSearchResult(result, meal)])
      setFlow("review")
      setMessage(c.found)
      captureProductEvent("barcode_detected", { source: payload.source || "open_food_facts" })
    } catch (error) {
      setDrafts([])
      setFlow("error")
      setFailureState(classifyProductState(error, { online: navigator.onLine }))
      setMessage(error instanceof Error && error.message ? error.message : c.notFound)
    }
  }

  async function captureFood() {
    const frame = await captureVideoFrame(videoRef.current)
    if (!frame) { setFlow("error"); setFailureState("error"); setMessage(c.cameraUnavailable); return }
    stopCamera()
    setSnapshot(frame)
    setFoodImage(frame)
    setFlow("captured")
  }

  async function chooseFoodPhoto(file?: File) {
    if (!file) return
    try {
      const image = await compressImage(file)
      stopCamera()
      setSnapshot(image)
      setFoodImage(image)
      setFlow("captured")
    } catch {
      setFlow("error")
      setFailureState("no_result")
      setMessage(c.imageBad)
    }
  }

  async function analyzeFood(image: string) {
    if (!foodAllowed) { setFlow("error"); setFailureState("error"); setMessage(t(locale, "noAiCredits")); return }
    if (!session?.access_token) { setFlow("error"); setFailureState("auth_error"); setMessage(t(locale, "aiFailed")); return }
    setFlow("analyzing")
    setMessage(c.analyzing)
    setFailureState(null)
    captureProductEvent("food_scan_started", { locale, plan: state.user.plan })
    try {
      const response = await fetchWithDeadline("/api/ai/food-scan", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}`, "Idempotency-Key": crypto.randomUUID() }, body: JSON.stringify({ image, locale }) }, 22_000)
      const payload = await response.json().catch(() => null)
      if (!response.ok) throw Object.assign(new Error(typeof payload?.summary === "string" ? payload.summary : scanApiError(locale, payload?.error, c.serviceUnavailable)), { status: response.status, code: payload?.error })
      if (payload?.needsRetake) { setItems([]); setWarnings(payload.warnings || []); setFlow("error"); setFailureState("no_result"); setMessage(c.imageBad); return }
      const nextItems = Array.isArray(payload?.items) ? payload.items as AiItem[] : []
      if (!nextItems.length) { setItems([]); setWarnings(payload?.warnings || []); setFlow("error"); setFailureState("no_result"); setMessage(c.noResult); return }
      setItems(nextItems)
      setDrafts(scanDrafts(nextItems, meal))
      setClarification(payload?.clarification ?? null)
      setWarnings(Array.isArray(payload?.warnings) ? payload.warnings : [])
      setDishName(typeof payload?.dishName === "string" ? payload.dishName : "")
      setAssumption(payload?.assumption ?? null)
      setCompositionInsights(Array.isArray(payload?.compositionInsights) ? payload.compositionInsights : [])
      setFlow("review")
      setMessage("")
      captureProductEvent("food_scan_analyzed", { source: payload.source || "ai", item_count: nextItems.length, confidence_band: confidenceBand(Number(payload?.confidence || 0)) })
    } catch (error) {
      setItems([])
      setFlow("error")
      setFailureState(classifyProductState(error, { online: navigator.onLine }))
      setMessage(error instanceof Error && error.message ? error.message : c.serviceUnavailable)
    }
  }

  async function saveDrafts() {
    if (!drafts.length || !session) return
    setFlow("looking_up")
    try {
      const result = await confirmMealDrafts({ session, locale, mealType: meal, drafts })
      if (mode === "barcode" && state.user.plan === "free") dispatch({ type: "useScanCredit", scan: "barcode" })
      captureProductEvent(mode === "food" ? "food_scan_confirmed" : "barcode_confirmed", { source: mode === "food" ? "ai" : "open_food_facts", item_count: drafts.length, edited: drafts.some((draft) => draft.corrected) })
      await reloadLiveData()
      setFeedback(result.feedback)
      setItems([]); setDrafts([]); setFlow("review")
    } catch (error) { setFlow("error"); setFailureState(classifyProductState(error, { online: navigator.onLine })); setMessage(error instanceof Error ? error.message : c.noResult) }
  }

  async function rematchDraft(index: number, name: string) {
    if (!session) return
    setFlow("looking_up")
    try {
      const response = await fetch(`/api/foods/reference?q=${encodeURIComponent(name)}&locale=${locale}`, { headers: { Authorization: `Bearer ${session.access_token}` } })
      const payload = await response.json().catch(() => null)
      if (!response.ok || !payload?.nutrientProfile) throw new Error(payload?.error || c.noResult)
      setDrafts((current) => current.map((draft, itemIndex) => itemIndex === index ? createFoodReviewDraft({ id: draft.id, name, originalName: name, brand: payload.reference?.brand || draft.brand, barcode: payload.reference?.barcode || draft.barcode, mealType: meal, grams: draft.grams, profile: payload.nutrientProfile }) : draft))
      setFlow("review")
    } catch (error) { setFlow("error"); setFailureState(classifyProductState(error, { online: navigator.onLine })); setMessage(error instanceof Error ? error.message : c.noResult) }
  }

  async function answerClarification(answer: string) {
    if (!clarification || !session?.access_token) return
    setFlow("analyzing")
    try {
      const optionId = assumption?.options.find((option) => option.label === answer)?.id
      const response = await fetch("/api/foods/reconcile", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}`, "Idempotency-Key": crypto.randomUUID() }, body: JSON.stringify({ locale, dishName, items, assumption, clarification: { type: clarification.type, answer, optionId, customGrams: optionId ? undefined : Number(answer) || undefined } }) })
      const payload = await response.json().catch(() => null)
      if (!response.ok || !Array.isArray(payload?.items)) throw new Error(c.noResult)
      setItems(payload.items)
      setDrafts(scanDrafts(payload.items, meal))
      setClarification(null)
      setAssumption(null)
      setDishName(typeof payload?.dishName === "string" ? payload.dishName : dishName)
      setCompositionInsights(Array.isArray(payload?.compositionInsights) ? payload.compositionInsights : [])
    } catch (error) { setMessage(error instanceof Error ? error.message : c.noResult) }
    finally { setFlow("review") }
  }

  function stopCamera() {
    if (startTimerRef.current !== null) window.clearTimeout(startTimerRef.current)
    startTimerRef.current = null
    controlsRef.current?.stop()
    controlsRef.current = null
    if (detectorLoopRef.current !== null) window.cancelAnimationFrame(detectorLoopRef.current)
    detectorLoopRef.current = null
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
  }

  if (typeof document === "undefined") return null
  return createPortal(<AnimatePresence>{open && <motion.div className="fixed inset-0 z-[1200] min-h-0 overflow-hidden bg-[#07080a] text-white" style={viewportHeight ? { height: viewportHeight } : undefined} initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduceMotion ? undefined : { opacity: 0 }}>
    <div className="flex h-full min-h-0 flex-col">
      <header className="safe-top shrink-0 border-b border-white/[0.08] bg-[#08090b]/96 px-4 pb-3 pt-3 backdrop-blur-xl">
        <div className="flex items-center justify-between gap-3"><div><p className="text-[0.62rem] font-semibold uppercase text-white/30">Kryvio Vision</p><h2 className="mt-1 text-xl font-semibold">{c.title}</h2></div><button onClick={onClose} aria-label={c.close} className="grid h-11 w-11 place-items-center rounded-lg border border-white/[0.1] bg-white/[0.035]"><X className="h-5 w-5" /></button></div>
        <div className="mt-3 grid grid-cols-2 rounded-lg bg-white/[0.045] p-1" role="tablist"><ModeButton active={mode === "barcode"} icon={Barcode} label={c.barcode} onClick={() => switchMode("barcode")} /><ModeButton active={mode === "food"} icon={Camera} label={c.food} onClick={() => switchMode("food")} /></div>
      </header>
      <div className="mobile-scroll safe-bottom min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto w-full max-w-5xl px-4 py-4 sm:px-6">
          {!((mode === "barcode" ? barcodeAllowed : foodAllowed)) && <div className="mb-4 rounded-lg border border-core-orange/25 bg-core-orange/[0.07] p-4 text-sm font-semibold text-[#e8c784]">{mode === "barcode" ? t(locale, "noCredits") : t(locale, "noAiCredits")}</div>}
          <div className="grid gap-5 lg:grid-cols-[1.05fr_.95fr]">
            <div>
              <div className="relative overflow-hidden rounded-lg border border-white/[0.1] bg-black" style={{ aspectRatio: "3 / 4", maxHeight: "min(62dvh, 680px)" }}>
                <video ref={videoRef} muted playsInline className={`h-full w-full object-cover transition-opacity duration-200 ${snapshot ? "opacity-0" : "opacity-90"}`} />
                {snapshot && <img src={snapshot} alt="Captured scan" className="absolute inset-0 h-full w-full object-cover" />}
                {!snapshot && <div className="pointer-events-none absolute inset-0 grid place-items-center p-8"><div className={`${mode === "barcode" ? "aspect-[1.8/1] w-full max-w-[330px]" : "aspect-square w-[76%] max-w-[360px]"} rounded-lg border border-[#d8d4cb]/70`} /></div>}
                <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-black/65 to-transparent px-4 pb-10 pt-4"><p className="text-center text-xs font-semibold text-white/75">{mode === "barcode" ? c.point : c.pointFood}</p></div>
                {busy && <div className="absolute inset-0 grid place-items-center bg-black/58 p-5 backdrop-blur-sm"><AiProcessingState locale={locale} label={mode === "food" ? c.analyzing : c.confirming} /></div>}
                {mode === "food" && !snapshot && <div className="absolute inset-x-0 bottom-4 flex justify-center"><button onClick={captureFood} disabled={busy || !foodAllowed} aria-label={c.capture} className="grid h-16 w-16 place-items-center rounded-full border-4 border-white bg-white/15 shadow-[0_8px_30px_rgba(0,0,0,.45)]"><span className="h-11 w-11 rounded-full bg-white" /></button></div>}
              </div>
              <div className="mt-3 flex items-start gap-2 text-xs font-medium leading-5 text-white/34"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />{c.privacy}</div>
              {mode === "food" && <div className="mt-4 grid grid-cols-2 gap-2"><label className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/[0.1] bg-white/[0.04] px-4 text-sm font-semibold"><ImageUp className="h-4 w-4" />{c.choosePhoto}<input hidden type="file" accept="image/*" capture="environment" onChange={(event) => void chooseFoodPhoto(event.target.files?.[0])} /></label><Button variant="secondary" onClick={() => resetCapture("food")}><RotateCcw className="h-4 w-4" />{c.retake}</Button></div>}
              {mode === "barcode" && <div className="mt-4 grid grid-cols-[1fr_auto] gap-2"><Input value={ean} onChange={(event) => setEan(event.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder={c.manualEan} /><Button variant="secondary" onClick={() => void freezeAndLookup(ean)} disabled={!ean || busy || !barcodeAllowed}><Search className="h-4 w-4" /></Button></div>}
              {message && flow !== "error" && <p role="status" className="mt-4 flex gap-2 rounded-lg border border-white/[0.09] bg-white/[0.035] p-3 text-sm font-medium leading-5 text-white/55">{message}</p>}
              {flow === "error" && failureState && <div className="mt-4"><ProductStateNotice
                locale={locale}
                context={mode === "food" ? "food_scan" : "barcode"}
                kind={failureState}
                detail={failureState === "error" ? message : null}
                onAction={() => resetCapture(mode)}
                onSecondaryAction={onManual}
              /></div>}
            </div>
            <div className="min-h-[280px]">
              {feedback && <MealFeedbackPanel locale={locale} feedback={feedback} onClose={onClose} />}
              {!feedback && drafts.length > 0 && <section><Select className="mb-4 w-40" value={meal} onChange={(event) => { const next = event.target.value as MealType; setMeal(next); setDrafts((current) => current.map((draft) => ({ ...draft, mealType: next }))) }}>{meals.map((item) => <option key={item} value={item}>{mealLabel(locale, item)}</option>)}</Select><MealCompositionPanel locale={locale} dishName={dishName} insights={compositionInsights} /><FoodReviewSheet locale={locale} drafts={drafts} nutritionToday={nutritionToday} busy={busy} aiGenerated clarification={clarification} onDrafts={setDrafts} onAnswer={(answer) => void answerClarification(answer)} onRematch={(index, name) => void rematchDraft(index, name)} onSave={() => void saveDrafts()} />{warnings.map((warning) => <p key={warning} className="mt-2 flex gap-2 text-xs leading-5 text-[#d9c695]"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{warning}</p>)}</section>}
              {!feedback && !drafts.length && <div className="hidden min-h-[420px] place-items-center border-y border-white/[0.08] text-center lg:grid"><div><Camera className="mx-auto h-6 w-6 text-white/24" /><p className="mx-auto mt-4 max-w-xs text-sm font-medium leading-6 text-white/32">{mode === "barcode" ? c.point : c.pointFood}</p></div></div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  </motion.div>}</AnimatePresence>, document.body)
}

async function fetchWithDeadline(input: RequestInfo | URL, init: RequestInit, timeoutMs: number) {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort("request_timeout"), timeoutMs)
  try { return await fetch(input, { ...init, signal: controller.signal }) }
  finally { window.clearTimeout(timer) }
}

function ModeButton({ active, icon: Icon, label, onClick }: { active: boolean; icon: typeof Barcode; label: string; onClick: () => void }) {
  return <button role="tab" aria-selected={active} onClick={onClick} className={`flex h-10 items-center justify-center gap-2 rounded-md text-sm font-semibold transition ${active ? "bg-[#d8d4cb] text-[#090a0c]" : "text-white/42 hover:text-white"}`}><Icon className="h-4 w-4" />{label}</button>
}

function scanDrafts(items: AiItem[], meal: MealType) {
  return items.map((item, index) => ({ ...reviewDraftFromScanItem(item, meal, index), estimatedGrams: item.estimatedGrams }))
}

function normalizeProduct(raw: Record<string, any>, locale: Locale): FoodSearchResult {
  return {
    id: String(raw.id || `off:${raw.barcode || "unknown"}`), name: String(raw.name || t(locale, "unknownProduct")), brand: raw.brand || "Open Food Facts", barcode: raw.barcode,
    imageUrl: raw.imageUrl, servingGrams: Number(raw.servingGrams || raw.grams || 100), servingLabel: raw.servingLabel || `${Number(raw.servingGrams || raw.grams || 100)} g`,
    calories: Number(raw.calories || 0), protein: Number(raw.protein || 0), carbs: Number(raw.carbs || 0), fat: Number(raw.fat || 0), fiber: Number(raw.fiber || 0), sugar: Number(raw.sugar || 0), salt: Number(raw.salt || 0),
    micros: raw.micros || {}, availableNutrients: raw.availableNutrients, source: "open_food_facts", group: "brands", sourceLabel: raw.sourceLabel || "Open Food Facts", dataAge: raw.dataAge,
    quality: raw.quality === "good" ? "good" : "limited", nutrientProfile: raw.nutrientProfile, referenceToken: raw.referenceToken, visual: raw.visual || raw.nutrientProfile?.visual,
  }
}

async function captureVideoFrame(video: HTMLVideoElement | null) {
  if (!video || !video.videoWidth || !video.videoHeight) return ""
  const maxWidth = 1280
  const scale = Math.min(1, maxWidth / video.videoWidth)
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(video.videoWidth * scale)
  canvas.height = Math.round(video.videoHeight * scale)
  canvas.getContext("2d", { alpha: false })?.drawImage(video, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL("image/jpeg", 0.82)
}

async function compressImage(file: File) {
  if (!file.type.startsWith("image/")) throw new Error("unsupported")
  const bitmap = await createImageBitmap(file)
  const maxDimension = 1280
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  canvas.getContext("2d", { alpha: false })?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL("image/jpeg", 0.82)
}

function confidenceBand(value: number) {
  return value >= 0.85 ? "high" : value >= 0.65 ? "medium" : "low"
}

function scanApiError(locale: Locale, code: unknown, fallback: string) {
  const c = copy[locale]
  const key = String(code || "")
  if (key === "authentication_required" || key === "unauthorized") return c.sessionExpired
  if (key === "health_consent_required") return c.consentRequired
  if (key === "ai_scan_limit_reached") return c.scanLimitReached
  if (key === "fair_use_throttled") return c.fairUseThrottled
  if (["rate_limit_reached", "duplicate_request"].includes(key)) return c.rateLimited
  if (["provider_unavailable", "rate_limit_unavailable", "quota_unavailable", "gateway_not_configured", "food_scan_failed"].includes(key)) return c.serviceUnavailable
  return fallback
}
