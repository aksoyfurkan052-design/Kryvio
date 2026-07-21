"use client"

import { useRef, useState } from "react"
import { Download, Loader2, LockKeyhole, Share2 } from "lucide-react"
import { toPng } from "html-to-image"
import { BottomSheet } from "@/components/ui/BottomSheet"
import { Button } from "@/components/ui/Button"
import { Logo } from "@/components/ui/Logo"
import { captureProductEvent } from "@/lib/analytics"
import type { Locale } from "@/lib/types"

type Metric = { label: string; value: string; private?: boolean; privateSummary?: string }

const copy = {
  de: { title: "Private Fortschrittskarte", story: "Story", square: "Quadrat", exact: "Exakte Werte zeigen", name: "Vornamen zeigen", share: "Teilen", download: "PNG speichern", private: "Wird lokal erstellt und nicht hochgeladen.", signature: "Entscheidungen statt Datenrauschen" },
  en: { title: "Private progress card", story: "Story", square: "Square", exact: "Show exact values", name: "Show first name", share: "Share", download: "Save PNG", private: "Created locally and never uploaded.", signature: "Decisions over data noise" },
  tr: { title: "Özel ilerleme kartı", story: "Hikaye", square: "Kare", exact: "Kesin değerleri göster", name: "Adı göster", share: "Paylaş", download: "PNG kaydet", private: "Yerel olarak oluşturulur ve yüklenmez.", signature: "Veri gürültüsü yerine karar" },
} as const

export function ShareCardSheet({ open, onClose, locale, kind, title, subtitle, metrics, firstName }: { open: boolean; onClose: () => void; locale: Locale; kind: "weekly_review" | "workout"; title: string; subtitle: string; metrics: Metric[]; firstName?: string }) {
  const c = copy[locale]
  const cardRef = useRef<HTMLDivElement>(null)
  const [format, setFormat] = useState<"story" | "square">("story")
  const [showExact, setShowExact] = useState(false)
  const [showName, setShowName] = useState(false)
  const [busy, setBusy] = useState(false)

  async function renderCard() {
    if (!cardRef.current) throw new Error("share_card_unavailable")
    const dataUrl = await toPng(cardRef.current, {
      cacheBust: true,
      pixelRatio: 3.375,
      backgroundColor: "#090a0c",
    })
    const response = await fetch(dataUrl)
    return { dataUrl, blob: await response.blob() }
  }

  async function share() {
    setBusy(true)
    try {
      const { dataUrl, blob } = await renderCard()
      captureProductEvent("share_card_created", { kind, format })
      const file = new File([blob], `kryvio-${kind}-${format}.png`, { type: "image/png" })
      const url = `${process.env.NEXT_PUBLIC_APP_URL || window.location.origin}/demo?utm_source=share_card&utm_medium=organic&utm_campaign=${kind}`
      if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
        await navigator.share({ title: "Kryvio", text: `${title} · Kryvio`, url, files: [file] })
        captureProductEvent("share_card_shared", { kind, format, method: "web_share" })
      } else {
        downloadDataUrl(dataUrl, `kryvio-${kind}-${format}.png`)
        captureProductEvent("share_card_shared", { kind, format, method: "download_fallback" })
      }
    } finally {
      setBusy(false)
    }
  }

  async function download() {
    setBusy(true)
    try {
      const { dataUrl } = await renderCard()
      downloadDataUrl(dataUrl, `kryvio-${kind}-${format}.png`)
      captureProductEvent("share_card_created", { kind, format })
      captureProductEvent("share_card_shared", { kind, format, method: "download" })
    } finally {
      setBusy(false)
    }
  }

  return <BottomSheet open={open} title={c.title} onClose={onClose}>
    <div className="grid grid-cols-2 gap-2 rounded-lg bg-[#0b0c0e] p-1"><button type="button" onClick={() => setFormat("story")} className={`h-10 rounded-lg text-xs font-semibold ${format === "story" ? "bg-[#d8d4cb] text-black" : "text-white/45"}`}>{c.story} 9:16</button><button type="button" onClick={() => setFormat("square")} className={`h-10 rounded-lg text-xs font-semibold ${format === "square" ? "bg-[#d8d4cb] text-black" : "text-white/45"}`}>{c.square} 1:1</button></div>
    <div className="mt-4 max-h-[52vh] overflow-y-auto rounded-lg border border-white/[0.09] bg-black p-3 mobile-scroll">
      <div className="mx-auto origin-top" style={{ width: 320 }}>
        <div ref={cardRef} className="flex w-[320px] flex-col overflow-hidden bg-[#090a0c] p-7 text-white" style={{ height: format === "story" ? 568.888 : 320 }}>
          <div className="flex items-center justify-between"><Logo compact /><span className="metric-number text-[9px] uppercase text-white/30">Kryvio OS</span></div>
          <div className={format === "story" ? "mt-20" : "mt-9"}>{showName && firstName && <p className="text-[10px] font-semibold uppercase text-white/32">{firstName}</p>}<p className="text-[10px] font-semibold uppercase text-white/32">{subtitle}</p><h2 className={`mt-3 font-semibold leading-[1.04] ${format === "story" ? "text-[34px]" : "text-[27px]"}`}>{title}</h2></div>
          <div className={`mt-auto grid ${metrics.length > 3 ? "grid-cols-2" : "grid-cols-3"} border-y border-white/[0.1]`}>{metrics.map((metric, index) => <div key={metric.label} className={`py-4 ${index > 0 ? "border-l border-white/[0.08] pl-3" : "pr-3"}`}><p className="text-[8px] font-semibold uppercase text-white/28">{metric.label}</p><p className="metric-number mt-2 text-[17px] font-medium">{metric.private && !showExact ? metric.privateSummary || "Strong" : metric.value}</p></div>)}</div>
          <div className="mt-5 flex items-center justify-between text-[8px] font-medium text-white/28"><span>{c.signature}</span><LockKeyhole className="h-3 w-3" /></div>
        </div>
      </div>
    </div>
    <div className="mt-4 grid gap-2 sm:grid-cols-2"><label className="flex items-center gap-3 rounded-lg border border-white/[0.09] bg-[#101113] px-3 py-3 text-xs font-medium text-white/58"><input type="checkbox" checked={showExact} onChange={(event) => setShowExact(event.target.checked)} className="h-4 w-4 accent-[#d8d4cb]" />{c.exact}</label><label className="flex items-center gap-3 rounded-lg border border-white/[0.09] bg-[#101113] px-3 py-3 text-xs font-medium text-white/58"><input type="checkbox" checked={showName} onChange={(event) => setShowName(event.target.checked)} className="h-4 w-4 accent-[#d8d4cb]" />{c.name}</label></div>
    <p className="mt-3 flex items-center gap-2 text-xs font-medium text-white/34"><LockKeyhole className="h-4 w-4" />{c.private}</p>
    <div className="mt-4 grid grid-cols-2 gap-2"><Button variant="secondary" onClick={download} disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}{c.download}</Button><Button onClick={share} disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Share2 className="h-4 w-4" />}{c.share}</Button></div>
  </BottomSheet>
}

function downloadDataUrl(dataUrl: string, filename: string) {
  const anchor = document.createElement("a")
  anchor.href = dataUrl
  anchor.download = filename
  anchor.click()
}
