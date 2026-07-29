"use client"

import Image from "next/image"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { ArrowLeft, ArrowRight, BatteryCharging, BrainCircuit, Camera, Check, ChevronRight, Clock3, Dumbbell, Gauge, ShieldCheck, Sparkles, X } from "lucide-react"
import { Button } from "@/components/ui/Button"
import { Logo } from "@/components/ui/Logo"
import { captureProductEvent } from "@/lib/analytics"
import { persistLocale, readStoredLocale } from "@/lib/localePreference"
import { confidenceLabel } from "@kryvio/product-ui"
import { isSupportedLocale } from "@kryvio/core"
import { publicFoodDemoSeed } from "./foodDemoSeed"

type DemoStep = "decision" | "food" | "workout"

const steps: DemoStep[] = ["decision", "food", "workout"]

type DecisionCopy = { kicker: string; focus: string; title: string; body: string; action: string; calibrated: string; readiness: string; status: string; confidence: string; sleep: string; sleepValue: string; energy: string; stress: string; reason: string; points: readonly string[] }
type FoodCopy = { kicker: string; title: string; body: string; imageAlt: string; detected: string; source: string; edit: string; confirm: string; confirmed: string; calories: string; protein: string; carbs: string; fat: string; warning: string }
type WorkoutCopy = { kicker: string; title: string; cue: string; set: string; weight: string; reps: string; rpe: string; complete: string; done: string; rest: string; next: string; finish: string; summary: string }
type DemoCopy = { close: string; time: string; labels: readonly string[]; decision: DecisionCopy; food: FoodCopy; workout: WorkoutCopy; next: string; back: string; create: string; privacy: string }

const copy: Record<"de" | "en" | "tr", DemoCopy> = {
  de: {
    close: "Demo schließen", time: "60-Sekunden-Demo", labels: ["Entscheidung", "Food Scan", "Training"],
    decision: { kicker: "Morning Briefing", focus: "Heute im Fokus", title: "Trainiere heute kontrolliert schwer.", body: "Deine Erholung ist stabil. Reduziere das Volumen leicht und halte die Intensität hoch.", action: "Upper Strength starten", calibrated: "4 Signale kalibriert", readiness: "Readiness", status: "Optimal", confidence: "Einschätzungssicherheit", sleep: "Schlaf", sleepValue: "7,8 Std.", energy: "Energie", stress: "Stress", reason: "Warum diese Entscheidung", points: ["7,8 Stunden Schlaf unterstützen hohe Intensität.", "Mittlere Muskelmüdigkeit spricht gegen zusätzliches Volumen.", "Noch 46 g Protein offen: nach dem Training einplanen."] },
    food: { kicker: "AI Food Scan", title: "Deine Mahlzeit. Vor dem Speichern überprüfbar.", body: "Kryvio markiert jede Schätzung und übernimmt nichts ungefragt.", imageAlt: "Schale mit Hähnchen, Reis und Salat für den AI Food Scan", detected: "3 Lebensmittel erkannt", source: "KI-Schätzung", edit: "Bearbeiten", confirm: "Mahlzeit bestätigen", confirmed: "Bestätigt und gespeichert", calories: "Kalorien", protein: "Protein", carbs: "Kohlenhydrate", fat: "Fett", warning: "Portionsgrößen sind geschätzt. Du bestätigst die finalen Werte." },
    workout: { kicker: "Fokussierte Einheit", title: "Kurzhantel-Bankdrücken", cue: "Nächster Satz: 32 kg × 8 bei RPE 8", set: "Satz", weight: "Gewicht", reps: "Wdh.", rpe: "RPE", complete: "Satz abschließen", done: "Erledigt", rest: "Pause", next: "Nächste Übung", finish: "Demo abschließen", summary: "Das ist Kryvio: eine Entscheidung, ein kontrollierter Ablauf, ein klarer nächster Schritt." },
    next: "Weiter", back: "Zurück", create: "Konto erstellen", privacy: "Nur Beispieldaten. Keine Speicherung." },
  en: {
    close: "Close demo", time: "60-second demo", labels: ["Decision", "Food Scan", "Training"],
    decision: { kicker: "Morning Briefing", focus: "Today's focus", title: "Train heavy with control today.", body: "Your recovery is stable. Reduce volume slightly and keep intensity high.", action: "Start Upper Strength", calibrated: "4 signals calibrated", readiness: "Readiness", status: "Optimal", confidence: "Confidence", sleep: "Sleep", sleepValue: "7.8 h", energy: "Energy", stress: "Stress", reason: "Why this decision", points: ["7.8 hours of sleep support high intensity.", "Moderate soreness argues against extra volume.", "46 g protein remain: plan it after training."] },
    food: { kicker: "AI Food Scan", title: "Your meal. Reviewable before saving.", body: "Kryvio labels every estimate and never applies it silently.", imageAlt: "Chicken, rice and salad bowl prepared for AI Food Scan", detected: "3 foods detected", source: "AI estimate", edit: "Edit", confirm: "Confirm meal", confirmed: "Confirmed and saved", calories: "Calories", protein: "Protein", carbs: "Carbs", fat: "Fat", warning: "Portion sizes are estimated. You confirm the final values." },
    workout: { kicker: "Focused Session", title: "Dumbbell Bench Press", cue: "Next set: 32 kg × 8 at RPE 8", set: "Set", weight: "Weight", reps: "Reps", rpe: "RPE", complete: "Complete set", done: "Done", rest: "Rest", next: "Next exercise", finish: "Finish demo", summary: "This is Kryvio: one decision, one controlled flow, one clear next step." },
    next: "Continue", back: "Back", create: "Create account", privacy: "Sample data only. Nothing is stored." },
  tr: {
    close: "Demoyu kapat", time: "60 saniyelik demo", labels: ["Karar", "Food Scan", "Antrenman"],
    decision: { kicker: "Sabah Brifingi", focus: "Bugünün odağı", title: "Bugün kontrollü ve ağır çalış.", body: "Toparlanman dengeli. Hacmi biraz azalt, yoğunluğu yüksek tut.", action: "Upper Strength başlat", calibrated: "4 sinyal kalibre edildi", readiness: "Hazırlık", status: "En iyi düzey", confidence: "Güven", sleep: "Uyku", sleepValue: "7,8 sa.", energy: "Enerji", stress: "Stres", reason: "Bu kararın nedeni", points: ["7,8 saat uyku yüksek yoğunluğu destekliyor.", "Orta düzey kas ağrısı ek hacme karşı işaret veriyor.", "46 g protein açık: antrenman sonrasına planla."] },
    food: { kicker: "AI Food Scan", title: "Öğünün. Kaydetmeden önce kontrol sende.", body: "Kryvio her tahmini işaretler ve hiçbir şeyi sessizce uygulamaz.", imageAlt: "AI Food Scan için hazırlanmış tavuk, pilav ve salata kasesi", detected: "3 yiyecek algılandı", source: "Yapay zeka tahmini", edit: "Düzenle", confirm: "Öğünü onayla", confirmed: "Onaylandı ve kaydedildi", calories: "Kalori", protein: "Protein", carbs: "Karbonhidrat", fat: "Yağ", warning: "Porsiyonlar tahminidir. Son değerleri sen onaylarsın." },
    workout: { kicker: "Odaklı Seans", title: "Dambıl Bench Press", cue: "Sıradaki set: 32 kg × 8, RPE 8", set: "Set", weight: "Ağırlık", reps: "Tekrar", rpe: "RPE", complete: "Seti tamamla", done: "Tamam", rest: "Dinlen", next: "Sonraki hareket", finish: "Demoyu bitir", summary: "Kryvio budur: tek karar, kontrollü akış ve net bir sonraki adım." },
    next: "Devam", back: "Geri", create: "Hesap oluştur", privacy: "Yalnızca örnek veri. Hiçbir şey kaydedilmez." },
}

export function DemoExperience() {
  const [locale, setLocale] = useState<keyof typeof copy>("en")
  const [step, setStep] = useState(0)
  const started = useRef(false)
  const c = copy[locale]

  useEffect(() => {
    const frame = new URLSearchParams(window.location.search).get("frame") as DemoStep | null
    const requestedLocale = new URLSearchParams(window.location.search).get("locale")
    const frameIndex = frame ? steps.indexOf(frame) : -1
    if (frameIndex >= 0) setStep(frameIndex)
    const nextLocale = isSupportedLocale(requestedLocale) ? requestedLocale : readStoredLocale()
    setLocale(nextLocale)
    persistLocale(nextLocale)
    if (!started.current) {
      captureProductEvent("demo_started", { source: "public_demo" })
      started.current = true
    }
  }, [])

  useEffect(() => {
    captureProductEvent("demo_step_viewed", { step: steps[step], step_number: step + 1 })
  }, [step])

  function next() {
    if (step === steps.length - 1) {
      captureProductEvent("demo_completed", { final_step: steps[step] })
      return
    }
    setStep((value) => Math.min(steps.length - 1, value + 1))
  }

  return (
    <main className="min-h-screen bg-[#08090b] text-white">
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#08090b]/94 backdrop-blur-xl">
        <div className="mx-auto flex h-[70px] max-w-[1240px] items-center justify-between gap-4 px-4 sm:px-7">
          <div className="flex items-center gap-4"><Logo compact /><div className="hidden sm:block"><p className="text-xs font-semibold text-white/34">Kryvio</p><p className="text-sm font-semibold">{c.time}</p></div></div>
          <div className="hidden flex-1 items-center justify-center gap-2 md:flex">{steps.map((item, index) => <button key={item} type="button" onClick={() => setStep(index)} className={`flex items-center gap-2 px-3 py-2 text-xs font-semibold ${index === step ? "text-white" : "text-white/32"}`}><span className={`grid h-5 w-5 place-items-center rounded-full border text-[0.62rem] ${index < step ? "border-core-green bg-core-green text-black" : index === step ? "border-white/40 bg-white/[0.08]" : "border-white/[0.1]"}`}>{index < step ? <Check className="h-3 w-3" /> : index + 1}</span>{c.labels[index]}</button>)}</div>
          <div className="flex items-center gap-2"><select value={locale} onChange={(event) => { const next = event.target.value as keyof typeof copy; setLocale(next); persistLocale(next) }} aria-label="Language" className="h-10 rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-xs font-semibold text-white/58 outline-none"><option value="en">EN</option><option value="de">DE</option><option value="tr">TR</option></select><Link href="/" aria-label={c.close} className="grid h-10 w-10 place-items-center rounded-lg border border-white/[0.1] bg-white/[0.035]"><X className="h-4 w-4" /></Link></div>
        </div>
        <div className="h-px bg-white/[0.05]"><div className="h-full bg-[#d8d4cb] transition-all duration-200" style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></div>
      </header>

      <div className="mx-auto max-w-[1180px] px-4 py-7 sm:px-7 sm:py-10">
        {step === 0 && <DecisionScene copy={c.decision} locale={locale} />}
        {step === 1 && <FoodScene copy={c.food} locale={locale} />}
        {step === 2 && <WorkoutScene copy={c.workout} />}

        <div className="mt-7 flex flex-col-reverse gap-3 border-t border-white/[0.08] pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs font-medium text-white/34"><ShieldCheck className="h-4 w-4" />{c.privacy}</div>
          <div className="flex gap-2">{step > 0 && <Button variant="ghost" onClick={() => setStep((value) => Math.max(0, value - 1))}><ArrowLeft className="h-4 w-4" />{c.back}</Button>}{step < steps.length - 1 ? <Button onClick={next}>{c.next}<ArrowRight className="h-4 w-4" /></Button> : <Button href="/register" onClick={() => captureProductEvent("signup_started", { source: "demo_complete" })}>{c.create}<ArrowRight className="h-4 w-4" /></Button>}</div>
        </div>
      </div>
    </main>
  )
}

function DecisionScene({ copy: c, locale }: { copy: DecisionCopy; locale: "de" | "en" | "tr" }) {
  return <section aria-labelledby="demo-decision-title" className="grid min-h-[620px] gap-8 lg:grid-cols-[1fr_330px] lg:items-stretch">
    <div className="flex flex-col justify-between border-b border-white/[0.08] pb-8 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-10">
      <div><div className="flex flex-wrap items-center gap-2"><span className="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.035] px-3 py-2 text-xs font-semibold text-white/52"><BrainCircuit className="h-3.5 w-3.5" />{c.kicker}</span><span className="inline-flex items-center gap-2 text-xs font-medium text-core-green"><Check className="h-3.5 w-3.5" />{c.calibrated}</span></div><p className="mt-12 text-xs font-semibold uppercase text-white/32">{c.focus}</p><h1 id="demo-decision-title" className="mt-4 max-w-3xl text-4xl font-semibold leading-[1.02] sm:text-6xl lg:text-7xl">{c.title}</h1><p className="mt-6 max-w-2xl text-base font-medium leading-7 text-white/50">{c.body}</p></div>
      <div className="mt-10"><Button size="lg">{c.action}<ArrowRight className="h-4 w-4" /></Button></div>
    </div>
    <aside className="flex flex-col justify-between">
      <div><p className="text-xs font-semibold uppercase text-white/32">{c.readiness}</p><div className="mt-3 flex items-end justify-between border-b border-white/[0.08] pb-5"><span className="metric-number text-7xl font-medium">82</span><span className="mb-2 text-sm font-semibold text-core-green">{c.status}</span></div><div className="mt-6 grid grid-cols-3 gap-2"><Signal icon={BatteryCharging} label={c.sleep} value={c.sleepValue} /><Signal icon={Gauge} label={c.energy} value="4/5" /><Signal icon={Sparkles} label={c.stress} value="2/5" /></div></div>
      <div className="mt-8 border-t border-white/[0.08] pt-6"><div className="flex items-center justify-between text-xs font-semibold text-white/36"><span>{c.reason}</span><span>{c.confidence}: {confidenceLabel(locale, 0.91, { context: "adaptive" })}</span></div><div className="mt-4 space-y-4">{c.points.map((point, index) => <div key={point} className="flex gap-3 text-sm font-medium leading-6 text-white/48"><span className="metric-number text-white/22">0{index + 1}</span><span>{point}</span></div>)}</div></div>
    </aside>
  </section>
}

function Signal({ icon: Icon, label, value }: { icon: typeof Gauge; label: string; value: string }) {
  return <div className="border-l border-white/[0.09] pl-3"><Icon className="h-4 w-4 text-white/38" /><p className="mt-4 text-[0.62rem] font-semibold uppercase text-white/28">{label}</p><p className="metric-number mt-1 text-lg font-medium">{value}</p></div>
}

function FoodScene({ copy: c, locale }: { copy: FoodCopy; locale: "de" | "en" | "tr" }) {
  const seed = publicFoodDemoSeed(locale)
  const [confirmed, setConfirmed] = useState(false)
  const [values, setValues] = useState(seed.totals)
  return <section aria-labelledby="demo-food-title" className="grid min-h-[620px] gap-7 lg:grid-cols-[.92fr_1.08fr]">
    <div className="relative min-h-[390px] overflow-hidden rounded-lg border border-white/[0.09]"><Image src="/product-scenes/meal-scan.jpg" alt={c.imageAlt} fill sizes="(max-width: 1024px) 100vw, 48vw" className="object-cover" /><div className="absolute inset-x-0 bottom-0 bg-[#090a0c]/88 p-4 backdrop-blur-md"><div className="flex items-center justify-between text-xs font-semibold"><span className="flex items-center gap-2"><Camera className="h-4 w-4 text-[#d8d4cb]" />{c.detected}</span><span className="text-core-green">{confidenceLabel(locale, 0.92, { context: "ai_estimate" })}</span></div></div></div>
    <div className="flex flex-col"><p className="text-xs font-semibold uppercase text-white/32">{c.kicker}</p><h1 id="demo-food-title" className="mt-4 max-w-2xl text-4xl font-semibold leading-tight sm:text-5xl">{c.title}</h1><p className="mt-4 max-w-xl text-sm font-medium leading-6 text-white/48">{c.body}</p><div className="mt-7 border-y border-white/[0.08]">{seed.items.map((item) => <FoodRow key={item.id} name={item.name} source={c.source} grams={`${item.grams} g`} confidence={item.confidence} locale={locale} />)}</div><div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">{Object.entries(values).map(([key, value]) => <label key={key} className="rounded-lg border border-white/[0.09] bg-[#101113] p-3"><span className="text-[0.62rem] font-semibold uppercase text-white/30">{c[key as keyof typeof values]}</span><input aria-label={String(c[key as keyof typeof values])} type="number" value={value} onChange={(event) => setValues((current) => ({ ...current, [key]: Number(event.target.value) }))} className="metric-number mt-2 w-full bg-transparent text-2xl font-medium outline-none" /></label>)}</div><p className="mt-4 flex gap-2 text-xs font-medium leading-5 text-white/36"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />{c.warning}</p><Button className="mt-auto w-full" onClick={() => { setConfirmed(true); captureProductEvent("food_scan_confirmed", { source: "demo" }) }}>{confirmed ? <Check className="h-4 w-4" /> : null}{confirmed ? c.confirmed : c.confirm}</Button></div>
  </section>
}

function FoodRow({ name, source, grams, confidence, locale }: { name: string; source: string; grams: string; confidence: number; locale: "de" | "en" | "tr" }) {
  return <div className="grid grid-cols-[1fr_auto_auto] items-center gap-4 border-b border-white/[0.07] py-4 last:border-b-0"><div><p className="font-semibold">{name}</p><p className="mt-1 text-xs text-white/32">{source}</p></div><span className="metric-number text-sm text-white/54">{grams}</span><span className="text-xs font-semibold text-core-green">{confidenceLabel(locale, confidence, { context: "ai_estimate" })}</span></div>
}

function WorkoutScene({ copy: c }: { copy: WorkoutCopy }) {
  const [done, setDone] = useState([true, false, false])
  const [rpe, setRpe] = useState(8)
  const completed = done.filter(Boolean).length
  const [rest, setRest] = useState(0)

  useEffect(() => {
    if (rest <= 0) return
    const timer = window.setTimeout(() => setRest((value) => Math.max(0, value - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [rest])

  return <section aria-labelledby="demo-workout-title" className="mx-auto min-h-[620px] w-full max-w-3xl">
    <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-6"><div><p className="text-xs font-semibold uppercase text-white/32">{c.kicker}</p><h1 id="demo-workout-title" className="mt-3 text-4xl font-semibold sm:text-5xl">{c.title}</h1><p className="mt-3 text-sm font-medium text-white/44">{c.cue}</p></div><div className="text-right"><div className="flex items-center gap-2 text-xs font-semibold text-white/38"><Clock3 className="h-4 w-4" />12:48</div>{rest > 0 && <p className="metric-number mt-3 text-xl font-medium text-core-green">{c.rest} {rest}s</p>}</div></div>
    <div className="mt-6 grid grid-cols-[38px_1fr_1fr_1fr_52px] gap-2 px-2 text-center text-[0.62rem] font-semibold uppercase text-white/28"><span>{c.set}</span><span>{c.weight}</span><span>{c.reps}</span><span>{c.rpe}</span><span /></div>
    <div className="mt-2 space-y-2">{done.map((isDone, index) => <div key={index} className={`grid grid-cols-[38px_1fr_1fr_1fr_52px] items-center gap-2 rounded-lg border p-2 transition ${isDone ? "border-core-green/20 bg-core-green/[0.05]" : "border-white/[0.09] bg-[#101113]"}`}><span className="metric-number text-center text-sm text-white/38">{index + 1}</span><input aria-label={`${c.weight} ${index + 1}`} className="metric-number h-12 min-w-0 rounded-lg bg-[#08090b] text-center text-xl outline-none" defaultValue={index === 0 ? 30 : 32} /><input aria-label={`${c.reps} ${index + 1}`} className="metric-number h-12 min-w-0 rounded-lg bg-[#08090b] text-center text-xl outline-none" defaultValue={8} /><button type="button" onClick={() => setRpe(index === 0 ? 7.5 : 8)} className="metric-number h-12 rounded-lg bg-[#08090b] text-lg">{index === completed ? rpe : index === 0 ? "7.5" : "8"}</button><button type="button" aria-label={isDone ? c.done : c.complete} onClick={() => { setDone((current) => current.map((value, itemIndex) => itemIndex === index ? !value : value)); if (!isDone) setRest(90) }} className={`grid h-12 place-items-center rounded-lg ${isDone ? "bg-core-green text-black" : "bg-white/[0.07] text-white/44"}`}>{isDone ? <Check className="h-4 w-4" /> : <Dumbbell className="h-4 w-4" />}</button></div>)}</div>
    <div className="mt-7"><p className="text-xs font-semibold uppercase text-white/30">RPE</p><div className="mt-3 grid grid-cols-5 gap-2">{[6,7,8,9,10].map((value) => <button key={value} type="button" onClick={() => setRpe(value)} className={`metric-number h-12 rounded-lg border text-sm font-medium ${rpe === value ? "border-[#d8d4cb]/50 bg-[#d8d4cb] text-black" : "border-white/[0.09] bg-[#101113] text-white/48"}`}>{value}</button>)}</div></div>
    <div className="mt-8 flex items-center justify-between border-t border-white/[0.08] pt-5"><p className="text-sm font-medium text-white/42">{completed}/3 {c.done}</p><button type="button" className="flex items-center gap-2 text-sm font-semibold text-white/70">{completed === 3 ? c.finish : c.next}<ChevronRight className="h-4 w-4" /></button></div>
  </section>
}
