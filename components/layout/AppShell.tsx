"use client"

import { useCallback, useEffect, useState, type ReactNode } from "react"
import { usePathname, useRouter } from "next/navigation"
import { useReducedMotion } from "framer-motion"
import { Bug, ChatCircleDots, Code, Crown, EnvelopeSimple, GearSix, Pill, Plus, RocketLaunch, Scan, SignOut, UserCircle, UsersThree, Warning, Watch, type Icon } from "@phosphor-icons/react"
import type { LegalGateState, ProductLocale } from "@kryvio/core"
import { ActionRow, BottomNavigation, DetailTopBar, IconButton, KryvioGlyph, LegalAcceptanceGate, RootTopBar, ScreenTransition, SignatureIntro, getFoundationCopy, isWebRootRoute, shouldShowRootNavigation, type KryvioGlyphName } from "@kryvio/product-ui"
import { Logo } from "@/components/ui/Logo"
import { BottomSheet } from "@/components/ui/BottomSheet"
import { ScannerOverlay } from "@/components/overlays/ScannerOverlay"
import { useFitCore } from "@/components/providers/FitCoreProvider"
import { getLevelInfo } from "@/lib/gamification"
import { cn } from "@/lib/utils"
import { t } from "@/lib/i18n"
import { sanitizeNextPath } from "@/lib/auth"
import { hasCompleteCalibration } from "@kryvio/core"

const mainNav: NavItemDef[] = [
  { titleKey: "dashboard", href: "/dashboard", glyph: "today" },
  { titleKey: "nutrition", href: "/nutrition", glyph: "nutrition" },
  { titleKey: "training", href: "/workouts", glyph: "training" },
  { titleKey: "recovery", href: "/recovery", glyph: "recovery" },
  { titleKey: "coach", href: "/ai", glyph: "coach" },
]

const toolNav: NavItemDef[] = [
  { titleKey: "scanner", href: "/barcode", icon: Scan },
  { titleKey: "devices", href: "/connect", icon: Watch },
]

const accountNav: NavItemDef[] = [
  { titleKey: "supplements", href: "/supplements", icon: Pill },
  { titleKey: "community", href: "/community", icon: UsersThree },
  { titleKey: "profile", href: "/profile", icon: UserCircle },
  { titleKey: "premium", href: "/premium", icon: Crown },
  { titleKey: "feedback", href: "/feedback", icon: ChatCircleDots },
  { titleKey: "settings", href: "/settings", icon: GearSix },
]

const creatorNav: NavItemDef[] = [
  { titleKey: "creator", href: "/launch", icon: RocketLaunch },
  { titleKey: "Debug", href: "/debug", icon: Bug },
  { titleKey: "Developer", href: "/developer", icon: Code },
]

const mobileNav = mainNav

type NavItemDef = { titleKey: string; href: string; icon?: Icon; glyph?: KryvioGlyphName }

export function AppShell({ children, title = "Kryvio", immersive = false }: { children: ReactNode; title?: string; immersive?: boolean }) {
  const pathname = usePathname()
  const router = useRouter()
  const { state, ready, authStatus, liveMode, signOut, authError, planStatus, sync, session } = useFitCore()
  const [quickAddOpen, setQuickAddOpen] = useState(false)
  const [scannerOpen, setScannerOpen] = useState(false)
  const [scannerMode, setScannerMode] = useState<"barcode" | "food">("barcode")
  const [introOpen, setIntroOpen] = useState(false)
  const [legal, setLegal] = useState<LegalGateState | null>(null)
  const [legalBusy, setLegalBusy] = useState(false)
  const [legalError, setLegalError] = useState("")
  const locale = state.settings.locale
  const info = getLevelInfo(state.user)
  const reduceMotion = useReducedMotion()
  const calibrated = hasCompleteCalibration(state.user as unknown as Record<string, unknown>)
  const foundation = getFoundationCopy(locale)
  const rootScreen = isWebRootRoute(pathname)
  const showBottomNavigation = shouldShowRootNavigation({ pathname, immersive, overlayOpen: scannerOpen })

  const completeSignatureIntro = useCallback(() => {
    window.localStorage.setItem("kryvio-signature-intro:v45", "seen")
    setIntroOpen(false)
    window.dispatchEvent(new Event("kryvio:signature-intro-closed"))
  }, [])

  useEffect(() => {
    if (!liveMode || !ready || authStatus === "loading") return
    if (authStatus === "signed_out") {
      const current = sanitizeNextPath(`${pathname}${window.location.search}`) || "/dashboard"
      router.replace(`/login?next=${encodeURIComponent(current)}`)
      return
    }
    if (state.betaAccess.mfaRequired && pathname !== "/auth/mfa") {
      router.replace("/auth/mfa")
      return
    }
    if (planStatus === "loaded" && state.betaAccess.granted && !calibrated && pathname !== "/onboarding") {
      router.replace("/onboarding")
    }
  }, [authStatus, calibrated, liveMode, pathname, planStatus, ready, router, state.betaAccess.granted, state.betaAccess.mfaRequired])

  useEffect(() => {
    if (!ready || authStatus !== "signed_in" || planStatus !== "loaded" || !state.betaAccess.granted) return
    const key = "kryvio-signature-intro:v45"
    if (window.localStorage.getItem(key) === "seen") return
    setIntroOpen(true)
    const timer = window.setTimeout(completeSignatureIntro, reduceMotion ? 1500 : 3500)
    return () => window.clearTimeout(timer)
  }, [authStatus, completeSignatureIntro, planStatus, ready, reduceMotion, state.betaAccess.granted])

  useEffect(() => {
    if (!session?.access_token || authStatus !== "signed_in" || planStatus !== "loaded" || !state.betaAccess.granted || state.betaAccess.mfaRequired) return
    const controller = new AbortController()
    setLegal(null)
    void fetch("/api/legal/acceptance", { headers: { Authorization: `Bearer ${session.access_token}` }, signal: controller.signal })
      .then(async (response) => {
        const payload = await response.json().catch(() => null)
        if (!response.ok || !payload?.legal) throw new Error(payload?.error || "legal_state_unavailable")
        setLegal(payload.legal)
        setLegalError("")
      })
      .catch((error) => { if (!controller.signal.aborted) setLegalError(error instanceof Error ? error.message : "legal_state_unavailable") })
    return () => controller.abort()
  }, [authStatus, planStatus, session?.access_token, state.betaAccess.granted, state.betaAccess.mfaRequired])

  const isCreator = state.user.developerAccess === "creator"
  if (!liveMode) return <SetupGate />
  if (!ready || authStatus === "loading") return <LoadingGate locale={locale} error={authError} />
  if (authStatus === "signed_out") return <RedirectGate />
  if (planStatus !== "loaded") return <LoadingGate locale={locale} error={authError} />
  if (state.betaAccess.mfaRequired) return <RedirectGate />
  if (!state.betaAccess.granted) return <BetaGate locale={locale} status={state.betaAccess.status} onLogout={() => void signOut()} />
  if (!legal) return <LoadingGate locale={locale} error={legalError} />
  if (legal.required) return <LegalAcceptanceGate locale={locale} state={legal} busy={legalBusy} error={legalError} onAccept={acceptLegal} />
  if (!calibrated && pathname !== "/onboarding") return <RedirectGate />

  function openScanner(mode: "barcode" | "food" = "barcode") {
    setQuickAddOpen(false)
    setScannerMode(mode)
    setScannerOpen(true)
  }

  async function acceptLegal() {
    if (!session?.access_token || legalBusy) return
    setLegalBusy(true)
    setLegalError("")
    try {
      const response = await fetch("/api/legal/acceptance", {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({ terms: true, privacy: true, wellness: true, locale }),
      })
      const payload = await response.json().catch(() => null)
      if (!response.ok || !payload?.legal) throw new Error(payload?.error || "legal_acceptance_failed")
      setLegal(payload.legal)
    } catch (error) {
      setLegalError(error instanceof Error ? error.message : "legal_acceptance_failed")
    } finally {
      setLegalBusy(false)
    }
  }

  const quick = foundation.quickAdd
  const quickItems = {
    food: { icon: <KryvioGlyph name="scan" size={25} />, ...quick.food, action: () => openScanner("food") },
    barcode: { icon: <KryvioGlyph name="barcode" size={25} />, ...quick.barcode, action: () => openScanner("barcode") },
    weight: { icon: <KryvioGlyph name="weight" size={25} />, ...quick.weight, action: () => openQuickRoute("/profile?weight=1") },
    checkin: { icon: <KryvioGlyph name="recovery" size={25} />, ...quick.checkin, action: () => openQuickRoute("/recovery?checkin=1") },
    training: { icon: <KryvioGlyph name="training" size={25} />, ...quick.training, action: () => openQuickRoute("/workouts") },
  } as const
  const quickOrder = pathname.startsWith("/nutrition")
    ? (["food", "barcode", "weight", "checkin", "training"] as const)
    : pathname.startsWith("/workouts")
      ? (["training", "checkin", "food", "barcode", "weight"] as const)
      : pathname.startsWith("/recovery")
        ? (["checkin", "weight", "training", "food", "barcode"] as const)
        : (["food", "barcode", "checkin", "weight", "training"] as const)

  function openQuickRoute(route: string) {
    setQuickAddOpen(false)
    router.push(route)
  }

  return (
    <div className="min-h-screen text-white">
      {introOpen && <SignatureIntro locale={locale} staticMode={Boolean(reduceMotion)} onDone={completeSignatureIntro} />}
      <div className="noise-layer" />
      <div className="core-grid fixed inset-0 pointer-events-none" />
      <ScannerOverlay open={scannerOpen} initialMode={scannerMode} onClose={() => setScannerOpen(false)} />

      <aside className={cn("fixed inset-y-0 left-0 z-40 hidden w-[252px] border-r border-[var(--color-border-subtle)] bg-[var(--color-background-subtle)] p-4 lg:block", immersive && "!hidden")}>
        <Logo />
        <div className="mt-8 space-y-6">
          <NavGroup label={t(locale, "mainPages")} items={mainNav} pathname={pathname} openScanner={openScanner} locale={locale} />
          <NavGroup label={t(locale, "tools")} items={toolNav} pathname={pathname} openScanner={openScanner} locale={locale} />
          <NavGroup label={t(locale, "account")} items={accountNav} pathname={pathname} openScanner={openScanner} locale={locale} />
          {isCreator && <NavGroup label={t(locale, "creator")} items={creatorNav} pathname={pathname} openScanner={openScanner} locale={locale} />}
        </div>
        <div className="absolute bottom-4 left-4 right-4 space-y-2 border-t border-white/[0.07] pt-4">
          <div className="flex items-center justify-between px-2 text-xs font-medium text-white/38">
            <span>{t(locale, "level")} {info.level}</span>
            <span>{state.user.streak}x {t(locale, "streak")}</span>
          </div>
          <button onClick={signOut} className="flex h-11 w-full items-center justify-center gap-2 rounded-lg text-xs font-semibold text-white/38 transition hover:bg-white/[0.06] hover:text-white">
            <SignOut className="h-4 w-4" weight="duotone" />{t(locale, "logout")}
          </button>
        </div>
      </aside>

      {!immersive && <div className="sticky top-0 z-30 lg:hidden">
        {rootScreen
          ? <RootTopBar
              title={title}
              quickAction={<IconButton label={foundation.actions.quickAdd} onClick={() => setQuickAddOpen(true)} className="kui-topbar-primary-action"><Plus weight="bold" /></IconButton>}
              accountAction={<a href="/profile" className="kui-icon-button" aria-label={foundation.actions.openAccount}><UserCircle weight="duotone" /></a>}
            />
          : <DetailTopBar
              title={title}
              backLabel={foundation.actions.back}
              onBack={() => router.back()}
              action={<a href="/profile" className="kui-icon-button" aria-label={foundation.actions.openAccount}><UserCircle weight="duotone" /></a>}
            />}
      </div>}

      <header className={cn("safe-top sticky top-0 z-30 hidden border-b border-[var(--color-border-subtle)] bg-[color-mix(in_srgb,var(--color-background-base)_94%,transparent)] px-8 py-3 backdrop-blur-xl lg:ml-[252px] lg:block", immersive && "!hidden")}>
        <div className="flex items-center justify-between gap-3">
          <div><p className="text-[0.68rem] font-semibold text-[var(--color-text-tertiary)]">Kryvio Intelligence</p><h1 className="text-xl font-semibold">{title}</h1></div>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <IconButton label={foundation.actions.quickAdd} onClick={() => setQuickAddOpen(true)}><Plus weight="bold" /></IconButton>
            <a href="/profile" className="kui-icon-button" aria-label={foundation.actions.openAccount}><UserCircle weight="duotone" /></a>
            <div className="hidden shrink-0 items-center gap-2 text-xs font-medium text-[var(--color-text-tertiary)] md:flex"><span className={cn("h-1.5 w-1.5 rounded-full", sync.status === "error" ? "bg-core-orange" : sync.status === "saving" ? "bg-core-gold" : "bg-core-green")} />Beta · {state.user.plan} · {sync.status === "saving" ? t(locale, "loading") : sync.status === "error" ? foundation.states.offline : t(locale, "synced")}</div>
          </div>
        </div>
      </header>

      <main className={cn("relative z-10", immersive ? "p-0" : "px-4 pt-5 lg:ml-[252px] lg:px-8 lg:pb-12 lg:pt-8", showBottomNavigation ? "pb-32" : "pb-10")}>
        <ScreenTransition transitionKey={pathname} className="mx-auto max-w-[1320px]">
          {children}
        </ScreenTransition>
      </main>

      {showBottomNavigation && <BottomNavigation
        className="mobile-app-nav lg:hidden"
        label="Kryvio"
        items={mobileNav.map((item) => ({ id: item.href, label: t(locale, item.titleKey), accessibilityLabel: t(locale, item.titleKey), href: item.href, active: isRouteActive(pathname, item.href), icon: <NavGraphic item={item} active={isRouteActive(pathname, item.href)} size={23} /> }))}
      />}

      <BottomSheet open={quickAddOpen} title={quick.title} onClose={() => setQuickAddOpen(false)}>
        <div className="divide-y divide-white/[0.08]">
          {quickOrder.map((key) => <ActionRow key={key} icon={quickItems[key].icon} title={quickItems[key].title} detail={quickItems[key].detail} onClick={quickItems[key].action} />)}
        </div>
      </BottomSheet>

    </div>
  )
}

function NavGroup({ label, items, pathname, openScanner, locale }: { label: string; items: NavItemDef[]; pathname: string; openScanner: () => void; locale: ProductLocale }) {
  return (
    <div>
      <p className="px-4 text-[0.62rem] font-semibold uppercase text-white/24">{label}</p>
      <div className="mt-2 space-y-1">
        {items.map((item) => {
          if (item.href === "/barcode") {
            return <button key={item.href} onClick={openScanner} className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-white/48 transition hover:bg-white/[0.055] hover:text-white"><NavGraphic item={item} />{t(locale, item.titleKey)}</button>
          }
          return <NavItem key={item.href} item={item} active={isRouteActive(pathname, item.href)} locale={locale} />
        })}
      </div>
    </div>
  )
}

function NavItem({ item, active, locale }: { item: NavItemDef; active: boolean; locale: ProductLocale }) {
  return <a href={item.href} aria-current={active ? "page" : undefined} className={cn("relative flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition", active ? "bg-white/[0.065] text-white" : "text-white/48 hover:bg-white/[0.045] hover:text-white")}><span className={cn("absolute inset-y-3 left-0 w-px", active ? "bg-[var(--color-accent-primary)]" : "bg-transparent")} /><NavGraphic item={item} active={active} />{t(locale, item.titleKey)}</a>
}

function isRouteActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

function NavGraphic({ item, active = false, size = 18 }: { item: NavItemDef; active?: boolean; size?: number }) {
  if (item.glyph) return <KryvioGlyph name={item.glyph} size={size} className={active ? "" : "opacity-55 grayscale"} />
  const Icon = item.icon
  return Icon ? <Icon style={{ width: size, height: size }} weight={active ? "fill" : "duotone"} /> : null
}

function SetupGate() {
  return <main className="grid min-h-screen place-items-center bg-[var(--color-background-base)] px-4 text-white"><section className="w-full max-w-xl border-y border-[var(--color-border-subtle)] py-10"><Warning className="h-7 w-7 text-[var(--color-status-warning)]" weight="duotone" /><h1 className="mt-5 text-4xl font-bold">{t("en", "setupMissing")}</h1><p className="mt-3 text-sm leading-6 text-[var(--color-text-secondary)]">{t("en", "setupMissingBody")}</p><a href="/setup" className="mt-6 inline-flex min-h-12 items-center justify-center rounded-lg bg-[var(--color-text-primary)] px-5 text-sm font-bold text-[var(--color-background-base)]">{t("en", "setupOpen")}</a></section></main>
}

function LoadingGate({ locale, error }: { locale: "de" | "en" | "tr"; error?: string }) {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), 2600)
    return () => window.clearTimeout(timer)
  }, [])

  return <main className="grid min-h-screen place-items-center bg-[var(--color-background-base)] px-4 text-white"><section className="w-full max-w-md border-y border-[var(--color-border-subtle)] py-10 text-center"><Logo compact /><div className="mx-auto mt-7 h-1 w-48 overflow-hidden rounded-full bg-[var(--color-surface-elevated)]"><div className="h-full w-2/3 animate-pulse rounded-full bg-[var(--color-accent-primary)]" /></div><p className="mt-5 text-sm font-bold text-[var(--color-text-secondary)]">{t(locale, "loading")}</p>{slow && !error && <p className="mt-2 text-xs text-[var(--color-status-warning)]">{t(locale, "loadingHint")}</p>}{error && <><p className="mt-3 text-xs leading-5 text-[var(--color-status-error)]">{t(locale, "loadingError")}</p><a href="/login" className="mt-5 inline-flex min-h-11 items-center justify-center rounded-lg border border-[var(--color-border-strong)] px-4 text-xs font-bold text-[var(--color-text-primary)]">{t(locale, "login")}</a></>}</section></main>
}

function RedirectGate() {
  return <main className="grid min-h-dvh place-items-center bg-[var(--color-background-base)] px-4 text-white"><div className="text-center"><Logo compact /><div className="mx-auto mt-6 h-1 w-28 overflow-hidden rounded-full bg-[var(--color-surface-elevated)]"><div className="h-full w-1/2 animate-pulse rounded-full bg-[var(--color-text-primary)]" /></div></div></main>
}

const betaGateCopy = {
  de: { kicker: "Invite-only Closed Beta", title: "Dieser Account ist noch nicht eingeladen.", body: "Kryvio V36 ist auf fünf Ultra-Tester begrenzt. Der Zugriff wird serverseitig über deine bestätigte E-Mail geprüft.", support: "Support kontaktieren", logout: "Anderes Konto verwenden", expired: "Deine Einladung ist abgelaufen." },
  en: { kicker: "Invite-only Closed Beta", title: "This account has not been invited yet.", body: "Kryvio V36 is limited to five Ultra testers. Access is checked server-side against your confirmed email.", support: "Contact support", logout: "Use another account", expired: "Your invitation has expired." },
  tr: { kicker: "Davetli Kapalı Beta", title: "Bu hesap henüz davet edilmedi.", body: "Kryvio V36 beş Ultra test kullanıcısıyla sınırlıdır. Erişim, doğrulanmış e-postan üzerinden sunucuda kontrol edilir.", support: "Destekle iletişim", logout: "Başka hesap kullan", expired: "Davetinin süresi doldu." },
} as const

function BetaGate({ locale, status, onLogout }: { locale: "de" | "en" | "tr"; status: string; onLogout: () => void }) {
  const copy = betaGateCopy[locale]
  return <main className="grid min-h-dvh place-items-center bg-[#08090b] px-4 py-8 text-white"><div className="noise-layer" /><section className="relative z-10 w-full max-w-xl border-y border-white/[0.1] py-10"><Logo /><p className="mt-10 text-[0.68rem] font-semibold uppercase text-[#d8d4cb]">{copy.kicker}</p><h1 className="mt-4 max-w-lg text-4xl font-semibold leading-tight">{status === "expired" ? copy.expired : copy.title}</h1><p className="mt-4 max-w-lg text-sm leading-7 text-white/48">{copy.body}</p><div className="mt-8 flex flex-col gap-3 sm:flex-row"><a className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#f4f2ed] px-5 text-sm font-semibold text-[#090a0c]" href="mailto:support@kryvio.app"><EnvelopeSimple className="h-4 w-4" weight="duotone" />{copy.support}</a><button className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-white/[0.12] px-5 text-sm font-semibold text-white/65" type="button" onClick={onLogout}><SignOut className="h-4 w-4" weight="duotone" />{copy.logout}</button></div></section></main>
}
