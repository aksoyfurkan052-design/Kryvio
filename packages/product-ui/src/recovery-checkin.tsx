"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { ArrowLeft, ArrowRight, BedDouble, Check, ChevronRight, HeartPulse, PersonStanding, RotateCcw, ShieldAlert } from "lucide-react"
import Body, { type ExtendedBodyPart, type Slug } from "react-muscle-highlighter"
import {
  assessRecoverySafety,
  type BodyConcern,
  type BodyConcernSymptom,
  type BodyRegion,
  type ConcernDuration,
  type ConcernTrend,
  type ProductLocale,
  type RecoveryCheckInValues,
  type UrgentRecoverySignal,
} from "@kryvio/core"
import { bodyPartToRegion, buildBodyMapHighlights, type BodyMapView } from "./body-map"

const frontRegions: BodyRegion[] = ["neck", "left_shoulder", "right_shoulder", "chest", "left_upper_arm", "right_upper_arm", "left_forearm", "right_forearm", "abdomen", "hip", "left_front_thigh", "right_front_thigh", "left_knee", "right_knee", "left_ankle", "right_ankle", "left_foot", "right_foot"]
const backRegions: BodyRegion[] = ["neck", "left_shoulder", "right_shoulder", "upper_back", "lower_back", "left_upper_arm", "right_upper_arm", "left_forearm", "right_forearm", "glutes", "left_back_thigh", "right_back_thigh", "left_calf", "right_calf", "left_ankle", "right_ankle", "left_foot", "right_foot"]
const allRegions = [...new Set([...frontRegions, ...backRegions])]
const inactiveBodyParts: Slug[] = ["hands", "head", "hair"]

const bodyMapCopy = {
  de: { selected: "Ausgewählte Bereiche", none: "Noch kein Bereich ausgewählt.", reset: "Zurücksetzen", all: "Alle Körperbereiche", hint: "Tippe direkt auf einen Bereich der Vorder- oder Rückseite." },
  en: { selected: "Selected areas", none: "No area selected yet.", reset: "Reset", all: "All body areas", hint: "Tap an area directly on the front or back view." },
  tr: { selected: "Seçilen bölgeler", none: "Henüz bir bölge seçilmedi.", reset: "Sıfırla", all: "Tüm vücut bölgeleri", hint: "Ön veya arka görünümde bir bölgeye doğrudan dokun." },
} as const

const copy = {
  de: {
    steps: ["Schlaf", "Tagesgefühl", "Körperbereiche", "Details", "Sicherheitscheck"], next: "Weiter", back: "Zurück", save: "Check-in speichern", sleepHours: "Schlafdauer", sleepQuality: "Schlafqualität", sleepRegularity: "Schlafregelmäßigkeit", energy: "Energie", stress: "Stress", soreness: "Allgemeiner Muskelkater", low: "Niedrig", high: "Hoch", bodyTitle: "Wo spürst du heute etwas?", bodyBody: "Wähle nur Bereiche aus, die Kryvio im Training berücksichtigen soll. Keine Auswahl ist ebenfalls eine gültige Angabe.", front: "Vorderseite", backView: "Rückseite", feeling: "Was spürst du in diesem Bereich?", intensity: "Intensität", duration: "Seit wann?", trend: "Verlauf", sudden: "Sturz, Unfall oder plötzliches Ereignis", restricted: "Bewegung deutlich eingeschränkt", swelling: "Starke Schwellung oder sichtbare Fehlstellung", numbness: "Taubheit oder neu aufgetretene Schwäche", urgentTitle: "Akute Warnsignale", urgentBody: "Wähle nur aus, was aktuell tatsächlich zutrifft. Kryvio stellt daraus keine Diagnose.", clear: "Keine dieser Angaben trifft zu", modify: "Die markierten Bereiche werden in der heutigen Einheit nicht belastet.", stop: "Deine Angaben liegen außerhalb dessen, was Kryvio als Fitness-App sinnvoll beurteilen kann. Pausiere das Training und hole dir eine professionelle medizinische Einschätzung. Bei akuten oder schweren Beschwerden kontaktiere den örtlichen Notruf.", missing: "Ohne Wearable verwendet Kryvio hauptsächlich diesen manuellen Check-in.", notes: "Optionale Notiz", disclaimer: "Dieser Check-in beschreibt Trainingsbereitschaft und ist keine medizinische Bewertung.", regionCount: "markierte Bereiche",
  },
  en: {
    steps: ["Sleep", "Daily state", "Body regions", "Details", "Safety check"], next: "Continue", back: "Back", save: "Save check-in", sleepHours: "Sleep duration", sleepQuality: "Sleep quality", sleepRegularity: "Sleep regularity", energy: "Energy", stress: "Stress", soreness: "General soreness", low: "Low", high: "High", bodyTitle: "Where do you feel something today?", bodyBody: "Select only areas Kryvio should account for in training. Selecting none is also valid.", front: "Front", backView: "Back", feeling: "What do you feel in this area?", intensity: "Intensity", duration: "Since when?", trend: "Trend", sudden: "Fall, accident, or sudden event", restricted: "Movement is clearly restricted", swelling: "Severe swelling or visible deformity", numbness: "Numbness or new weakness", urgentTitle: "Acute warning signals", urgentBody: "Select only what currently applies. Kryvio does not form a diagnosis from this.", clear: "None of these apply", modify: "The selected areas will not be loaded in today's session.", stop: "Your information is outside what Kryvio can reasonably assess as a fitness app. Pause training and seek professional medical assessment. For acute or severe symptoms, contact your local emergency services.", missing: "Without a wearable, Kryvio primarily uses this manual check-in.", notes: "Optional note", disclaimer: "This check-in describes training readiness and is not a medical assessment.", regionCount: "selected regions",
  },
  tr: {
    steps: ["Uyku", "Günlük durum", "Vücut bölgeleri", "Ayrıntılar", "Güvenlik kontrolü"], next: "Devam", back: "Geri", save: "Check-in'i kaydet", sleepHours: "Uyku süresi", sleepQuality: "Uyku kalitesi", sleepRegularity: "Uyku düzeni", energy: "Enerji", stress: "Stres", soreness: "Genel kas ağrısı", low: "Düşük", high: "Yüksek", bodyTitle: "Bugün nerede bir şey hissediyorsun?", bodyBody: "Yalnızca Kryvio'nun antrenmanda dikkate almasını istediğin bölgeleri seç. Hiçbir bölge seçmemek de geçerli.", front: "Ön", backView: "Arka", feeling: "Bu bölgede ne hissediyorsun?", intensity: "Yoğunluk", duration: "Ne zamandır?", trend: "Değişim", sudden: "Düşme, kaza veya ani olay", restricted: "Hareket belirgin biçimde kısıtlı", swelling: "Şiddetli şişlik veya görünür şekil bozukluğu", numbness: "Uyuşma veya yeni güçsüzlük", urgentTitle: "Akut uyarı sinyalleri", urgentBody: "Yalnızca şu anda geçerli olanları seç. Kryvio bunlardan tanı çıkarmaz.", clear: "Bunların hiçbiri geçerli değil", modify: "Seçilen bölgeler bugünkü seansta yüklenmeyecek.", stop: "Verdiğin bilgiler Kryvio'nun bir fitness uygulaması olarak anlamlı biçimde değerlendirebileceği alanın dışında. Antrenmanı durdur ve profesyonel tıbbi değerlendirme al. Akut veya ağır şikayetlerde yerel acil yardım numarasını ara.", missing: "Giyilebilir cihaz olmadan Kryvio öncelikle bu manuel check-in'i kullanır.", notes: "İsteğe bağlı not", disclaimer: "Bu check-in antrenman hazırlığını açıklar ve tıbbi değerlendirme değildir.", regionCount: "seçilen bölge",
  },
} as const

const regionLabels: Record<ProductLocale, Record<BodyRegion, string>> = {
  de: { neck: "Nacken", left_shoulder: "Schulter links", right_shoulder: "Schulter rechts", chest: "Brust", upper_back: "Oberer Rücken", lower_back: "Unterer Rücken", left_upper_arm: "Oberarm links", right_upper_arm: "Oberarm rechts", left_forearm: "Unterarm links", right_forearm: "Unterarm rechts", abdomen: "Bauch", hip: "Hüfte", glutes: "Gesäß", left_front_thigh: "Oberschenkel vorn links", right_front_thigh: "Oberschenkel vorn rechts", left_back_thigh: "Oberschenkel hinten links", right_back_thigh: "Oberschenkel hinten rechts", left_knee: "Knie links", right_knee: "Knie rechts", left_calf: "Wade links", right_calf: "Wade rechts", left_ankle: "Knöchel links", right_ankle: "Knöchel rechts", left_foot: "Fuß links", right_foot: "Fuß rechts" },
  en: { neck: "Neck", left_shoulder: "Left shoulder", right_shoulder: "Right shoulder", chest: "Chest", upper_back: "Upper back", lower_back: "Lower back", left_upper_arm: "Left upper arm", right_upper_arm: "Right upper arm", left_forearm: "Left forearm", right_forearm: "Right forearm", abdomen: "Abdomen", hip: "Hip", glutes: "Glutes", left_front_thigh: "Left front thigh", right_front_thigh: "Right front thigh", left_back_thigh: "Left back thigh", right_back_thigh: "Right back thigh", left_knee: "Left knee", right_knee: "Right knee", left_calf: "Left calf", right_calf: "Right calf", left_ankle: "Left ankle", right_ankle: "Right ankle", left_foot: "Left foot", right_foot: "Right foot" },
  tr: { neck: "Boyun", left_shoulder: "Sol omuz", right_shoulder: "Sağ omuz", chest: "Göğüs", upper_back: "Üst sırt", lower_back: "Alt sırt", left_upper_arm: "Sol üst kol", right_upper_arm: "Sağ üst kol", left_forearm: "Sol ön kol", right_forearm: "Sağ ön kol", abdomen: "Karın", hip: "Kalça", glutes: "Kalça kasları", left_front_thigh: "Sol ön uyluk", right_front_thigh: "Sağ ön uyluk", left_back_thigh: "Sol arka uyluk", right_back_thigh: "Sağ arka uyluk", left_knee: "Sol diz", right_knee: "Sağ diz", left_calf: "Sol baldır", right_calf: "Sağ baldır", left_ankle: "Sol ayak bileği", right_ankle: "Sağ ayak bileği", left_foot: "Sol ayak", right_foot: "Sağ ayak" },
}

const symptomLabels: Record<ProductLocale, Record<BodyConcernSymptom, string>> = {
  de: { soreness: "Muskelkater", stiffness: "Verspannung oder Steifheit", general_discomfort: "Allgemeines Unwohlsein", joint_concern: "Gelenkbeschwerden", sharp_sudden_pain: "Stechender oder plötzlicher Schmerz", other: "Andere Beschwerden", unsure: "Ich bin mir nicht sicher" },
  en: { soreness: "Soreness", stiffness: "Tension or stiffness", general_discomfort: "General discomfort", joint_concern: "Joint concern", sharp_sudden_pain: "Sharp or sudden pain", other: "Other concern", unsure: "I am not sure" },
  tr: { soreness: "Kas ağrısı", stiffness: "Gerginlik veya tutukluk", general_discomfort: "Genel rahatsızlık", joint_concern: "Eklem şikayeti", sharp_sudden_pain: "Keskin veya ani ağrı", other: "Başka şikayet", unsure: "Emin değilim" },
}

const durationLabels: Record<ProductLocale, Record<ConcernDuration, string>> = {
  de: { today: "Seit heute", one_to_three_days: "1–3 Tage", four_to_seven_days: "4–7 Tage", over_one_week: "Länger als eine Woche" },
  en: { today: "Today", one_to_three_days: "1–3 days", four_to_seven_days: "4–7 days", over_one_week: "More than one week" },
  tr: { today: "Bugün", one_to_three_days: "1–3 gün", four_to_seven_days: "4–7 gün", over_one_week: "Bir haftadan uzun" },
}

const trendLabels: Record<ProductLocale, Record<ConcernTrend, string>> = {
  de: { improving: "Schwächer", stable: "Gleich", worsening: "Stärker" },
  en: { improving: "Improving", stable: "Unchanged", worsening: "Worsening" },
  tr: { improving: "Azalıyor", stable: "Aynı", worsening: "Artıyor" },
}

const urgentLabels: Record<ProductLocale, Record<UrgentRecoverySignal, string>> = {
  de: { chest_pain: "Brustschmerzen", shortness_of_breath: "Atemnot", fainting: "Ohnmacht", severe_dizziness: "Starker Schwindel", neurological_symptoms: "Taubheit oder neue Schwäche", other_acute_symptom: "Andere potenziell akute Beschwerden" },
  en: { chest_pain: "Chest pain", shortness_of_breath: "Shortness of breath", fainting: "Fainting", severe_dizziness: "Severe dizziness", neurological_symptoms: "Numbness or new weakness", other_acute_symptom: "Other potentially acute symptoms" },
  tr: { chest_pain: "Göğüs ağrısı", shortness_of_breath: "Nefes darlığı", fainting: "Bayılma", severe_dizziness: "Şiddetli baş dönmesi", neurological_symptoms: "Uyuşma veya yeni güçsüzlük", other_acute_symptom: "Diğer potansiyel akut şikayetler" },
}

export function RecoveryCheckInFlow({ locale, initial, busy = false, onCancel, onSave, onSelectionFeedback }: { locale: ProductLocale; initial: RecoveryCheckInValues; busy?: boolean; onCancel: () => void; onSave: (values: RecoveryCheckInValues) => void; onSelectionFeedback?: () => void }) {
  const c = copy[locale]
  const mapCopy = bodyMapCopy[locale]
  const rootRef = useRef<HTMLDivElement>(null)
  const [step, setStep] = useState(0)
  const [draft, setDraft] = useState(initial)
  const [activeConcernId, setActiveConcernId] = useState(initial.bodyConcerns[0]?.id ?? "")
  useEffect(() => { setStep(0); setDraft(initial); setActiveConcernId(initial.bodyConcerns[0]?.id ?? "") }, [initial])
  useEffect(() => {
    rootRef.current?.closest<HTMLElement>(".native-sheet, .mobile-scroll")?.scrollTo({ top: 0, behavior: "auto" })
  }, [step])
  const assessment = useMemo(() => assessRecoverySafety(draft), [draft])
  const activeConcern = draft.bodyConcerns.find((item) => item.id === activeConcernId) ?? draft.bodyConcerns[0]
  const selectedRegions = useMemo(() => draft.bodyConcerns.map((item) => item.region), [draft.bodyConcerns])
  const frontBodyData = useMemo(() => createBodyData(selectedRegions, "front"), [selectedRegions])
  const backBodyData = useMemo(() => createBodyData(selectedRegions, "back"), [selectedRegions])

  function update<K extends keyof RecoveryCheckInValues>(key: K, value: RecoveryCheckInValues[K]) { setDraft((current) => ({ ...current, [key]: value })) }
  function toggleRegion(region: BodyRegion) {
    onSelectionFeedback?.()
    const existing = draft.bodyConcerns.find((item) => item.region === region)
    if (existing) {
      update("bodyConcerns", draft.bodyConcerns.filter((item) => item.id !== existing.id))
      if (activeConcernId === existing.id) setActiveConcernId(draft.bodyConcerns.find((item) => item.id !== existing.id)?.id ?? "")
      return
    }
    const next: BodyConcern = { id: `body-${region}`, region, symptom: "soreness", intensity: 3, duration: "today", trend: "stable", suddenEvent: false, movementRestricted: false, visibleSwellingOrDeformity: false, numbnessOrWeakness: false }
    update("bodyConcerns", [...draft.bodyConcerns, next]); setActiveConcernId(next.id)
  }
  function updateConcern(patch: Partial<BodyConcern>) { if (activeConcern) update("bodyConcerns", draft.bodyConcerns.map((item) => item.id === activeConcern.id ? { ...item, ...patch } : item)) }
  function toggleBodyPart(slug: string | undefined, side: "left" | "right" | undefined, view: BodyMapView) {
    const region = bodyPartToRegion(slug, side, view)
    if (region) toggleRegion(region)
  }
  function next() { setStep((current) => current === 2 && draft.bodyConcerns.length === 0 ? 4 : Math.min(4, current + 1)) }
  function back() { setStep((current) => current === 4 && draft.bodyConcerns.length === 0 ? 2 : Math.max(0, current - 1)) }

  return <div className="kui-recovery-checkin" ref={rootRef}>
    <header><span>{c.steps[step]}</span><strong>{step + 1}/5</strong></header>
    <div className="kui-checkin-progress"><i style={{ width: `${((step + 1) / 5) * 100}%` }} /></div>
    {step === 0 && <section className="kui-checkin-stage"><StageTitle icon={<BedDouble />} title={c.sleepHours} body={c.missing} /><Range label={c.sleepHours} value={draft.sleepHours} min={0} max={16} step={0.5} suffix="h" onChange={(value) => update("sleepHours", value)} /><Scale label={c.sleepQuality} value={draft.sleepQuality} low={c.low} high={c.high} onChange={(value) => update("sleepQuality", value)} /><Scale label={c.sleepRegularity} value={draft.sleepRegularity} low={c.low} high={c.high} onChange={(value) => update("sleepRegularity", value)} /></section>}
    {step === 1 && <section className="kui-checkin-stage"><StageTitle icon={<HeartPulse />} title={c.energy} body={c.disclaimer} /><Scale label={c.energy} value={draft.energy} low={c.low} high={c.high} onChange={(value) => update("energy", value)} /><Scale label={c.stress} value={draft.stress} low={c.low} high={c.high} onChange={(value) => update("stress", value)} /><Scale label={c.soreness} value={draft.soreness} low={c.low} high={c.high} onChange={(value) => update("soreness", value)} /></section>}
    {step === 2 && <section className="kui-checkin-stage kui-body-check-stage">
      <StageTitle icon={<PersonStanding />} title={c.bodyTitle} body={c.bodyBody} />
      <p className="kui-body-map-hint">{mapCopy.hint}</p>
      <div className="kui-body-map" aria-label={c.bodyTitle}>
        <BodyFigure view="front" label={c.front} data={frontBodyData} onSelect={toggleBodyPart} />
        <BodyFigure view="back" label={c.backView} data={backBodyData} onSelect={toggleBodyPart} />
      </div>
      <div className="kui-body-map-toolbar">
        <span><b>{draft.bodyConcerns.length}</b> {c.regionCount}</span>
        <button type="button" disabled={draft.bodyConcerns.length === 0} onClick={() => { update("bodyConcerns", []); setActiveConcernId("") }}><RotateCcw />{mapCopy.reset}</button>
      </div>
      <div className="kui-body-selection-card">
        <h3>{mapCopy.selected} ({draft.bodyConcerns.length})</h3>
        {draft.bodyConcerns.length === 0
          ? <p>{mapCopy.none}</p>
          : <div>{draft.bodyConcerns.map((item) => <button key={item.id} type="button" onClick={() => { setActiveConcernId(item.id); setStep(3) }}><i aria-hidden="true" /><span>{regionLabels[locale][item.region]}</span><ChevronRight /></button>)}</div>}
      </div>
      <details className="kui-body-region-picker">
        <summary>{mapCopy.all}</summary>
        <div className="kui-body-region-grid">{allRegions.map((region) => { const selected = draft.bodyConcerns.some((item) => item.region === region); return <button aria-pressed={selected} className={selected ? "active" : ""} key={region} type="button" onClick={() => toggleRegion(region)}><span>{regionLabels[locale][region]}</span>{selected && <Check />}</button> })}</div>
      </details>
    </section>}
    {step === 3 && activeConcern && <section className="kui-checkin-stage"><StageTitle icon={<PersonStanding />} title={regionLabels[locale][activeConcern.region]} body={c.feeling} /><div className="kui-concern-tabs">{draft.bodyConcerns.map((item) => <button className={item.id === activeConcern.id ? "active" : ""} key={item.id} onClick={() => setActiveConcernId(item.id)} type="button">{regionLabels[locale][item.region]}</button>)}</div><label className="kui-checkin-field"><span>{c.feeling}</span><select value={activeConcern.symptom} onChange={(event) => updateConcern({ symptom: event.target.value as BodyConcernSymptom })}>{Object.entries(symptomLabels[locale]).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label><Range label={c.intensity} value={activeConcern.intensity} min={0} max={10} step={1} onChange={(value) => updateConcern({ intensity: value })} /><div className="kui-checkin-grid"><label className="kui-checkin-field"><span>{c.duration}</span><select value={activeConcern.duration} onChange={(event) => updateConcern({ duration: event.target.value as ConcernDuration })}>{Object.entries(durationLabels[locale]).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label><label className="kui-checkin-field"><span>{c.trend}</span><select value={activeConcern.trend} onChange={(event) => updateConcern({ trend: event.target.value as ConcernTrend })}>{Object.entries(trendLabels[locale]).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label></div><div className="kui-safety-toggles"><Toggle label={c.sudden} checked={activeConcern.suddenEvent} onChange={(value) => updateConcern({ suddenEvent: value })} /><Toggle label={c.restricted} checked={activeConcern.movementRestricted} onChange={(value) => updateConcern({ movementRestricted: value })} /><Toggle label={c.swelling} checked={activeConcern.visibleSwellingOrDeformity} onChange={(value) => updateConcern({ visibleSwellingOrDeformity: value })} /><Toggle label={c.numbness} checked={activeConcern.numbnessOrWeakness} onChange={(value) => updateConcern({ numbnessOrWeakness: value })} /></div></section>}
    {step === 4 && <section className="kui-checkin-stage"><StageTitle icon={<ShieldAlert />} title={c.urgentTitle} body={c.urgentBody} /><div className="kui-urgent-signals">{Object.entries(urgentLabels[locale]).map(([signal, label]) => { const value = signal as UrgentRecoverySignal; const checked = draft.urgentSignals.includes(value); return <Toggle key={value} label={label} checked={checked} onChange={() => update("urgentSignals", checked ? draft.urgentSignals.filter((item) => item !== value) : [...draft.urgentSignals, value])} /> })}</div><p className="kui-none-state">{draft.urgentSignals.length === 0 ? c.clear : `${draft.urgentSignals.length} ${c.regionCount}`}</p><label className="kui-checkin-field"><span>{c.notes}</span><textarea maxLength={500} value={draft.notes} onChange={(event) => update("notes", event.target.value)} /></label><div className={`kui-safety-result kui-safety-${assessment.disposition}`}><ShieldAlert /><p>{assessment.disposition === "stop" ? c.stop : assessment.disposition === "modify" ? c.modify : c.disclaimer}</p></div></section>}
    <footer><button type="button" className="kui-secondary" disabled={busy} onClick={step === 0 ? onCancel : back}><ArrowLeft />{c.back}</button>{step < 4 ? <button type="button" className="kui-primary" disabled={busy} onClick={next}>{c.next}<ArrowRight /></button> : <button type="button" className="kui-primary" disabled={busy} onClick={() => onSave(draft)}><Check />{c.save}</button>}</footer>
  </div>
}

function createBodyData(regions: readonly BodyRegion[], view: BodyMapView): ExtendedBodyPart[] {
  return buildBodyMapHighlights(regions, view).map(({ slug, side }) => ({
    slug,
    side,
    color: "var(--color-accent-primary)",
    intensity: 1,
    styles: { fill: "var(--color-accent-primary)", stroke: "var(--color-text-primary)", strokeWidth: 2 },
  }))
}

function BodyFigure({ view, label, data, onSelect }: { view: BodyMapView; label: string; data: ExtendedBodyPart[]; onSelect: (slug: string | undefined, side: "left" | "right" | undefined, view: BodyMapView) => void }) {
  return <div className="kui-body-figure">
    <div className="kui-body-figure-canvas" aria-hidden="true">
      <Body
        data={data}
        side={view}
        gender="male"
        scale={1}
        border="var(--color-text-tertiary)"
        defaultFill="var(--color-surface-secondary)"
        defaultStroke="var(--color-text-tertiary)"
        defaultStrokeWidth={1}
        disabledParts={inactiveBodyParts}
        onBodyPartPress={(part, side) => onSelect(part.slug, side, view)}
      />
    </div>
    <span>{label}</span>
  </div>
}

function StageTitle({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) { return <div className="kui-checkin-title"><i>{icon}</i><span><h2>{title}</h2><p>{body}</p></span></div> }
function Scale({ label, value, low, high, onChange }: { label: string; value: number; low: string; high: string; onChange: (value: number) => void }) { return <fieldset className="kui-checkin-scale"><legend><span>{label}</span><strong>{value}/5</strong></legend><div>{[1, 2, 3, 4, 5].map((number) => <button aria-pressed={value === number} className={value === number ? "active" : ""} key={number} type="button" onClick={() => onChange(number)}>{number}</button>)}</div><small><span>{low}</span><span>{high}</span></small></fieldset> }
function Range({ label, value, min, max, step, suffix = "", onChange }: { label: string; value: number; min: number; max: number; step: number; suffix?: string; onChange: (value: number) => void }) { return <label className="kui-checkin-range"><span>{label}<strong>{value}{suffix}</strong></span><input aria-label={label} type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} /><small><span>{min}{suffix}</span><span>{max}{suffix}</span></small></label> }
function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) { return <label className="kui-checkin-toggle"><span>{label}</span><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} /></label> }
