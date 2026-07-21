"use client"

import { type FormEvent, useMemo, useState } from "react"
import { ArrowRight, Bot, Check, Dumbbell, Gauge, Send, ShieldCheck, Utensils, X } from "lucide-react"
import { createReadinessView } from "@kryvio/core"
import { ActionRow, AiProcessingState, AiSafetyNotice, buildReadinessMeterView, CoachProductHeader, confidenceLabel, KryvioGlyph } from "@kryvio/product-ui"
import { MealCoachSheet } from "@/components/coach/MealCoachSheet"
import { AppShell } from "@/components/layout/AppShell"
import { useFitCore } from "@/components/providers/FitCoreProvider"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { captureProductEvent } from "@/lib/analytics"
import { buildDailyDecision, latestTodayDecision } from "@/lib/dailyDecision"
import { t } from "@/lib/i18n"
import { getPlan } from "@/lib/plans"
import type { CoachActionProposal, CoachActionV2 } from "@/lib/types"

type CoachApiResponse = {
  output: string
  basis: string[]
  actions: CoachActionV2[]
  confidence: number
  source: "ai" | "fallback"
  generatedAt: string
  fallbackReason?: string
  safety: { disposition: "clear" | "stop"; trainingAllowed: boolean }
  dailyUsed?: number
  dailyLimit?: number
}

type CoachRequestResult =
  | { ok: true; data: CoachApiResponse }
  | { ok: false; error: string; dailyUsed?: number; dailyLimit?: number }

const localCopy = {
  de: {
    proposals: "Bestätigbare Aktionen",
    sourceAi: "AI Gateway",
    sourceFallback: "Sichere lokale Antwort",
    fallback: "Der AI-Dienst war nicht verfügbar. Es wurden keine Änderungen vorgenommen.",
    confidence: "Einschätzungssicherheit",
    change: "Vorgeschlagene Änderung",
    noChange: "Öffnet den passenden Ablauf. Es werden keine Werte automatisch geändert.",
    from: "Vorher",
    to: "Danach",
    unavailable: "Der Coach ist gerade nicht erreichbar. Deine Daten wurden nicht verändert.",
    actionError: "Die Aktion konnte nicht sicher bestätigt werden.",
    mealPhoto: "Mahlzeit fotografieren",
    mealReview: "Mahlzeit mit Coach prüfen",
    mealReviewBody: "Foto aufnehmen, Zutaten prüfen und Tagesziel-Fit verstehen.",
    dailyFocus: "Dein nächster Schritt",
    basis: "Datenbasis",
    usedToday: "heute verwendet",
    serverManaged: "Limit wird serverseitig geprüft",
    limitReached: "Dein AI-Limit für heute ist erreicht. Morgen steht es automatisch wieder zur Verfügung.",
    consentRequired: "Aktiviere zuerst die Einwilligung für personalisierte Analysen.",
    sessionExpired: "Deine Sitzung ist abgelaufen. Melde dich erneut an.",
    timeout: "Der Coach hat zu lange gebraucht. Es wurde nichts verändert.",
  },
  en: {
    proposals: "Confirmable actions",
    sourceAi: "AI Gateway",
    sourceFallback: "Safe local response",
    fallback: "The AI service was unavailable. No changes were made.",
    confidence: "Confidence",
    change: "Proposed change",
    noChange: "Opens the relevant flow. No values are changed automatically.",
    from: "Before",
    to: "After",
    unavailable: "Coach is currently unavailable. Your data was not changed.",
    actionError: "The action could not be confirmed securely.",
    mealPhoto: "Photograph meal",
    mealReview: "Review meal with Coach",
    mealReviewBody: "Take a photo, verify ingredients and understand today's target fit.",
    dailyFocus: "Your next step",
    basis: "Basis",
    usedToday: "used today",
    serverManaged: "Limit checked by the server",
    limitReached: "Your AI limit for today has been reached. It will reset automatically tomorrow.",
    consentRequired: "Grant consent for personalized analysis first.",
    sessionExpired: "Your session has expired. Sign in again.",
    timeout: "Coach took too long. Nothing was changed.",
  },
  tr: {
    proposals: "Onaylanabilir eylemler",
    sourceAi: "AI Gateway",
    sourceFallback: "Güvenli yerel yanıt",
    fallback: "AI hizmeti kullanılamadı. Hiçbir değişiklik yapılmadı.",
    confidence: "Güven",
    change: "Önerilen değişiklik",
    noChange: "İlgili akışı açar. Hiçbir değer otomatik olarak değiştirilmez.",
    from: "Önce",
    to: "Sonra",
    unavailable: "Koç şu anda kullanılamıyor. Verilerin değiştirilmedi.",
    actionError: "Eylem güvenli şekilde onaylanamadı.",
    mealPhoto: "Öğün fotoğrafı çek",
    mealReview: "Öğünü Koç ile incele",
    mealReviewBody: "Fotoğraf çek, malzemeleri doğrula ve bugünkü hedef uyumunu gör.",
    dailyFocus: "Sıradaki adımın",
    basis: "Veri temeli",
    usedToday: "bugün kullanıldı",
    serverManaged: "Limit sunucuda kontrol edilir",
    limitReached: "Bugünkü AI limitine ulaştın. Limit yarın otomatik yenilenir.",
    consentRequired: "Önce kişiselleştirilmiş analiz iznini etkinleştir.",
    sessionExpired: "Oturumun sona erdi. Yeniden giriş yap.",
    timeout: "Koç çok uzun sürdü. Hiçbir şey değiştirilmedi.",
  },
} as const

async function tryLiveCoach(message: string, locale: string, accessToken: string): Promise<CoachRequestResult> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 14_500)
  try {
    const response = await fetch("/api/ai/coach", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        "Idempotency-Key": crypto.randomUUID(),
      },
      body: JSON.stringify({ message, locale }),
      signal: controller.signal,
    })
    const data = await response.json().catch(() => null)
    if (response.ok && data?.output && Array.isArray(data?.actions)) return { ok: true, data: data as CoachApiResponse }
    return {
      ok: false,
      error: typeof data?.error === "string" ? data.error : "coach_unavailable",
      dailyUsed: typeof data?.dailyUsed === "number" ? data.dailyUsed : undefined,
      dailyLimit: typeof data?.dailyLimit === "number" ? data.dailyLimit : undefined,
    }
  } catch (error) {
    return { ok: false, error: error instanceof DOMException && error.name === "AbortError" ? "timeout" : "network_unavailable" }
  } finally {
    window.clearTimeout(timer)
  }
}

export function AiScreen() {
  const { state, stats, targets, dispatch, session } = useFitCore()
  const locale = state.settings.locale
  const c = localCopy[locale]
  const [text, setText] = useState("")
  const [loading, setLoading] = useState(false)
  const [mealReviewOpen, setMealReviewOpen] = useState(false)
  const [actionBusy, setActionBusy] = useState("")
  const [actionError, setActionError] = useState("")
  const [lastMeta, setLastMeta] = useState<{ source: "ai" | "fallback"; confidence: number; fallbackReason?: string } | null>(null)
  const [usage, setUsage] = useState<{ used: number; limit: number } | null>(null)
  const decision = useMemo(() => latestTodayDecision(state) ?? buildDailyDecision(state, stats, targets), [state, stats, targets])
  const readiness = createReadinessView(targets.adaptiveEnergyPlan.recovery)
  const readinessMeter = buildReadinessMeterView({ readiness, locale })
  const plan = getPlan(state.user.plan)
  const pending = state.coachActionProposals.filter((proposal) => proposal.status === "pending").slice(0, 3)

  async function sendMessage(content: string) {
    const clean = content.trim()
    if (!clean || loading) return
    setText("")
    setLoading(true)
    captureProductEvent("coach_prompt_sent", { locale, plan: state.user.plan, prompt_length: clean.length })
    dispatch({ type: "addAiMessage", content: clean })
    const result: CoachRequestResult = session?.access_token
      ? await tryLiveCoach(clean, locale, session.access_token)
      : { ok: false, error: "authentication_required" }
    const live = result.ok ? result.data : null
    const dailyUsed = result.ok ? result.data.dailyUsed : result.dailyUsed
    const dailyLimit = result.ok ? result.data.dailyLimit : result.dailyLimit
    if (typeof dailyUsed === "number" && typeof dailyLimit === "number") setUsage({ used: dailyUsed, limit: dailyLimit })
    const reply = live
      ? `${live.output}\n\n${c.basis}:\n${live.basis.map((item) => `• ${item}`).join("\n")}`
      : coachErrorCopy(result.ok ? "coach_unavailable" : result.error, c)
    dispatch({ type: "addAiReply", content: reply })
    setLastMeta(live
      ? { source: live.source, confidence: live.confidence, fallbackReason: live.fallbackReason }
      : { source: "fallback", confidence: 0, fallbackReason: "network_or_auth_unavailable" })
    const responseConfidence = live?.confidence ?? 0.62
    const responseGeneratedAt = live?.generatedAt ?? new Date().toISOString()
    const responseSource = live?.source ?? "fallback"
    for (const action of live?.actions ?? []) {
      const proposal: CoachActionProposal = {
        id: action.proposalId,
        title: action.title,
        summary: action.summary,
        actionType: action.actionType,
        route: action.route,
        payload: { ...action.payload, confidence: action.payload.confidence ?? responseConfidence },
        status: "pending",
        createdAt: responseGeneratedAt,
      }
      dispatch({ type: "addCoachProposal", proposal })
      captureProductEvent("coach_proposal_created", { action_type: proposal.actionType, source: responseSource })
    }
    setLoading(false)
  }

  async function resolve(proposal: CoachActionProposal, status: "accepted" | "dismissed") {
    if (!session?.access_token || actionBusy) return
    setActionBusy(proposal.id)
    setActionError("")
    try {
      const response = await fetch(`/api/coach/actions/${encodeURIComponent(proposal.id)}/resolve`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
          "Idempotency-Key": crypto.randomUUID(),
        },
        body: JSON.stringify({ status }),
      })
      if (!response.ok) throw new Error("resolve_failed")
      dispatch({ type: "resolveCoachProposal", id: proposal.id, status })
      captureProductEvent(status === "accepted" ? "coach_proposal_confirmed" : "coach_proposal_dismissed", { action_type: proposal.actionType })
      if (status === "accepted" && proposal.route) window.setTimeout(() => window.location.assign(proposal.route), 180)
    } catch {
      setActionError(c.actionError)
    } finally {
      setActionBusy("")
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    void sendMessage(text)
  }

  return (
    <AppShell title={t(locale, "coach")}>
      <div className="mobile-page mx-auto max-w-5xl space-y-6">
        <CoachProductHeader locale={locale} mealCount={state.foods.length} recoveryLabel={`${readinessMeter.statusLabel} · ${readinessMeter.value}`}>
          <button type="button" className="mt-5 grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-y border-white/[0.08] py-4 text-left" onClick={() => window.location.assign(decision.route)}><span><small className="text-[0.62rem] font-semibold uppercase text-[var(--color-accent-primary)]">{c.dailyFocus}</small><strong className="mt-1 block text-base">{t(locale, decision.actionLabelKey)}</strong><span className="mt-1 block text-xs leading-5 text-white/42">{t(locale, decision.reasons[0] || "reasonControlledTraining")}</span></span><ArrowRight className="h-5 w-5 text-white/30" /></button>
          <section className="mt-5 grid grid-cols-3 border-y border-white/[0.08]">
            <QuickAction href="/nutrition" icon={Utensils} label={t(locale, "openNutrition")} />
            <QuickAction href="/workouts" icon={Dumbbell} label={t(locale, "startTraining")} />
            <QuickAction href="/dashboard?checkin=1" icon={Gauge} label={t(locale, "checkRecovery")} />
          </section>
        </CoachProductHeader>

        <section className="border-y border-white/[0.08]"><ActionRow icon={<KryvioGlyph name="scan" size={25} />} eyebrow={c.mealPhoto} title={c.mealReview} detail={c.mealReviewBody} onClick={() => setMealReviewOpen(true)} /></section>

        {pending.length > 0 && <section>
          <p className="mb-3 text-xs font-semibold uppercase text-white/28">{c.proposals}</p>
          {actionError && <p role="alert" className="mb-3 text-sm font-medium text-[#efaaa4]">{actionError}</p>}
          <div className="space-y-3">{pending.map((proposal) => <ProposalCard key={proposal.id} proposal={proposal} locale={locale} copy={c} busy={actionBusy === proposal.id} onResolve={resolve} />)}</div>
        </section>}

        <section className="border-y border-white/[0.08] py-5">
          <div className="mobile-scroll max-h-[52vh] space-y-5 overflow-y-auto pr-1" aria-live="polite">
            {state.aiMessages.length === 0 && <div className="py-8 text-center text-sm font-medium text-white/38">{t(locale, "askCoach")}</div>}
            {state.aiMessages.map((message) => <div key={message.id} className={message.role === "assistant" ? "max-w-3xl border-l border-white/[0.1] pl-4 text-white/72" : "ml-auto max-w-[86%] rounded-lg bg-[#e2ded5] px-4 py-3 text-black"}><p className="whitespace-pre-wrap text-sm font-medium leading-6">{message.content}</p>{message.role === "assistant" && <AiSafetyNotice locale={locale} compact />}</div>)}
            {loading && <AiProcessingState locale={locale} label={t(locale, "coachThinking")} />}
          </div>
          {lastMeta && <><div className="mt-5 flex flex-wrap items-center gap-3 border-t border-white/[0.07] pt-4 text-xs font-medium text-white/32"><span className="flex items-center gap-1.5"><span className={`h-1.5 w-1.5 rounded-full ${lastMeta.source === "ai" ? "bg-core-green" : "bg-core-gold"}`} />{lastMeta.source === "ai" ? c.sourceAi : c.sourceFallback}</span><span>{c.confidence}: {confidenceLabel(locale, lastMeta.confidence, { context: "ai_estimate" })}</span>{lastMeta.fallbackReason && <span>{c.fallback}</span>}</div><AiSafetyNotice locale={locale} compact /></>}
          <form onSubmit={submit} className="mt-5 grid grid-cols-[minmax(0,1fr)_52px] gap-2">
            <Input value={text} onChange={(event) => setText(event.target.value)} placeholder={t(locale, "questionPlaceholder")} disabled={loading} />
            <Button disabled={loading || !text.trim()} aria-label={t(locale, "askCoach")}><Send className="h-4 w-4" /></Button>
          </form>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs font-medium text-white/30"><span>{plan.name}</span><span>{usage ? `${usage.used} ${c.usedToday}${usage.limit < 100_000 ? ` · ${Math.max(0, usage.limit - usage.used)} ${t(locale, "remaining")}` : ""}` : c.serverManaged}</span></div>
        </section>
      </div>
      <MealCoachSheet open={mealReviewOpen} locale={locale} accessToken={session?.access_token} onClose={() => setMealReviewOpen(false)} />
    </AppShell>
  )
}

function coachErrorCopy(error: string, copy: typeof localCopy.de | typeof localCopy.en | typeof localCopy.tr) {
  if (error === "ai_limit_reached") return copy.limitReached
  if (error === "health_consent_required") return copy.consentRequired
  if (error === "authentication_required") return copy.sessionExpired
  if (error === "timeout") return copy.timeout
  return copy.unavailable
}

function ProposalCard({ proposal, locale, copy: c, busy, onResolve }: {
  proposal: CoachActionProposal
  locale: "de" | "en" | "tr"
  copy: typeof localCopy.de | typeof localCopy.en | typeof localCopy.tr
  busy: boolean
  onResolve: (proposal: CoachActionProposal, status: "accepted" | "dismissed") => void
}) {
  const before = proposal.payload.before
  const after = proposal.payload.after
  const confidence = Number(proposal.payload.confidence ?? 0.7)
  return <article className="rounded-lg border border-white/[0.1] bg-[#101113] p-5"><div className="flex items-start gap-3"><Bot className="mt-0.5 h-5 w-5 shrink-0 text-[#d8d4cb]" /><div className="min-w-0 flex-1"><p className="text-xs font-semibold uppercase text-white/28">{t(locale, "coachProposal")}</p><h2 className="mt-2 text-xl font-semibold">{proposal.title}</h2><p className="mt-2 text-sm font-medium leading-6 text-white/46">{proposal.summary}</p>{before !== undefined && after !== undefined ? <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-y border-white/[0.08] py-4"><DiffValue label={c.from} value={String(before)} /><ArrowRight className="h-4 w-4 text-white/26" /><DiffValue label={c.to} value={String(after)} /></div> : <p className="mt-4 border-y border-white/[0.08] py-4 text-xs font-medium leading-5 text-white/36">{c.noChange}</p>}<div className="mt-4 flex items-center justify-between text-xs font-medium text-white/32"><span>{c.change}</span><span>{c.confidence}: {confidenceLabel(locale, confidence, { context: "ai_estimate" })}</span></div><div className="mt-5 flex flex-col gap-2 sm:flex-row"><Button size="sm" disabled={busy} onClick={() => onResolve(proposal, "accepted")}><Check className="h-4 w-4" />{t(locale, "confirmAction")}</Button><Button size="sm" variant="ghost" disabled={busy} onClick={() => onResolve(proposal, "dismissed")}><X className="h-4 w-4" />{t(locale, "dismiss")}</Button></div><p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-white/30"><ShieldCheck className="h-3.5 w-3.5" />{t(locale, "reviewBeforeApply")}</p></div></div></article>
}

function DiffValue({ label, value }: { label: string; value: string }) {
  return <div><p className="text-[0.62rem] font-semibold uppercase text-white/28">{label}</p><p className="metric-number mt-1 text-lg font-medium">{value}</p></div>
}

function QuickAction({ href, icon: Icon, label }: { href: string; icon: typeof Gauge; label: string }) {
  return <a href={href} className="flex min-h-24 flex-col justify-between border-l border-white/[0.08] p-4 text-xs font-semibold text-white/48 transition first:border-l-0 hover:bg-white/[0.02] hover:text-white"><Icon className="h-5 w-5 text-[#d8d4cb]" /><span>{label}</span></a>
}
