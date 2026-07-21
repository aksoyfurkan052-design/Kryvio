"use client"

import Link from "next/link"
import type { ReactNode } from "react"
import { Check, ShieldCheck } from "lucide-react"
import { Logo } from "@/components/ui/Logo"
import { localeNames, locales } from "@/lib/i18n"
import { authCopy } from "@/lib/authCopy"
import type { Locale } from "@/lib/types"

export function AuthFrame({
  locale,
  onLocaleChange,
  eyebrow,
  title,
  body,
  children,
}: {
  locale: Locale
  onLocaleChange: (locale: Locale) => void
  eyebrow?: string
  title: string
  body: string
  children: ReactNode
}) {
  const c = authCopy(locale)
  const trust = {
    de: ["Eine Sitzung. Ein klarer Einstieg.", "Keine ungefilterten Providerfehler.", "AI-Aktionen bleiben unter deiner Kontrolle."],
    en: ["One session. One clear entry.", "No unfiltered provider errors.", "AI actions remain under your control."],
    tr: ["Tek oturum. Tek net giriş.", "Filtrelenmemiş sağlayıcı hatası yok.", "AI eylemleri senin kontrolünde kalır."],
  }[locale]

  return (
    <main className="min-h-dvh overflow-y-auto bg-[#08090b] text-white">
      <div className="mx-auto grid min-h-dvh w-full max-w-[1440px] lg:grid-cols-[minmax(0,1fr)_minmax(430px,560px)]">
        <aside className="relative hidden border-r border-white/[0.08] px-10 py-10 lg:flex lg:flex-col lg:justify-between xl:px-16 xl:py-14">
          <Link href="/" aria-label="Kryvio Home"><Logo /></Link>
          <div className="max-w-xl py-16">
            <p className="premium-kicker">Kryvio</p>
            <h2 className="mt-5 text-5xl font-semibold leading-[1.02] xl:text-6xl">One daily decision.<br />Nothing in the way.</h2>
            <div className="mt-10 border-y border-white/[0.09]">
              {trust.map((item) => (
                <div key={item} className="flex items-center gap-4 border-b border-white/[0.08] py-5 last:border-b-0">
                  <Check className="h-4 w-4 text-[#75d39b]" />
                  <span className="text-sm font-medium text-white/56">{item}</span>
                </div>
              ))}
            </div>
          </div>
          <p className="flex items-center gap-2 text-xs font-medium text-white/32"><ShieldCheck className="h-4 w-4" />{c.secureNote}</p>
        </aside>

        <section className="flex min-h-dvh flex-col px-5 pb-10 pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-10 sm:pb-14 lg:px-12 lg:py-10 xl:px-16">
          <div className="flex items-center justify-between gap-4 lg:justify-end">
            <Link href="/" aria-label="Kryvio Home" className="lg:hidden"><Logo compact /></Link>
            <select
              aria-label={c.language}
              value={locale}
              onChange={(event) => onLocaleChange(event.target.value as Locale)}
              className="h-10 rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-sm font-medium text-white/58 outline-none focus:border-white/30"
            >
              {locales.map((item) => <option key={item} value={item}>{localeNames[item]}</option>)}
            </select>
          </div>

          <div className="my-auto w-full py-10 sm:py-14 lg:py-12">
            <div className="mx-auto w-full max-w-[430px]">
              <p className="premium-kicker">{eyebrow || c.brand}</p>
              <h1 className="mt-4 text-4xl font-semibold leading-[1.05] sm:text-5xl">{title}</h1>
              <p className="mt-4 text-sm font-medium leading-6 text-white/48">{body}</p>
              <div className="mt-8">{children}</div>
            </div>
          </div>

          <p className="mx-auto flex max-w-[430px] items-center gap-2 text-xs font-medium leading-5 text-white/30 lg:hidden"><ShieldCheck className="h-4 w-4 shrink-0" />{c.secureNote}</p>
        </section>
      </div>
    </main>
  )
}
