"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowLeft, ArrowUpRight, LockKeyhole } from "lucide-react"
import {
  buildLegalDocument,
  type LegalDocumentKind,
  type LegalProviderDetails,
} from "@kryvio/core"
import { Logo } from "@/components/ui/Logo"
import { localeNames, locales } from "@/lib/i18n"
import { persistLocale, readStoredLocale } from "@/lib/localePreference"
import type { Locale } from "@/lib/types"

const chrome = {
  de: { back: "Zur App", kicker: "Rechtliches · Offline-Inhalt", language: "Sprache", published: "Veröffentlicht", actions: "Direkte Aktionen" },
  en: { back: "Back to app", kicker: "Legal · Offline content", language: "Language", published: "Published", actions: "Direct actions" },
  tr: { back: "Uygulamaya dön", kicker: "Yasal · Çevrimdışı içerik", language: "Dil", published: "Yayımlandı", actions: "Doğrudan işlemler" },
} as const

export function LegalPage({
  kind,
  provider,
  activeProcessors,
}: {
  kind: LegalDocumentKind
  provider?: LegalProviderDetails
  activeProcessors?: string[]
}) {
  const [locale, setLocale] = useState<Locale>("en")
  useEffect(() => {
    const stored = readStoredLocale()
    setLocale(stored)
    persistLocale(stored)
  }, [])

  function updateLocale(next: Locale) {
    setLocale(next)
    persistLocale(next)
  }

  const page = buildLegalDocument(kind, locale, provider, { activeProcessors })
  const ui = chrome[locale]
  const [review, ...sections] = page.sections

  return <main lang={locale} className="min-h-screen bg-[var(--color-background-base)] px-4 py-6 text-[var(--color-text-primary)] sm:py-10">
    <div className="mx-auto max-w-3xl">
      <nav className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border-subtle)] pb-5">
        <Logo />
        <div className="flex items-center gap-2">
          <select aria-label={ui.language} value={locale} onChange={(event) => updateLocale(event.target.value as Locale)} className="h-12 rounded-[var(--radius-control)] border border-[var(--color-border-standard)] bg-[var(--color-surface-primary)] px-3 text-xs font-bold text-[var(--color-text-secondary)] outline-none focus:border-[var(--color-border-focus)]">
            {locales.map((item) => <option key={item} value={item}>{localeNames[item]}</option>)}
          </select>
          <Link href="/" className="inline-flex h-12 items-center gap-2 rounded-[var(--radius-control)] border border-[var(--color-border-standard)] bg-[var(--color-surface-primary)] px-3 text-xs font-bold text-[var(--color-text-secondary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-border-focus)]"><ArrowLeft aria-hidden="true" className="h-4 w-4" />{ui.back}</Link>
        </div>
      </nav>

      <header className="border-b border-[var(--color-border-subtle)] py-10 sm:py-14">
        <p className="text-[0.68rem] font-bold uppercase text-[var(--color-text-tertiary)]">{ui.kicker}</p>
        <h1 className="mt-4 max-w-full text-[1.85rem] font-bold leading-[1.12] [hyphens:auto] [overflow-wrap:anywhere] sm:text-[2.5rem]">{page.title}</h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--color-text-secondary)]">{page.description}</p>
        <p className="mt-4 text-xs tabular-nums text-[var(--color-text-tertiary)]">{ui.published}: {page.publishedAt} · {page.version}</p>
      </header>

      <div>{sections.map((section) => <section key={section.title} className="border-b border-[var(--color-border-subtle)] py-7"><h2 className="text-xl font-bold">{section.title}</h2><ul className="mt-4 grid gap-3 pl-5 text-sm leading-7 text-[var(--color-text-secondary)]">{section.items.map((item) => <li key={item}>{item}</li>)}</ul></section>)}</div>

      {page.actions?.length ? <nav aria-label={ui.actions} className="mt-7 flex flex-wrap gap-3">{page.actions.filter((action) => safeLegalHref(action.href)).map((action) => <a key={action.href} href={action.href} className="inline-flex min-h-12 items-center gap-2 rounded-[var(--radius-control)] bg-[var(--color-text-primary)] px-4 text-sm font-bold text-[var(--color-text-inverse)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-border-focus)]">{action.label}<ArrowUpRight aria-hidden="true" className="h-4 w-4" /></a>)}</nav> : null}

      <aside className="mt-7 flex items-start gap-3 rounded-[var(--radius-card)] border border-[var(--color-border-standard)] bg-[var(--color-surface-primary)] p-4 text-xs leading-6 text-[var(--color-text-secondary)]"><LockKeyhole aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-status-warning)]" /><span><strong className="block text-[var(--color-text-primary)]">{review?.title}</strong>{review?.items.join(" · ")}</span></aside>
    </div>
  </main>
}

function safeLegalHref(href: string) {
  return href.startsWith("mailto:") || href.startsWith("/")
}
