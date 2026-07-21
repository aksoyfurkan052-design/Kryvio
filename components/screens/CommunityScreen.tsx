"use client"

import { FormEvent, useState } from "react"
import { Plus, Users } from "lucide-react"
import { AppShell } from "@/components/layout/AppShell"
import { Button } from "@/components/ui/Button"
import { Card } from "@/components/ui/Card"
import { Input } from "@/components/ui/Input"
import { useFitCore } from "@/components/providers/FitCoreProvider"
import { number } from "@/lib/utils"
import { ChallengeList } from "@/components/rewards/RewardWalletCard"
import { t } from "@/lib/i18n"

const preview = ["Yusuf · Bench PR +5kg", "Amir · 7x", "Samir · 12,000"]

export function CommunityScreen() {
  const { state, dispatch } = useFitCore()
  const locale = state.settings.locale
  const [name, setName] = useState("")
  function submit(e: FormEvent) { e.preventDefault(); if (!name.trim()) return; dispatch({ type: "addFriend", name }); setName("") }
  return <AppShell title={t(locale, "community")}><div className="mobile-page mx-auto max-w-4xl space-y-4">
    <Card className="mobile-card p-5" glow="cyan"><div className="flex items-start gap-3"><Users className="h-8 w-8 text-core-cyan" /><div><p className="premium-kicker">{t(locale, "friends")}</p><h1 className="mt-2 text-4xl font-black">{t(locale, "communityHero")}</h1></div></div><form onSubmit={submit} className="mt-5 grid grid-cols-[1fr_auto] gap-2"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t(locale, "name")} /><Button><Plus className="h-4 w-4" />{t(locale, "addFriend")}</Button></form></Card>
    <section className="grid gap-3">{state.friends.length ? state.friends.map((friend) => <Card key={friend.id} className="mobile-card p-4"><p className="font-black">{friend.name}</p><p className="mt-1 text-sm text-white/40">{t(locale, "level")} {friend.level} · {friend.streak}x · {number(friend.steps)} {t(locale, "steps")}</p></Card>) : <Card className="mobile-card p-4"><p className="font-black">{t(locale, "noFriends")}</p><div className="mt-3 space-y-2">{preview.map((item) => <p key={item} className="rounded-lg border border-white/10 bg-white/[0.035] p-3 text-sm font-bold text-white/55">{item}</p>)}</div><p className="mt-3 text-xs text-white/35">{t(locale, "exampleUpdates")}</p></Card>}</section>
    <Card className="mobile-card p-5"><div className="flex items-center justify-between gap-3"><p className="font-black">{t(locale, "challenges")}</p><p className="text-xs font-bold text-white/35">{t(locale, "challengesBody")}</p></div><div className="mt-4"><ChallengeList /></div></Card>
  </div></AppShell>
}
