import type { ReactNode } from "react"
import { Activity, ArrowRight, Check, ChevronRight, HeartPulse, Info, RefreshCw, Search, ShieldCheck } from "lucide-react"
import { createReadinessView, formatMetric, formatNumber, scoreRangeLabel, type CalibrationProgress, type EnergyExpenditureState, type NutritionTodayV4, type ProductLocale, type RecoveryStateV2, type SyncStatus } from "@kryvio/core"
import { productCopy } from "./copy"
import { KryvioGlyph } from "./icons"
import { AiSafetyNotice, RecoverySafetyNotice } from "./trust"
import { MacroBar } from "./data-viz"
import { PrimaryButton, SecondaryButton } from "./foundation"
import { confidenceLabel } from "./trust-display"
import { buildReadinessMeterView } from "./readiness-meter"
import { ReadinessCompact } from "./readiness-meter-view"
import { CoachHomeSummary } from "./coach-experience"
import type { CoachExperienceViewModel } from "./coach-view"
import type { DailyPlanRowViewModel } from "./daily-intelligence"

export type ProductAction = { label: string; title: string; body: string; icon: "health" | "nutrition" | "training" | "routine"; state?: "ready" | "loading" | "empty" | "error"; onClick: () => void }

export function TodayProductScreen({ locale, firstName, decisionTitle, decisionBody, recovery, reasonLines, calibration, actions, checkInFresh, energyExpenditure, activeEnergyFuel, intelligence, onPrimary, onCheckIn }: {
  locale: ProductLocale; firstName?: string; decisionTitle: string; decisionBody: string; recovery: RecoveryStateV2 | null; reasonLines: string[];
  calibration: CalibrationProgress; actions: ProductAction[]; checkInFresh: boolean; energyExpenditure?: EnergyExpenditureState | null; activeEnergyFuel?: { currentKcal: number; capKcal: 600; source: "health" | "none" }; intelligence?: ReactNode; onPrimary: () => void; onCheckIn: () => void
}) {
  const c = productCopy(locale)
  const readiness = createReadinessView(recovery)
  const readinessMeter = buildReadinessMeterView({ readiness, locale })
  const insufficient = readinessMeter.insufficientData || readinessMeter.isUnavailable
  const confidence = c.confidenceLevels[readiness.confidence.level]
  return <section className="kui-screen kui-today">
    <section className="kui-briefing">
      <div className="kui-briefing-meta"><span>{c.briefing}{firstName ? ` / ${firstName}` : ""}</span>{!insufficient && <button onClick={onCheckIn}><HeartPulse />{checkInFresh ? c.checkInCurrent : c.checkIn}</button>}</div>
      <div className="kui-decision"><p>{c.decision}</p><h1>{decisionTitle}</h1><span>{decisionBody}</span><div><button className="kui-primary" onClick={onPrimary}>{insufficient ? <HeartPulse /> : <ArrowRight />}{c.actNow}</button></div></div>
      <aside className="kui-readiness"><ReadinessCompact view={readinessMeter} label={c.readiness} detailsLabel={c.dataBasis} /><details className="kui-readiness-details"><summary>{c.dataBasis}<small>{confidence}</small></summary><dl><Metric label={c.confidence} value={confidence} /><Metric label={c.forecast} value={scoreRangeLabel(readiness.forecastRange)} /><Metric label={c.coverage} value={`${formatNumber(readiness.coverage * 100, locale, { maximumFractionDigits: 0 })}%`} /><Metric label={c.freshness} value={c.freshnessStates[readiness.freshness]} /></dl><div className="kui-calibration-inline"><span>{calibration.validDays}/28</span><i><b style={{ width: `${calibration.percent}%` }} /></i><small>{calibration.personalized ? c.personalized : c.insufficient}</small></div></details><RecoverySafetyNotice locale={locale} compact /></aside>
    </section>
    <section className="kui-why-today">
      <div><Info /><span><small>{c.whyToday}</small><strong>{reasonLines[0] ?? c.whyBody}</strong></span></div>
      {reasonLines.length > 1 && <ul className="kui-reason-list">{reasonLines.slice(1, 4).map((reason) => <li key={reason}>{reason}</li>)}</ul>}
      {readiness.missingSignals.length > 0 && <div className="kui-missing-signals"><small>{c.missingSignals}</small><p>{readiness.missingSignals.map((signal) => c.signalLabels[signal as keyof typeof c.signalLabels] ?? signal).join(" / ")}</p></div>}
    </section>
    <p className="kui-section-kicker">{c.next}</p>
    <div className="kui-action-list">{actions.map((action) => <button key={action.label} className={`kui-action-${action.state ?? "ready"}`} aria-busy={action.state === "loading"} onClick={action.onClick}><ActionIcon name={action.icon} /><span><small>{action.label}</small><strong>{action.title}</strong><p>{action.body}</p></span><ChevronRight /></button>)}</div>
    {intelligence}
    {energyExpenditure && <section className="kui-energy-intelligence"><header><Activity /><span><small>{c.energyModel}</small><strong>{energyExpenditure.status === "adapting" ? c.energyAdapting : energyExpenditure.status === "holding" ? c.energyHolding : c.energyCalibrating}</strong></span></header><dl><Metric label={c.expenditure} value={formatMetric(energyExpenditure.estimatedTdee, "kcal", locale, { maximumFractionDigits: 0 })} /><Metric label={c.weightTrend} value={formatMetric(energyExpenditure.trendWeightKg, "kg", locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} /><Metric label={c.activeFuel} value={activeEnergyFuel?.source === "health" ? `+${formatMetric(activeEnergyFuel.currentKcal, "kcal", locale, { maximumFractionDigits: 0 })}` : "—"} /></dl></section>}
  </section>
}

export function NutritionProductHeader({ locale, calories, caloriesTarget = 0, protein, proteinTarget = 0, mealCount, nutritionToday, onFoodScan, onBarcode, onSearch }: { locale: ProductLocale; calories: number; caloriesTarget?: number; protein: number; proteinTarget?: number; mealCount: number; nutritionToday?: NutritionTodayV4; onFoodScan: () => void; onBarcode: () => void; onSearch: () => void }) {
  const c = productCopy(locale)
  const consumed = nutritionToday?.consumed
  const targets = nutritionToday?.targets
  const hasCaloriesTarget = (targets?.calories ?? caloriesTarget) > 0
  const caloriesRemaining = nutritionToday && hasCaloriesTarget ? nutritionToday.remaining.calories : null
  const proteinRemaining = nutritionToday && (targets?.protein ?? proteinTarget) > 0 ? nutritionToday.remaining.protein : null
  const resolvedTargets = {
    protein: targets?.protein ?? proteinTarget,
    carbs: targets?.carbs ?? 0,
    fat: targets?.fat ?? 0,
  }
  const hasLoggedNutrition = mealCount > 0 || Boolean(consumed && (consumed.calories > 0 || consumed.protein > 0 || consumed.carbs > 0 || consumed.fat > 0))
  const hasSecondaryMacroTarget = resolvedTargets.carbs > 0 || resolvedTargets.fat > 0
  return <section className="kui-screen kui-product-header kui-nutrition-header">
    <ProductIntro eyebrow={c.nutritionEyebrow} icon={<KryvioGlyph name="nutrition" size={20} />} title={c.foodTitle} />
    <section className="kui-nutrition-focus" aria-label={c.foodTitle}>
      <div className="kui-nutrition-focus-metric">
        <small>{caloriesRemaining !== null ? `${c.calories} ${c.remaining}` : calories > 0 ? `${c.calories} ${c.logged}` : c.nutritionTargetMissing}</small>
        <strong>{caloriesRemaining === null && calories <= 0 ? "—" : formatNumber(caloriesRemaining ?? calories, locale, { maximumFractionDigits: 0 })}{(caloriesRemaining !== null || calories > 0) && <span>{"\u00A0"}kcal</span>}</strong>
        <div className="kui-nutrition-protein-status">
          <small>{c.protein}</small>
          <strong>{proteinRemaining === null && protein <= 0 ? "—" : formatNumber(proteinRemaining ?? protein, locale, { maximumFractionDigits: 1 })}{(proteinRemaining !== null || protein > 0) && <span>{"\u00A0"}g {proteinRemaining !== null ? c.remaining : c.logged}</span>}</strong>
        </div>
      </div>
      {hasLoggedNutrition && (resolvedTargets.protein > 0 || hasSecondaryMacroTarget) && <div className="kui-nutrition-macro-summary" aria-label={`${c.protein}, ${c.carbs}, ${c.fat}`}>
        {resolvedTargets.protein > 0 && <div className="kui-nutrition-protein-progress"><MacroBar locale={locale} label={c.protein} value={protein} target={resolvedTargets.protein} tone="protein" /></div>}
        {hasSecondaryMacroTarget && <div className="kui-nutrition-secondary-macros">
          {resolvedTargets.carbs > 0 && <MacroBar locale={locale} label={c.carbs} value={consumed?.carbs ?? 0} target={resolvedTargets.carbs} tone="carbs" />}
          {resolvedTargets.fat > 0 && <MacroBar locale={locale} label={c.fat} value={consumed?.fat ?? 0} target={resolvedTargets.fat} tone="fat" />}
        </div>}
      </div>}
    </section>
    {!hasLoggedNutrition && <div className="kui-nutrition-empty-copy" role="status"><strong>{c.nutritionEmptyTitle}</strong><p>{c.nutritionEmptyBody}</p></div>}
    <div className="kui-nutrition-capture-actions">
      <PrimaryButton type="button" className="kui-nutrition-primary-action" onClick={onFoodScan}><KryvioGlyph name="scan" size={22} /><span>{c.scan}</span><ArrowRight /></PrimaryButton>
      <div className="kui-nutrition-secondary-actions"><SecondaryButton type="button" onClick={onBarcode}><KryvioGlyph name="barcode" size={20} /><span>{c.barcode}</span></SecondaryButton><SecondaryButton type="button" onClick={onSearch}><Search /><span>{c.search}</span></SecondaryButton></div>
    </div>
  </section>
}

export function TrainingProductHeader({ locale, view, recommendation, recoveryLabel, actionLabel, onView, onStart }: { locale: ProductLocale; view: "today" | "plans" | "history"; recommendation?: { name: string; body: string } | null; recoveryLabel: string; actionLabel?: string; onView: (view: "today" | "plans" | "history") => void; onStart: () => void }) {
  const c = productCopy(locale)
  return <section className="kui-screen kui-product-header kui-training-header"><ProductIntro eyebrow={c.trainingEyebrow} icon={<KryvioGlyph name="training" size={20} />} title={c.trainingTitle} /><div className="kui-tabs">{(["today", "plans", "history"] as const).map((item) => <button className={view === item ? "active" : ""} onClick={() => onView(item)} key={item}>{c[item]}</button>)}</div><div className="kui-recommendation kui-training-focus"><span>{recoveryLabel}</span><h2>{recommendation?.name ?? c.noPlan}</h2>{recommendation?.body && <p>{recommendation.body}</p>}{recommendation && <button className="kui-primary" onClick={onStart}><KryvioGlyph name="training" size={22} />{actionLabel ?? c.start}<ArrowRight /></button>}</div></section>
}

export function CoachProductHeader({ locale, view, onDecision, onReadiness, onTask }: {
  locale: ProductLocale
  view: CoachExperienceViewModel
  onDecision: () => void
  onReadiness?: () => void
  onTask?: (task: DailyPlanRowViewModel) => void
}) {
  const c = productCopy(locale)
  return <section className="kui-screen kui-product-header kui-coach-header"><ProductIntro eyebrow={c.coachEyebrow} icon={<KryvioGlyph name="coach" size={20} />} title={c.coachTitle} /><CoachHomeSummary locale={locale} view={view} onDecision={onDecision} onReadiness={onReadiness} onTask={onTask} /></section>
}

export function DevicesProductHeader({ locale, status, onSync, action }: { locale: ProductLocale; status: SyncStatus; onSync: () => void; action?: ReactNode }) {
  const c = productCopy(locale)
  return <section className="kui-screen kui-product-header kui-devices-header"><ProductIntro eyebrow={c.healthEyebrow} icon={<KryvioGlyph name="recovery" size={20} />} title={c.devices} /><div className="kui-device"><div><span><KryvioGlyph name="hrv" size={24} /></span><strong>Health Connect</strong><small>{c.permissionStates[status.permission]}</small></div><button className="kui-primary" onClick={onSync}><RefreshCw />{c.sync}</button>{action}</div><p className="kui-trust"><ShieldCheck />{c.deviceBody}</p></section>
}

export function FoodScanReview({ locale, items, clarification, onItems, onAnswer, onSave }: {
  locale: ProductLocale; items: Array<{ name: string; estimatedGrams: number; calories: number; protein: number; carbs: number; fat: number; confidence: number; reference?: { sourceLabel: string } }>;
  clarification?: { question: string; options: string[] } | null; onItems: (items: Array<any>) => void; onAnswer: (answer: string) => void; onSave: () => void
}) {
  const c = productCopy(locale)
  const update = (index: number, key: string, value: string | number) => onItems(items.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item))
  return <section className="kui-scan-review"><p className="kui-section-kicker">{c.review}</p>{clarification && <div className="kui-clarification"><strong>{clarification.question}</strong><div>{clarification.options.map((option) => <button key={option} onClick={() => onAnswer(option)}>{option}</button>)}</div></div>}<div>{items.map((item, index) => <article key={`${item.name}-${index}`}><div><input value={item.name} onChange={(event) => update(index, "name", event.target.value)} /><span>{confidenceLabel(locale, item.confidence, { context: "ai_estimate" })}</span></div><div className="kui-edit-grid"><Edit label="g" value={item.estimatedGrams} onChange={(value) => update(index, "estimatedGrams", value)} /><Edit label="kcal" value={item.calories} onChange={(value) => update(index, "calories", value)} /><Edit label="P" value={item.protein} onChange={(value) => update(index, "protein", value)} /><Edit label="C" value={item.carbs} onChange={(value) => update(index, "carbs", value)} /><Edit label="F" value={item.fat} onChange={(value) => update(index, "fat", value)} /></div><p className={item.reference ? "" : "warning"}><Info />{item.reference?.sourceLabel ?? c.noReference}</p></article>)}</div><AiSafetyNotice locale={locale} compact /><button className="kui-primary kui-full" onClick={onSave}><Check />{c.save}</button></section>
}

function ProductIntro({ eyebrow, icon, title, body }: { eyebrow: string; icon: ReactNode; title: string; body?: string }) { return <header className="kui-intro"><p>{icon}{eyebrow}</p><h1>{title}</h1>{body && <span>{body}</span>}</header> }
function Metric({ label, value }: { label: string; value: string }) { return <div><dt>{label}</dt><dd>{value}</dd></div> }
function ActionIcon({ name }: { name: ProductAction["icon"] }) { return <span><KryvioGlyph name={name === "health" ? "recovery" : name === "nutrition" ? "nutrition" : name === "routine" ? "supplement" : "training"} size={26} /></span> }
function Edit({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) { return <label><input type="number" step="0.1" value={value} onChange={(event) => onChange(Number(event.target.value))} /><span>{label}</span></label> }
