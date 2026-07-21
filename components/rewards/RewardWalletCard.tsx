"use client"

import { Gift, ScanLine, Sparkles, Trophy } from "lucide-react"
import { Card } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { useFitCore } from "@/components/providers/FitCoreProvider"
import { challengeStatus, rewardText } from "@/lib/rewards"
import { t } from "@/lib/i18n"

export function RewardWalletCard({ compact = false }: { compact?: boolean }) {
  const { state } = useFitCore()
  const locale = state.settings.locale
  const wallet = state.rewardWallet
  if (compact) return <Card className="mobile-card p-4"><div className="flex items-center justify-between gap-3"><div className="flex items-center gap-2"><Gift className="h-4 w-4 text-core-cyan" /><p className="text-sm font-black">{t(locale, "quietWallet")}</p></div><a href="/community" className="text-xs font-bold text-core-cyan">{t(locale, "challenges")}</a></div><div className="mt-4 flex items-center justify-between gap-3 text-center"><CompactValue label="Barcode" value={wallet.barcodeScanCredits} /><CompactValue label="AI Scan" value={wallet.aiScanCredits} /><CompactValue label={t(locale, "streak")} value={wallet.streakDays} /></div></Card>
  return (
    <Card className={compact ? "p-3" : "mobile-card p-4"} glow="cyan">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Gift className="h-5 w-5 text-core-cyan" />
          <p className="font-black">{t(locale, "quietWallet")}</p>
        </div>
        <a href="/community" className="text-xs font-black text-core-cyan">{t(locale, "challenges")}</a>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <Mini icon={ScanLine} label="Barcode" value={wallet.barcodeScanCredits} />
        <Mini icon={Sparkles} label="KI Scan" value={wallet.aiScanCredits} />
        <Mini icon={Trophy} label={t(locale, "streak")} value={wallet.streakDays} />
      </div>
    </Card>
  )
}

export function ChallengeList({ limit }: { limit?: number }) {
  const { state, dispatch } = useFitCore()
  const locale = state.settings.locale
  const items = limit ? state.challenges.slice(0, limit) : state.challenges
  return <div className="grid gap-3">{items.map((challenge) => {
    const status = challengeStatus(challenge)
    return <div key={challenge.id} className="rounded-lg border border-white/10 bg-white/[0.035] p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-black">{challenge.title}</p>
          <p className="mt-1 text-xs text-white/40">{challenge.goal}</p>
        </div>
        <span className="rounded-full bg-white/10 px-3 py-1 text-[0.65rem] font-bold text-white/55">{rewardText(challenge)}</span>
      </div>
      <div className="mt-3 h-2 rounded-full bg-white/10"><div className="h-full rounded-full bg-white/70" style={{ width: `${status.percent}%` }} /></div>
      <div className="mt-3 flex items-center justify-between gap-3 text-xs font-bold text-white/45"><span>{status.progress} / {status.target}</span>{status.complete && !status.claimed ? <Button size="sm" onClick={() => dispatch({ type: "claimChallenge", id: challenge.id })}>{t(locale, "claim")}</Button> : <span>{status.claimed ? t(locale, "claimed") : t(locale, "active")}</span>}</div>
    </div>
  })}</div>
}

function Mini({ icon: Icon, label, value }: { icon: any; label: string; value: number }) {
  return <div className="rounded-lg border border-white/10 bg-black/20 p-3"><Icon className="mx-auto h-4 w-4 text-core-cyan" /><p className="mt-2 text-xl font-black">{value}</p><p className="text-[0.65rem] font-bold text-white/35">{label}</p></div>
}
function CompactValue({ label, value }: { label: string; value: number }) { return <div><p className="text-xl font-black">{value}</p><p className="text-[0.62rem] font-bold text-white/35">{label}</p></div> }
