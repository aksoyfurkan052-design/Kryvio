"use client"

import { type FormEvent, useMemo, useRef, useState } from "react"
import { ArrowRight, Bot, Check, Send, ShieldCheck, X } from "lucide-react"
import { resolveProductCapabilities } from "@kryvio/core"
import {
  ActionRow,
  AiSafetyNotice,
  CoachProcessingState,
  CoachProductHeader,
  CoachQuickQuestions,
  CoachStructuredResponse,
  ContextualEntitlementGate,
  KryvioGlyph,
  ProductStateNotice,
  Skeleton,
  classifyProductState,
  coachActionMatchesDecision,
  coachCopy,
  type CoachCopy,
} from "@kryvio/product-ui"
import { MealCoachSheet } from "@/components/coach/MealCoachSheet"
import { useCoachDailyView } from "@/components/coach/useCoachDailyView"
import { AppShell } from "@/components/layout/AppShell"
import { useFitCore } from "@/components/providers/FitCoreProvider"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { captureProductEvent } from "@/lib/analytics"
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

type CoachResponseMeta = {
  source: "ai" | "fallback"
  fallbackReason?: string
  safety: CoachApiResponse["safety"]
}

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
  const { state, dispatch, session } = useFitCore()
  const locale = state.settings.locale
  const c = coachCopy(locale)
  const { coachView, status: contextStatus, failureKind: contextFailureKind, retry: retryContext } = useCoachDailyView(session, locale)
  const [text, setText] = useState("")
  const [loading, setLoading] = useState(false)
  const [mealReviewOpen, setMealReviewOpen] = useState(false)
  const [actionBusy, setActionBusy] = useState("")
  const [actionError, setActionError] = useState("")
  const [requestError, setRequestError] = useState("")
  const [lastMeta, setLastMeta] = useState<CoachResponseMeta | null>(null)
  const [usage, setUsage] = useState<{ used: number; limit: number } | null>(null)
  const requestInFlightRef = useRef(false)
  const lastAttemptRef = useRef("")
  const plan = getPlan(state.user.plan)
  const capabilities = resolveProductCapabilities({ plan: state.user.plan, barcodeCredits: state.rewardWallet.barcodeScanCredits, aiScanCredits: state.rewardWallet.aiScanCredits })
  const pending = state.coachActionProposals.filter((proposal) => proposal.status === "pending").slice(0, 3)
  const currentPending = coachView ? pending.filter((proposal) => coachActionMatchesDecision(proposal.route, coachView.decision)) : []
  const latestAssistantId = useMemo(() => [...state.aiMessages].reverse().find((message) => message.role === "assistant")?.id ?? null, [state.aiMessages])

  if (!coachView) return <AppShell title={t(locale, "coach")}>
    <div className="mobile-page mx-auto max-w-5xl">
      {contextStatus === "loading" || contextStatus === "idle"
        ? <Skeleton lines={6} label={c.processing} className="kui-coach-loading" />
        : <ProductStateNotice
            locale={locale}
            context="coach"
            compact
            kind={contextFailureKind ?? (contextStatus === "offline" ? "offline" : "data_error")}
            onAction={retryContext}
            onSecondaryAction={() => window.location.assign("/")}
          />}
    </div>
  </AppShell>

  const openRoute = (route: string) => window.location.assign(route)
  const header = <CoachProductHeader
    locale={locale}
    view={coachView}
    onDecision={() => openRoute(coachView.decision.route)}
    onReadiness={() => openRoute("/recovery")}
    onTask={(task) => openRoute(task.route)}
  />

  if (!capabilities.coachAnalysis) return <AppShell title={t(locale, "coach")}>
    <div className="mobile-page mx-auto max-w-5xl space-y-6">
      {header}
      <ContextualEntitlementGate locale={locale} feature="coach" onUpgrade={() => openRoute("/premium")} />
    </div>
  </AppShell>

  async function sendMessage(content: string) {
    const clean = content.trim()
    if (!clean || requestInFlightRef.current) return
    requestInFlightRef.current = true
    lastAttemptRef.current = clean
    setText("")
    setLoading(true)
    setRequestError("")
    setLastMeta(null)
    captureProductEvent("coach_prompt_sent", { locale, plan: state.user.plan, prompt_length: clean.length })
    dispatch({ type: "addAiMessage", content: clean })
    try {
      const result: CoachRequestResult = session?.access_token
        ? await tryLiveCoach(clean, locale, session.access_token)
        : { ok: false, error: "authentication_required" }
      const dailyUsed = result.ok ? result.data.dailyUsed : result.dailyUsed
      const dailyLimit = result.ok ? result.data.dailyLimit : result.dailyLimit
      if (typeof dailyUsed === "number" && typeof dailyLimit === "number") setUsage({ used: dailyUsed, limit: dailyLimit })
      if (!result.ok) {
        setRequestError(result.error)
        return
      }

      const live = result.data
      dispatch({ type: "addAiReply", content: live.output })
      setLastMeta({ source: live.source, fallbackReason: live.fallbackReason, safety: live.safety })
      for (const action of live.actions) {
        const proposal: CoachActionProposal = {
          id: action.proposalId,
          title: action.title,
          summary: action.summary,
          actionType: action.actionType,
          route: action.route,
          payload: { ...action.payload, confidence: action.payload.confidence ?? live.confidence },
          status: "pending",
          createdAt: live.generatedAt,
        }
        dispatch({ type: "addCoachProposal", proposal })
        captureProductEvent("coach_proposal_created", { action_type: proposal.actionType, source: live.source })
      }
    } finally {
      requestInFlightRef.current = false
      setLoading(false)
    }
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
      if (status === "accepted" && proposal.route) window.setTimeout(() => openRoute(proposal.route), 180)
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

  const retryableRequest = requestError === "timeout" || requestError === "network_unavailable" || requestError === "coach_unavailable" || requestError === "quota_unavailable"
  const requestFailureKind = requestError ? classifyProductState({ code: requestError }, { online: typeof navigator === "undefined" ? true : navigator.onLine }) : null
  const requestFailureBody = requestError === "ai_limit_reached" || requestError === "health_consent_required" || requestError === "authentication_required"
    ? coachErrorCopy(requestError, c)
    : undefined

  return (
    <AppShell title={t(locale, "coach")}>
      <div className="mobile-page mx-auto max-w-5xl space-y-6">
        {header}
        {(contextStatus === "error" || contextStatus === "offline") && <ProductStateNotice locale={locale} context="coach" compact kind={contextFailureKind ?? (contextStatus === "offline" ? "offline" : "data_error")} onAction={retryContext} onSecondaryAction={() => openRoute("/")} />}

        <CoachQuickQuestions locale={locale} prompts={c.prompts} busy={loading} onQuestion={(prompt) => void sendMessage(prompt)} />

        <section className="kui-coach-conversation" aria-labelledby="coach-conversation-title">
          <h2 id="coach-conversation-title">{c.conversation}</h2>
          <div className="kui-coach-message-list" aria-live="polite">
            {state.aiMessages.map((message) => message.role === "assistant" && message.id === latestAssistantId && lastMeta
              ? <div key={message.id}><CoachStructuredResponse locale={locale} answer={message.content} view={coachView} source={lastMeta.source} fallbackReason={lastMeta.fallbackReason} safetyStop={lastMeta.safety.disposition === "stop"}>
                  {currentPending.length > 0 ? currentPending.map((proposal) => <ProposalCard key={proposal.id} proposal={proposal} copy={c} busy={actionBusy === proposal.id} onResolve={resolve} />) : undefined}
                </CoachStructuredResponse><AiSafetyNotice locale={locale} compact /></div>
              : <div key={message.id} className={`kui-coach-message is-${message.role}`}><p>{message.content}</p>{message.role === "assistant" && <AiSafetyNotice locale={locale} compact />}</div>)}
            {loading && <CoachProcessingState locale={locale} />}
          </div>

          {requestError && requestFailureKind && <ProductStateNotice
            locale={locale}
            context="coach"
            compact
            kind={requestFailureKind}
            body={requestFailureBody}
            actionLabel={retryableRequest ? c.retry : null}
            onAction={retryableRequest ? () => void sendMessage(lastAttemptRef.current) : undefined}
            onSecondaryAction={() => openRoute("/")}
          />}
          {actionError && <p role="alert" className="kui-coach-action-error">{actionError}</p>}

          <form onSubmit={submit} className="kui-coach-form">
            <Input value={text} onChange={(event) => setText(event.target.value)} placeholder={c.questionPlaceholder} disabled={loading} />
            <Button disabled={loading || !text.trim()} aria-label={c.send}><Send className="h-4 w-4" /></Button>
          </form>

          <section className="kui-coach-meal-review"><ActionRow icon={<KryvioGlyph name="scan" size={25} />} eyebrow={c.mealPhoto} title={c.mealReview} detail={c.mealReviewBody} onClick={() => setMealReviewOpen(true)} /></section>
          <div className="kui-coach-usage"><span>{plan.name}</span><span>{usage ? `${usage.used} ${c.usedToday}${usage.limit < 100_000 ? ` · ${Math.max(0, usage.limit - usage.used)} ${t(locale, "remaining")}` : ""}` : c.serverManaged}</span></div>
        </section>
      </div>
      <MealCoachSheet open={mealReviewOpen} locale={locale} accessToken={session?.access_token} onClose={() => setMealReviewOpen(false)} />
    </AppShell>
  )
}

function coachErrorCopy(error: string, copy: CoachCopy) {
  if (error === "ai_limit_reached") return copy.limitReached
  if (error === "health_consent_required") return copy.consentRequired
  if (error === "authentication_required") return copy.sessionExpired
  if (error === "timeout") return copy.timeout
  return copy.unavailable
}

function ProposalCard({ proposal, copy: c, busy, onResolve }: {
  proposal: CoachActionProposal
  copy: CoachCopy
  busy: boolean
  onResolve: (proposal: CoachActionProposal, status: "accepted" | "dismissed") => void
}) {
  const before = proposal.payload.before
  const after = proposal.payload.after
  return <article className="kui-coach-proposal">
    <div className="kui-coach-proposal-heading"><Bot aria-hidden="true" /><span><small>{c.change}</small><strong>{proposal.title}</strong><p>{proposal.summary}</p></span></div>
    {before !== undefined && after !== undefined
      ? <div className="kui-coach-proposal-diff"><DiffValue label={c.before} value={String(before)} /><ArrowRight aria-hidden="true" /><DiffValue label={c.after} value={String(after)} /></div>
      : <p className="kui-coach-proposal-note">{c.noChange}</p>}
    <div className="kui-coach-proposal-actions"><Button size="sm" disabled={busy} onClick={() => onResolve(proposal, "accepted")}><Check className="h-4 w-4" />{c.accept}</Button><Button size="sm" variant="ghost" disabled={busy} onClick={() => onResolve(proposal, "dismissed")}><X className="h-4 w-4" />{c.dismiss}</Button></div>
    <p className="kui-coach-proposal-trust"><ShieldCheck aria-hidden="true" />{c.reviewBeforeApply}</p>
  </article>
}

function DiffValue({ label, value }: { label: string; value: string }) {
  return <div><small>{label}</small><strong>{value}</strong></div>
}
