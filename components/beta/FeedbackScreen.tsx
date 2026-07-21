"use client"

import { useEffect, useState, type FormEvent } from "react"
import { Bug, Check, ImagePlus, Lightbulb, Loader2, MessageSquare, Send, Sparkles } from "lucide-react"
import { AppShell } from "@/components/layout/AppShell"
import { Button } from "@/components/ui/Button"
import { useFitCore } from "@/components/providers/FitCoreProvider"
import { sanitizeFeedbackScreenshot } from "@/lib/feedbackImage"
import { captureProductEvent, recordDailyFlowEvent } from "@/lib/analytics"
import type { Locale } from "@/lib/types"

type FeedbackCategory = "bug" | "idea" | "confusing" | "praise"

const copy: Record<Locale, { kicker: string; title: string; body: string; privacy: string; message: string; placeholder: string; screenshot: string; send: string; sent: string; error: string; categories: Record<FeedbackCategory, string> }> = {
  de: { kicker: "Closed Beta", title: "Hilf Kryvio besser zu werden.", body: "Melde einen Fehler, eine Idee oder einen Ablauf, der sich nicht eindeutig anfühlt.", privacy: "Kryvio fügt keine Gesundheitswerte, Coach-Texte oder Suchinhalte automatisch hinzu. Screenshots sind optional und privat.", message: "Nachricht", placeholder: "Was ist passiert und was hast du erwartet?", screenshot: "Optionaler Screenshot", send: "Feedback senden", sent: "Feedback wurde privat gesendet.", error: "Feedback konnte nicht gesendet werden.", categories: { bug: "Fehler", idea: "Idee", confusing: "Unklar", praise: "Gefällt mir" } },
  en: { kicker: "Closed Beta", title: "Help make Kryvio better.", body: "Report a bug, an idea or a flow that did not feel clear.", privacy: "Kryvio never attaches health values, coach text or search content automatically. Screenshots are optional and private.", message: "Message", placeholder: "What happened and what did you expect?", screenshot: "Optional screenshot", send: "Send feedback", sent: "Feedback was sent privately.", error: "Feedback could not be sent.", categories: { bug: "Bug", idea: "Idea", confusing: "Confusing", praise: "Works well" } },
  tr: { kicker: "Kapalı Beta", title: "Kryvio'yu geliştirmemize yardım et.", body: "Bir hatayı, fikri veya açık gelmeyen bir akışı bildir.", privacy: "Kryvio sağlık değerlerini, koç metinlerini veya arama içeriklerini otomatik eklemez. Ekran görüntüsü isteğe bağlı ve gizlidir.", message: "Mesaj", placeholder: "Ne oldu ve ne bekliyordun?", screenshot: "İsteğe bağlı ekran görüntüsü", send: "Geri bildirim gönder", sent: "Geri bildirim gizli olarak gönderildi.", error: "Geri bildirim gönderilemedi.", categories: { bug: "Hata", idea: "Fikir", confusing: "Anlaşılmıyor", praise: "Beğendim" } },
}

const categoryIcons = { bug: Bug, idea: Lightbulb, confusing: MessageSquare, praise: Sparkles } as const

export function FeedbackScreen() {
  const { state, session } = useFitCore()
  const locale = state.settings.locale
  const text = copy[locale]
  const [category, setCategory] = useState<FeedbackCategory>("bug")
  const [message, setMessage] = useState("")
  const [screenshot, setScreenshot] = useState<Blob | null>(null)
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle")
  const [review, setReview] = useState({ active: false, day: 0 })

  useEffect(() => {
    const query = new URLSearchParams(window.location.search)
    const active = query.get("review") === "1"
    const day = Math.max(0, Number(query.get("day") || 0))
    setReview({ active, day })
    if (!active || !session?.access_token) return
    captureProductEvent("beta_review_viewed", { day, locale })
    void recordDailyFlowEvent(session.access_token, { event: "beta_review_viewed", locale, day })
  }, [locale, session?.access_token])

  async function chooseScreenshot(file?: File) {
    if (!file) { setScreenshot(null); return }
    try { setScreenshot(await sanitizeFeedbackScreenshot(file)); setStatus("idle") }
    catch { setScreenshot(null); setStatus("error") }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!session || message.trim().length < 3) return
    setStatus("sending")
    const form = new FormData()
    form.set("category", category)
    form.set("message", message.trim())
    form.set("platform", "web")
    form.set("appVersion", "36.0.0")
    form.set("route", review.active ? "/feedback?review=1" : "/feedback")
    form.set("locale", locale)
    if (screenshot) form.set("screenshot", screenshot, "feedback.png")
    try {
      const response = await fetch("/api/beta/feedback", { method: "POST", headers: { Authorization: `Bearer ${session.access_token}`, "Idempotency-Key": crypto.randomUUID() }, body: form })
      if (!response.ok) throw new Error("feedback_failed")
      setMessage("")
      setScreenshot(null)
      setStatus("sent")
      if (review.active) {
        captureProductEvent("beta_review_submitted", { day: review.day, locale })
        await recordDailyFlowEvent(session.access_token, { event: "beta_review_submitted", locale, day: review.day })
      }
    } catch {
      setStatus("error")
    }
  }

  return <AppShell title={text.kicker}><section className="mx-auto max-w-3xl"><header className="border-b border-white/[0.09] pb-8"><p className="text-[0.68rem] font-semibold uppercase text-[#d8d4cb]">{text.kicker}</p><h1 className="mt-4 text-4xl font-semibold leading-tight sm:text-6xl">{text.title}</h1><p className="mt-5 max-w-2xl text-sm leading-7 text-white/48">{text.body}</p></header><form className="grid gap-6 py-8" onSubmit={submit}><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{(Object.keys(text.categories) as FeedbackCategory[]).map((item) => { const Icon = categoryIcons[item]; return <button key={item} type="button" onClick={() => setCategory(item)} className={`flex min-h-12 items-center justify-center gap-2 rounded-lg border text-xs font-semibold transition ${category === item ? "border-[#d8d4cb]/40 bg-[#f4f2ed] text-[#090a0c]" : "border-white/[0.09] bg-[#111214] text-white/48 hover:text-white"}`}><Icon className="h-4 w-4" />{text.categories[item]}</button> })}</div><label className="grid gap-2 text-xs font-semibold text-white/55">{text.message}<textarea className="min-h-44 resize-y rounded-lg border border-white/[0.12] bg-[#101113] p-4 text-sm leading-6 text-white outline-none focus:border-[#d8d4cb]/45" value={message} minLength={3} maxLength={2000} required placeholder={text.placeholder} onChange={(event) => setMessage(event.target.value)} /></label><label className="flex min-h-16 cursor-pointer items-center gap-3 border-y border-white/[0.09] py-3 text-xs font-semibold text-white/55"><ImagePlus className="h-5 w-5" /><span className="min-w-0 flex-1">{text.screenshot}</span><small className="text-white/32">{screenshot ? `${Math.ceil(screenshot.size / 1024)} KB` : "PNG / JPG / WebP"}</small><input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => void chooseScreenshot(event.target.files?.[0])} /></label><p className="text-xs leading-6 text-white/38">{text.privacy}</p><div><Button type="submit" disabled={status === "sending" || message.trim().length < 3}>{status === "sending" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}{text.send}</Button></div><p className={status === "error" ? "text-xs text-core-orange" : "text-xs text-core-green"} aria-live="polite">{status === "sent" ? <span className="inline-flex items-center gap-2"><Check className="h-4 w-4" />{text.sent}</span> : status === "error" ? text.error : ""}</p></form></section></AppShell>
}
