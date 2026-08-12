"use client"

import { useEffect, useState, type FormEvent } from "react"
import { ChevronDown, Loader2, Plus, RotateCcw, Trash2 } from "lucide-react"
import {
  bodyCompositionValueWarnings,
  formatDate,
  formatMetric,
  formatNumber,
  roundRestingEnergyForDisplay,
  type BodyCompositionMeasurement,
  type BodyCompositionSource,
  type ProductLocale,
  type ProductTruthSnapshot,
} from "@kryvio/core"
import { AppModal } from "./overlays"

type BodyTruth = NonNullable<ProductTruthSnapshot["bodyComposition"]>

export type BodyCompositionSaveInput = {
  bodyFatPercent: number
  measuredAt: string
  source: BodyCompositionSource
  deviceProvider: string | null
  note: string | null
}

const copy = {
  de: {
    title: "Körperzusammensetzung", body: "Optionaler Kontext für transparentere Schätzungen. Kryvio funktioniert auch ohne Körperfettwert.",
    weight: "Gewicht", height: "Größe", bmi: "BMI", bodyFat: "Geschätzter KFA", fatMass: "Geschätzte Fettmasse", leanMass: "Geschätzte fettfreie Masse",
    resting: "Geschätzter Ruheenergiebedarf", observed: "Beobachteter Gesamtverbrauch", nutritionTarget: "Ernährungsziel", unavailable: "Nicht verfügbar", optional: "Optional",
    add: "Schätzung hinzufügen", update: "Messung aktualisieren", history: "Verlauf anzeigen", remove: "Messung entfernen", learn: "So verwendet Kryvio diese Angabe",
    explanation: "BMI und Körperfett sind unterschiedliche Schätzwerte. Kryvio nutzt eine belastbare Messung nur als Vergleich zur Standardformel. Dein Kalorienziel ändert sich dadurch nicht automatisch.",
    source: "Quelle", date: "Messdatum", provider: "Gerät oder Anbieter (optional)", note: "Notiz (optional)", value: "Körperfettanteil", save: "Messung speichern", close: "Schließen", cancel: "Abbrechen",
    low: "Niedrige Sicherheit", medium: "Mittlere Sicherheit", high: "Hohe Sicherheit", estimate: "Schätzung", noAdultInterpretation: "Keine Erwachsenen-Einordnung", measured: "Professionelle Messung", current: "Aktuell", noHistory: "Noch keine Messungen gespeichert.",
    measurementContext: "Messgrundlage", updated: "Gemessen", method: "Methode", standardMethod: "Alter, Größe, Gewicht und Geschlecht", compositionMethod: "Standardformel mit Körperzusammensetzungs-Abgleich", unusual: "Dieser Wert liegt außerhalb des üblichen technischen Bereichs. Prüfe Eingabe und Quelle. Trotzdem speichern?",
    schemaUnavailable: "Körperfett-Messungen sind in diesem Build noch nicht speicherbar. Gewicht, BMI und Energie-Schätzung bleiben verfügbar.",
    sources: { manual_estimate: "Manuelle Schätzung", smart_scale_bia: "Smart Scale / BIA", skinfold_caliper: "Hautfaltenmessung / Caliper", dexa: "DEXA", professional_measurement: "Professionelle Messung", other: "Andere Quelle", unknown: "Unbekannte Quelle" },
  },
  en: {
    title: "Body composition", body: "Optional context for more transparent estimates. Kryvio continues to work without a body-fat value.",
    weight: "Weight", height: "Height", bmi: "BMI", bodyFat: "Estimated body fat", fatMass: "Estimated fat mass", leanMass: "Estimated lean mass",
    resting: "Estimated resting energy", observed: "Observed total expenditure", nutritionTarget: "Nutrition target", unavailable: "Unavailable", optional: "Optional",
    add: "Add estimate", update: "Update measurement", history: "View history", remove: "Remove measurement", learn: "How Kryvio uses this",
    explanation: "BMI and body fat are different estimates. Kryvio uses a reliable measurement only as a cross-check against the standard formula. It does not automatically change your calorie target.",
    source: "Source", date: "Measurement date", provider: "Device or provider (optional)", note: "Note (optional)", value: "Body-fat percentage", save: "Save measurement", close: "Close", cancel: "Cancel",
    low: "Low confidence", medium: "Medium confidence", high: "High confidence", estimate: "Estimate", noAdultInterpretation: "No adult interpretation", measured: "Professional measurement", current: "Current", noHistory: "No measurements saved yet.",
    measurementContext: "Measurement basis", updated: "Measured", method: "Method", standardMethod: "Age, height, weight and sex", compositionMethod: "Standard formula with body-composition cross-check", unusual: "This value is outside the usual technical range. Check the value and source. Save it anyway?",
    schemaUnavailable: "Body-fat measurements cannot be saved in this build yet. Weight, BMI and the energy estimate remain available.",
    sources: { manual_estimate: "Manual estimate", smart_scale_bia: "Smart scale / BIA", skinfold_caliper: "Skinfold / caliper", dexa: "DEXA", professional_measurement: "Professional measurement", other: "Other source", unknown: "Unknown source" },
  },
  tr: {
    title: "Vücut kompozisyonu", body: "Daha şeffaf tahminler için isteğe bağlı bağlam. Kryvio, yağ oranı bilgisi olmadan da çalışır.",
    weight: "Kilo", height: "Boy", bmi: "BMI", bodyFat: "Tahmini yağ oranı", fatMass: "Tahmini yağ kütlesi", leanMass: "Tahmini yağsız kütle",
    resting: "Tahmini dinlenme enerjisi", observed: "Gözlemlenen toplam harcama", nutritionTarget: "Beslenme hedefi", unavailable: "Kullanılamıyor", optional: "İsteğe bağlı",
    add: "Tahmin ekle", update: "Ölçümü güncelle", history: "Geçmişi göster", remove: "Ölçümü kaldır", learn: "Kryvio bunu nasıl kullanır",
    explanation: "BMI ve yağ oranı farklı tahminlerdir. Kryvio güvenilir bir ölçümü yalnızca standart formülle karşılaştırmak için kullanır. Kalori hedefin otomatik olarak değişmez.",
    source: "Kaynak", date: "Ölçüm tarihi", provider: "Cihaz veya sağlayıcı (isteğe bağlı)", note: "Not (isteğe bağlı)", value: "Vücut yağ oranı", save: "Ölçümü kaydet", close: "Kapat", cancel: "İptal",
    low: "Düşük güven", medium: "Orta güven", high: "Yüksek güven", estimate: "Tahmin", noAdultInterpretation: "Yetişkin sınıflandırması yok", measured: "Profesyonel ölçüm", current: "Güncel", noHistory: "Henüz kayıtlı ölçüm yok.",
    measurementContext: "Ölçüm temeli", updated: "Ölçüm", method: "Yöntem", standardMethod: "Yaş, boy, kilo ve cinsiyet", compositionMethod: "Vücut kompozisyonu karşılaştırmalı standart formül", unusual: "Bu değer alışılmış teknik aralığın dışında. Değeri ve kaynağı kontrol et. Yine de kaydedilsin mi?",
    schemaUnavailable: "Bu sürümde yağ oranı ölçümleri henüz kaydedilemiyor. Kilo, BMI ve enerji tahmini kullanılabilir.",
    sources: { manual_estimate: "Manuel tahmin", smart_scale_bia: "Akıllı tartı / BIA", skinfold_caliper: "Deri kıvrımı / kaliper", dexa: "DEXA", professional_measurement: "Profesyonel ölçüm", other: "Diğer kaynak", unknown: "Bilinmeyen kaynak" },
  },
} as const

const sources: BodyCompositionSource[] = ["manual_estimate", "smart_scale_bia", "skinfold_caliper", "dexa", "professional_measurement", "other", "unknown"]

export function bodyCompositionErrorMessage(locale: ProductLocale) {
  return locale === "de" ? "Körperdaten konnten nicht aktualisiert werden." : locale === "tr" ? "Vücut verileri güncellenemedi." : "Body data could not be updated."
}

export function BodyCompositionPanel({ locale, snapshot, history = [], busy = false, error = "", onSave, onRemove }: {
  locale: ProductLocale
  snapshot: BodyTruth
  history?: BodyCompositionMeasurement[]
  busy?: boolean
  error?: string
  onSave?: (input: BodyCompositionSaveInput) => void | Promise<void>
  onRemove?: (measurement: BodyCompositionMeasurement) => void | Promise<void>
}) {
  const c = copy[locale]
  const [editing, setEditing] = useState(false)
  const [bodyFatPercent, setBodyFatPercent] = useState<number | "">(snapshot.currentMeasurement?.bodyFatPercent ?? "")
  const [measuredAt, setMeasuredAt] = useState(dateInput(snapshot.currentMeasurement?.measuredAt))
  const [source, setSource] = useState<BodyCompositionSource>(snapshot.currentMeasurement?.source ?? "manual_estimate")
  const [deviceProvider, setDeviceProvider] = useState(snapshot.currentMeasurement?.deviceProvider ?? "")
  const [note, setNote] = useState(snapshot.currentMeasurement?.note ?? "")

  useEffect(() => {
    if (editing) return
    setBodyFatPercent(snapshot.currentMeasurement?.bodyFatPercent ?? "")
    setMeasuredAt(dateInput(snapshot.currentMeasurement?.measuredAt))
    setSource(snapshot.currentMeasurement?.source ?? "manual_estimate")
    setDeviceProvider(snapshot.currentMeasurement?.deviceProvider ?? "")
    setNote(snapshot.currentMeasurement?.note ?? "")
  }, [editing, snapshot.currentMeasurement])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!onSave || busy || typeof bodyFatPercent !== "number" || !Number.isFinite(bodyFatPercent)) return
    if (bodyCompositionValueWarnings(bodyFatPercent).length && !window.confirm(c.unusual)) return
    void Promise.resolve(onSave({ bodyFatPercent, measuredAt: localDateToIso(measuredAt), source, deviceProvider: deviceProvider.trim() || null, note: note.trim() || null })).then(() => setEditing(false)).catch(() => undefined)
  }
  const energy = snapshot.energyModel
  const observed = energy.observedExpenditure?.estimatedTdee ?? null
  const resting = roundRestingEnergyForDisplay(energy.restingEnergy.estimatedKcal)

  return <section className="kui-body-composition" aria-labelledby="body-composition-title" aria-busy={busy}>
    <header>
      <div><p>{c.optional}</p><h2 id="body-composition-title">{c.title}</h2><span>{c.body}</span></div>
      {snapshot.schemaAvailable && onSave && <button type="button" className="kui-body-action" onClick={() => setEditing((value) => !value)} disabled={busy}>
        {busy ? <Loader2 className="spin" aria-hidden="true" /> : snapshot.currentMeasurement ? <RotateCcw aria-hidden="true" /> : <Plus aria-hidden="true" />}
        {snapshot.currentMeasurement ? c.update : c.add}
      </button>}
    </header>

    <div className="kui-body-metrics" role="list">
      <Metric label={c.weight} value={snapshot.weightKg === null ? c.unavailable : formatMetric(snapshot.weightKg, "kg", locale, { maximumFractionDigits: 1 })} />
      <Metric label={c.height} value={snapshot.heightCm === null ? c.unavailable : formatMetric(snapshot.heightCm, "cm", locale, { maximumFractionDigits: 1 })} />
      <Metric label={c.bmi} value={snapshot.bmi.value === null ? c.unavailable : formatNumber(snapshot.bmi.value, locale, { maximumFractionDigits: 1 })} detail={snapshot.bmi.status === "minor_no_adult_interpretation" || snapshot.bmi.status === "age_unknown_no_adult_interpretation" ? c.noAdultInterpretation : undefined} />
      <Metric label={c.bodyFat} value={snapshot.currentMeasurement ? `${formatNumber(snapshot.currentMeasurement.bodyFatPercent, locale, { maximumFractionDigits: 1 })} %` : c.unavailable} detail={snapshot.currentMeasurement ? c[snapshot.currentMeasurement.confidenceClass] : undefined} />
      <Metric label={c.fatMass} value={snapshot.derived ? formatMetric(snapshot.derived.estimatedFatMassKg, "kg", locale, { maximumFractionDigits: 1 }) : c.unavailable} />
      <Metric label={c.leanMass} value={snapshot.derived ? formatMetric(snapshot.derived.estimatedLeanMassKg, "kg", locale, { maximumFractionDigits: 1 }) : c.unavailable} />
    </div>

    {snapshot.currentMeasurement && <p className="kui-body-context"><strong>{c.measurementContext}</strong><span>{c.sources[snapshot.currentMeasurement.source]} · {c.updated} {formatDate(snapshot.currentMeasurement.measuredAt, locale)}</span></p>}

    <div className="kui-energy-summary" role="list">
      <Metric label={c.resting} value={resting === null ? c.unavailable : formatMetric(resting, "kcal", locale)} detail={energy.restingEnergy.status === "ready" ? `${c[energy.restingEnergy.confidence]} · ${c.method}: ${energy.restingEnergy.method === "mifflin_with_lean_mass_check" ? c.compositionMethod : c.standardMethod}` : c.estimate} />
      <Metric label={c.observed} value={observed === null ? c.unavailable : formatMetric(observed, "kcal", locale)} />
      <Metric label={c.nutritionTarget} value={energy.nutritionTargetKcal === null ? c.unavailable : formatMetric(energy.nutritionTargetKcal, "kcal", locale)} />
    </div>

    {!snapshot.schemaAvailable && <p className="kui-body-notice" role="status">{c.schemaUnavailable}</p>}
    {error && <p className="kui-body-error" role="alert">{error}</p>}

    <AppModal
      open={editing}
      title={snapshot.currentMeasurement ? c.update : c.add}
      closeLabel={c.close}
      onClose={() => { if (!busy) setEditing(false) }}
      className="kui-body-composition-modal"
      dismissOnBackdrop={!busy}
      dismissOnEscape={!busy}
    >
      <form className="kui-body-form" onSubmit={submit}>
        <label><span>{c.value}</span><span className="kui-body-number"><input type="number" inputMode="decimal" min="2" max="75" step="0.1" required value={bodyFatPercent} onChange={(event) => setBodyFatPercent(event.target.value === "" ? "" : Number(event.target.value))} /><small>%</small></span></label>
        <label><span>{c.date}</span><input type="date" required value={measuredAt} max={dateInput()} onChange={(event) => setMeasuredAt(event.target.value)} /></label>
        <label><span>{c.source}</span><select value={source} onChange={(event) => setSource(event.target.value as BodyCompositionSource)}>{sources.map((value) => <option key={value} value={value}>{c.sources[value]}</option>)}</select></label>
        <label><span>{c.provider}</span><input maxLength={120} value={deviceProvider} onChange={(event) => setDeviceProvider(event.target.value)} /></label>
        <label className="is-wide"><span>{c.note}</span><textarea maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} /></label>
        <div className="kui-body-form-actions"><button type="button" onClick={() => setEditing(false)} disabled={busy}>{c.cancel}</button><button type="submit" disabled={busy}>{busy && <Loader2 className="spin" aria-hidden="true" />}{c.save}</button></div>
      </form>
    </AppModal>

    <details className="kui-body-disclosure"><summary>{c.learn}<ChevronDown aria-hidden="true" /></summary><p>{c.explanation}</p></details>
    <details className="kui-body-disclosure"><summary>{c.history}<ChevronDown aria-hidden="true" /></summary><div className="kui-body-history">{history.length ? history.map((item) => <div key={item.id} className="kui-body-history-row"><div><strong>{formatNumber(item.bodyFatPercent, locale, { maximumFractionDigits: 1 })} %</strong><span>{c.sources[item.source]} · {formatDate(item.measuredAt, locale)}</span></div>{onRemove && <button type="button" aria-label={`${c.remove}: ${formatDate(item.measuredAt, locale)}`} onClick={() => { if (window.confirm(`${c.remove}?`)) void onRemove(item) }} disabled={busy}><Trash2 aria-hidden="true" /></button>}</div>) : <p>{c.noHistory}</p>}</div></details>
  </section>
}

function Metric({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return <div role="listitem"><small>{label}</small><strong>{value}</strong>{detail && <span>{detail}</span>}</div>
}

function dateInput(value?: string | null) {
  const date = value ? new Date(value) : new Date()
  return localCalendarDate(Number.isFinite(date.getTime()) ? date : new Date())
}

function localDateToIso(value: string) {
  const [year, month, day] = value.split("-").map(Number)
  const date = new Date(year, Math.max(0, month - 1), day, 12, 0, 0, 0)
  return Number.isFinite(date.getTime()) ? date.toISOString() : new Date().toISOString()
}

function localCalendarDate(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}
