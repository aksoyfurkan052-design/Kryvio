"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { ArrowRight, BatteryCharging, BrainCircuit, ChevronRight, Dumbbell, LockKeyhole, Menu, Moon, ShieldCheck, Sparkles, Utensils, X } from "lucide-react"
import { Logo } from "@/components/ui/Logo"
import { captureProductEvent } from "@/lib/analytics"
import { localeNames, locales } from "@/lib/i18n"
import { persistLocale, readStoredLocale } from "@/lib/localePreference"
import type { PublicReleaseMode } from "@/lib/publicRelease"
import type { Locale } from "@/lib/types"

type LandingMode = "setup" | "loading" | "auth"

const copy = {
  de: {
    nav: { product: "Entscheidung", method: "System", trust: "Vertrauen", login: "Anmelden", access: "Einladung einlösen", menu: "Menü", close: "Schließen" },
    hero: { eyebrow: "Invite-only Performance System", title: "Kryvio", body: "Aus Training, Ernährung und Recovery wird eine klare Entscheidung für heute. Erklärt, kontrolliert und direkt ausführbar.", demo: "60-Sekunden-Demo", account: "Einladung einlösen", note: "Closed Beta für fünf Ultra-Tester. Keine Kreditkarte." },
    scene: { label: "Morning Briefing", example: "Beispiel", signalLabel: "Signale", ready: "Readiness prüfen", checked: "Tagesentscheidung", score: "82", scoreLabel: "bereit", action: "Kontrolliert trainieren", reason: "Schlaf stabil, Erholung gut, Belastung kontrollierbar.", route: "Push Strength öffnen", confidence: "Hohe Confidence", changed: "+6 zum Vortag", signals: ["7,8 h Schlaf", "4/5 Energie", "2/5 Stress", "1/5 Muskelkater"] },
    proof: { kicker: "Ein System. Eine Entscheidung.", title: "Weniger messen. Besser handeln." },
    moments: [
      { title: "30 Sekunden statt Datenchaos", body: "Ein kurzer Check-in macht aus Schlaf, Energie, Stress und Muskelkater eine verständliche Tagesentscheidung." },
      { title: "AI mit Bestätigung", body: "Food Scan und Coach schlagen vor. Du prüfst jede Änderung, bevor Kryvio etwas speichert." },
      { title: "Training ohne Ablenkung", body: "Satzmodus, RPE, Timer und Progression bleiben fokussiert auf die nächste sinnvolle Aktion." },
    ],
    trust: { kicker: "Private by design", title: "Deine Daten sind kein Werbeprodukt.", body: "Kryvio markiert Schätzungen, protokolliert bestätigte Aktionen und sendet keine Gesundheitswerte, Fotos oder Coach-Texte an Analytics.", points: ["Keine ungefragten Planänderungen", "Keine öffentlichen Gesundheitsprofile", "Keine erfundenen Geräteverbindungen"] },
    ultra: { kicker: "Invite-only Closed Beta", title: "Fünf Tester. Der vollständige Kryvio Loop.", body: "Eingeladene Tester erhalten Ultra ohne Zahlungsdaten. Kaufen bleibt bis nach Feedback und vollständiger rechtlicher Prüfung deaktiviert.", cta: "Einladung einlösen" },
    footer: "Kryvio ist ein Coaching- und Planungstool, kein medizinisches Produkt.", rights: "Alle Rechte vorbehalten.", privacy: "Datenschutz", terms: "AGB", imprint: "Impressum", support: "Support", healthAi: "Gesundheit & AI", language: "Sprache",
    release: {
      closed_beta: { eyebrow: "Invite-only Performance System", access: "Einladung einlösen", note: "Closed Beta für fünf Ultra-Tester. Keine Kreditkarte.", kicker: "Invite-only Closed Beta", title: "Fünf Tester. Der vollständige Kryvio Loop.", body: "Eingeladene Tester erhalten Ultra ohne Zahlungsdaten. Kaufen bleibt bis nach Feedback und vollständiger rechtlicher Prüfung deaktiviert.", cta: "Einladung einlösen" },
      public_beta: { eyebrow: "Kryvio Public Beta", access: "Konto erstellen", note: "Für Erwachsene ab 18 Jahren. Keine Kreditkarte erforderlich.", kicker: "Public Beta", title: "Erfassen, verstehen und mit einem klaren nächsten Schritt handeln.", body: "Free deckt den grundlegenden Tageskreislauf ab. Käufe bleiben bis zur gesonderten Billing- und Rechtsfreigabe deaktiviert.", cta: "Konto erstellen" },
      paid: { eyebrow: "Personal Performance System", access: "Konto erstellen", note: "Für Erwachsene ab 18 Jahren. Tarife und lokalisierte Preise erscheinen nach der Anmeldung.", kicker: "Free, Pro und Ultra", title: "Tracking, Planung und adaptive Vorbereitung in einem System.", body: "Free bildet den Einstieg. Pro ist das vollständige Tracking- und Planungsprodukt. Ultra bereitet vor, passt an und erklärt deinen Tag.", cta: "Konto erstellen" },
    },
  },
  en: {
    nav: { product: "Decision", method: "System", trust: "Trust", login: "Sign in", access: "Redeem invite", menu: "Menu", close: "Close" },
    hero: { eyebrow: "Invite-only Performance System", title: "Kryvio", body: "Training, nutrition, and recovery become one clear decision for today. Explained, controlled, and ready to act on.", demo: "60-second demo", account: "Redeem invite", note: "Closed beta for five Ultra testers. No credit card." },
    scene: { label: "Morning Briefing", example: "Example", signalLabel: "Signals", ready: "Check readiness", checked: "Daily decision", score: "82", scoreLabel: "ready", action: "Train controlled", reason: "Sleep is stable, recovery is good, and load is manageable.", route: "Open Push Strength", confidence: "High confidence", changed: "+6 from yesterday", signals: ["7.8 h sleep", "4/5 energy", "2/5 stress", "1/5 soreness"] },
    proof: { kicker: "One system. One decision.", title: "Measure less. Act better." },
    moments: [
      { title: "30 seconds, not data noise", body: "A short check-in turns sleep, energy, stress, and soreness into an understandable daily decision." },
      { title: "AI with confirmation", body: "Food Scan and Coach propose. You review every change before Kryvio saves anything." },
      { title: "Training without distraction", body: "Set mode, RPE, timers, and progression stay focused on the next useful action." },
    ],
    trust: { kicker: "Private by design", title: "Your data is not an advertising product.", body: "Kryvio labels estimates, logs confirmed actions, and never sends health values, photos, or coach messages to analytics.", points: ["No silent plan changes", "No public health profiles", "No invented device connections"] },
    ultra: { kicker: "Invite-only Closed Beta", title: "Five testers. The complete Kryvio loop.", body: "Invited testers receive Ultra without payment details. Purchasing stays disabled until feedback and legal review are complete.", cta: "Redeem invite" },
    footer: "Kryvio is a coaching and planning tool, not a medical product.", rights: "All rights reserved.", privacy: "Privacy", terms: "Terms", imprint: "Imprint", support: "Support", healthAi: "Health & AI", language: "Language",
    release: {
      closed_beta: { eyebrow: "Invite-only Performance System", access: "Redeem invite", note: "Closed beta for five Ultra testers. No credit card.", kicker: "Invite-only Closed Beta", title: "Five testers. The complete Kryvio loop.", body: "Invited testers receive Ultra without payment details. Purchasing stays disabled until feedback and legal review are complete.", cta: "Redeem invite" },
      public_beta: { eyebrow: "Kryvio Public Beta", access: "Create account", note: "For adults aged 18 and over. No credit card required.", kicker: "Public Beta", title: "Capture, understand, and act on one clear next step.", body: "Free covers the basic daily loop. Purchasing remains disabled until billing and legal approval are completed separately.", cta: "Create account" },
      paid: { eyebrow: "Personal Performance System", access: "Create account", note: "For adults aged 18 and over. Plans and localized prices appear after sign-in.", kicker: "Free, Pro, and Ultra", title: "Tracking, planning, and adaptive preparation in one system.", body: "Free is the starting point. Pro is the complete tracking and planning product. Ultra prepares, adapts, and explains your day.", cta: "Create account" },
    },
  },
  tr: {
    nav: { product: "Karar", method: "Sistem", trust: "Güven", login: "Giriş yap", access: "Daveti kullan", menu: "Menü", close: "Kapat" },
    hero: { eyebrow: "Davetli Performans Sistemi", title: "Kryvio", body: "Antrenman, beslenme ve toparlanma bugün için tek net karara dönüşür. Açıklanmış, kontrollü ve uygulanabilir.", demo: "60 saniyelik demo", account: "Daveti kullan", note: "Beş Ultra test kullanıcısı için kapalı beta. Kredi kartı yok." },
    scene: { label: "Sabah Brifingi", example: "Örnek", signalLabel: "Sinyaller", ready: "Hazırlığı kontrol et", checked: "Günlük karar", score: "82", scoreLabel: "hazır", action: "Kontrollü antrenman", reason: "Uyku dengeli, toparlanma iyi ve yük yönetilebilir.", route: "Push Strength'i aç", confidence: "Yüksek güven", changed: "Düne göre +6", signals: ["7,8 sa uyku", "4/5 enerji", "2/5 stres", "1/5 kas ağrısı"] },
    proof: { kicker: "Tek sistem. Tek karar.", title: "Daha az ölç. Daha iyi hareket et." },
    moments: [
      { title: "Veri karmaşası yerine 30 saniye", body: "Kısa bir check-in; uyku, enerji, stres ve kas ağrısını anlaşılır bir günlük karara dönüştürür." },
      { title: "Onaylı AI", body: "Food Scan ve Coach önerir. Kryvio kaydetmeden önce her değişikliği sen incelersin." },
      { title: "Dikkat dağıtmayan antrenman", body: "Set modu, RPE, sayaç ve ilerleme yalnızca sıradaki anlamlı adıma odaklanır." },
    ],
    trust: { kicker: "Gizlilik odaklı", title: "Verilerin bir reklam ürünü değildir.", body: "Kryvio tahminleri işaretler, onaylanan eylemleri kaydeder ve sağlık verilerini, fotoğrafları veya koç mesajlarını analitiğe göndermez.", points: ["Sessiz plan değişikliği yok", "Herkese açık sağlık profili yok", "Uydurma cihaz bağlantısı yok"] },
    ultra: { kicker: "Davetli Kapalı Beta", title: "Beş test kullanıcısı. Eksiksiz Kryvio döngüsü.", body: "Davet edilen test kullanıcıları ödeme bilgisi olmadan Ultra alır. Satın alma, geri bildirim ve yasal inceleme tamamlanana kadar kapalıdır.", cta: "Daveti kullan" },
    footer: "Kryvio bir koçluk ve planlama aracıdır, tıbbi ürün değildir.", rights: "Tüm hakları saklıdır.", privacy: "Gizlilik", terms: "Koşullar", imprint: "Künye", support: "Destek", healthAi: "Sağlık ve AI", language: "Dil",
    release: {
      closed_beta: { eyebrow: "Davetli Performans Sistemi", access: "Daveti kullan", note: "Beş Ultra test kullanıcısı için kapalı beta. Kredi kartı yok.", kicker: "Davetli Kapalı Beta", title: "Beş test kullanıcısı. Eksiksiz Kryvio döngüsü.", body: "Davet edilen test kullanıcıları ödeme bilgisi olmadan Ultra alır. Satın alma, geri bildirim ve yasal inceleme tamamlanana kadar kapalıdır.", cta: "Daveti kullan" },
      public_beta: { eyebrow: "Kryvio Açık Beta", access: "Hesap oluştur", note: "18 yaş ve üzeri yetişkinler içindir. Kredi kartı gerekmez.", kicker: "Açık Beta", title: "Kaydet, anla ve net bir sonraki adımı uygula.", body: "Free temel günlük döngüyü kapsar. Satın alma, ödeme ve yasal onay ayrı olarak tamamlanana kadar kapalı kalır.", cta: "Hesap oluştur" },
      paid: { eyebrow: "Kişisel Performans Sistemi", access: "Hesap oluştur", note: "18 yaş ve üzeri yetişkinler içindir. Planlar ve yerel fiyatlar girişten sonra gösterilir.", kicker: "Free, Pro ve Ultra", title: "Takip, planlama ve uyarlanabilir hazırlık tek sistemde.", body: "Free başlangıçtır. Pro eksiksiz takip ve planlama ürünüdür. Ultra gününü hazırlar, uyarlar ve açıklar.", cta: "Hesap oluştur" },
    },
  },
} as const

const momentIcons = [BrainCircuit, Utensils, Dumbbell]

export function LandingPage({ mode, releaseMode }: { mode: LandingMode; releaseMode: PublicReleaseMode }) {
  const [locale, setLocale] = useState<Locale>("en")
  const [menuOpen, setMenuOpen] = useState(false)
  const [decisionOpen, setDecisionOpen] = useState(false)
  const c = copy[locale]
  const release = c.release[releaseMode]
  const accessHref = mode === "setup" ? "/setup" : "/register"

  useEffect(() => {
    const stored = readStoredLocale()
    setLocale(stored)
    persistLocale(stored)
  }, [])

  function updateLocale(next: Locale) {
    setLocale(next)
    persistLocale(next)
  }

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : ""
    return () => { document.body.style.overflow = "" }
  }, [menuOpen])

  function openDecision() {
    setDecisionOpen(true)
    captureProductEvent("daily_decision_opened", { source: "landing_scene", locale })
  }

  return (
    <main className="landing-shell min-h-screen text-white">
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/[0.08] bg-[#08090b]/92 backdrop-blur-xl">
        <div className="mx-auto flex h-[70px] max-w-[1380px] items-center justify-between px-5 sm:px-8 lg:px-10">
          <Link href="#top" aria-label="Kryvio Home"><Logo /></Link>
          <nav className="hidden items-center gap-8 lg:flex" aria-label="Main navigation">
            <a href="#product" className="text-sm font-medium text-white/48 hover:text-white">{c.nav.product}</a>
            <a href="#method" className="text-sm font-medium text-white/48 hover:text-white">{c.nav.method}</a>
            <a href="#trust" className="text-sm font-medium text-white/48 hover:text-white">{c.nav.trust}</a>
          </nav>
          <div className="hidden items-center gap-2 lg:flex">
            <LanguageSelect locale={locale} onChange={updateLocale} />
            <Link href="/login" className="rounded-lg px-4 py-3 text-sm font-semibold text-white/52 hover:bg-white/[0.05] hover:text-white">{c.nav.login}</Link>
            <Link href={accessHref} className="landing-button landing-button-small">{release.access}<ArrowRight className="h-4 w-4" /></Link>
          </div>
          <button type="button" onClick={() => setMenuOpen(true)} className="grid h-11 w-11 place-items-center rounded-lg border border-white/[0.1] bg-white/[0.04] lg:hidden" aria-label={c.nav.menu}><Menu className="h-5 w-5" /></button>
        </div>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-[80] flex flex-col bg-[#08090b] p-6 lg:hidden">
          <div className="flex items-center justify-between"><Logo /><button type="button" onClick={() => setMenuOpen(false)} className="grid h-11 w-11 place-items-center rounded-lg border border-white/[0.1] bg-white/[0.04]" aria-label={c.nav.close}><X className="h-5 w-5" /></button></div>
          <nav className="mt-12 grid text-3xl font-semibold">{[["#product", c.nav.product], ["#method", c.nav.method], ["#trust", c.nav.trust]].map(([href, label]) => <a key={href} href={href} onClick={() => setMenuOpen(false)} className="border-b border-white/[0.08] py-5">{label}</a>)}</nav>
          <div className="mt-auto grid gap-3"><LanguageSelect locale={locale} onChange={updateLocale} mobile /><Link href="/login" className="landing-button landing-button-secondary">{c.nav.login}</Link><Link href={accessHref} className="landing-button">{release.access}</Link></div>
        </div>
      )}

      <section id="top" className="border-b border-white/[0.08] px-5 pb-9 pt-24 sm:px-8 sm:pb-10 lg:px-10 lg:pb-10">
        <div className="mx-auto max-w-[1380px]">
          <div className="max-w-5xl">
            <p className="text-xs font-semibold uppercase text-white/44">{release.eyebrow}</p>
            <h1 className="mt-5 text-5xl font-semibold leading-[0.96] sm:text-7xl lg:text-[5.75rem]">{c.hero.title}</h1>
            <p className="mt-6 max-w-2xl text-base font-medium leading-7 text-white/54 sm:text-lg sm:leading-8">{c.hero.body}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/demo" onClick={() => captureProductEvent("demo_started", { source: "landing_hero", locale })} className="landing-button">{c.hero.demo}<ArrowRight className="h-4 w-4" /></Link>
              <Link href={accessHref} onClick={() => captureProductEvent("signup_started", { source: "landing_hero", locale })} className="landing-button landing-button-secondary">{release.access}</Link>
            </div>
            <p className="mt-5 text-xs font-medium text-white/34">{release.note}</p>
          </div>

          <div id="product" className="mt-9 overflow-hidden rounded-lg border border-white/[0.1] bg-[#101113] sm:mt-10">
            <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] px-4 py-3 sm:px-6">
              <div className="flex items-center gap-3"><span className="h-2 w-2 rounded-full bg-[#75d39b]" /><span className="text-xs font-semibold uppercase text-white/44">{c.scene.label}</span><span className="rounded border border-white/[0.1] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-white/32">{c.scene.example}</span></div>
              <span className="metric-number text-xs text-white/28">06:42</span>
            </div>
            <div className="grid lg:grid-cols-[.78fr_1.22fr]">
              <div className="border-b border-white/[0.08] p-5 sm:p-7 lg:border-b-0 lg:border-r">
                <p className="text-xs font-semibold uppercase text-white/30">{c.scene.signalLabel}</p>
                <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-white/[0.08] bg-white/[0.08]">
                  {c.scene.signals.map((signal, index) => {
                    const Icon = [Moon, BatteryCharging, BrainCircuit, Dumbbell][index]
                    return <div key={signal} className="bg-[#0c0d0f] p-4"><Icon className="h-4 w-4 text-[#d8d4cb]" /><p className="mt-3 text-sm font-semibold text-white/68">{signal}</p></div>
                  })}
                </div>
                <button type="button" onClick={openDecision} disabled={decisionOpen} className="landing-button mt-5 w-full disabled:cursor-default disabled:opacity-60">{decisionOpen ? c.scene.checked : c.scene.ready}<ChevronRight className="h-4 w-4" /></button>
              </div>

              <div className="min-h-[290px] p-5 sm:p-7" aria-live="polite">
                <div className={`transition duration-200 ${decisionOpen ? "translate-y-0 opacity-100" : "translate-y-1 opacity-55"}`}>
                  <div className="flex items-start justify-between gap-5">
                    <div><p className="text-xs font-semibold uppercase text-white/30">{c.scene.checked}</p><h2 className="mt-3 text-3xl font-semibold sm:text-4xl">{decisionOpen ? c.scene.action : "—"}</h2></div>
                    <div className="text-right"><span className="metric-number text-5xl font-medium text-[#f4f2ed]">{decisionOpen ? c.scene.score : "--"}</span><p className="mt-1 text-xs font-semibold uppercase text-white/30">{c.scene.scoreLabel}</p></div>
                  </div>
                  <p className="mt-7 max-w-xl text-sm font-medium leading-6 text-white/48">{decisionOpen ? c.scene.reason : c.scene.ready}</p>
                  <div className="mt-7 flex flex-wrap gap-2"><span className="rounded-md border border-[#75d39b]/20 bg-[#75d39b]/[0.06] px-3 py-2 text-xs font-semibold text-[#9ee5bb]">{c.scene.confidence}</span><span className="rounded-md border border-white/[0.09] px-3 py-2 text-xs font-semibold text-white/42">{c.scene.changed}</span></div>
                  <Link href={decisionOpen ? "/register" : "#product"} className={`mt-8 flex min-h-12 items-center justify-between border-y border-white/[0.09] py-4 text-sm font-semibold ${decisionOpen ? "text-white" : "pointer-events-none text-white/24"}`}>{c.scene.route}<ArrowRight className="h-4 w-4" /></Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="method" className="px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
        <div className="mx-auto max-w-[1220px]">
          <p className="text-xs font-semibold uppercase text-white/34">{c.proof.kicker}</p>
          <h2 className="mt-5 max-w-4xl text-4xl font-semibold leading-tight sm:text-6xl">{c.proof.title}</h2>
          <div className="mt-12 border-y border-white/[0.08]">
            {c.moments.map((moment, index) => {
              const Icon = momentIcons[index]
              return <article key={moment.title} className="grid gap-5 border-b border-white/[0.08] py-8 last:border-b-0 sm:grid-cols-[64px_.75fr_1fr] sm:items-start"><div className="grid h-11 w-11 place-items-center rounded-lg border border-white/[0.1] bg-white/[0.035]"><Icon className="h-5 w-5 text-[#d8d4cb]" /></div><h3 className="text-xl font-semibold sm:text-2xl">{moment.title}</h3><p className="max-w-xl text-sm font-medium leading-6 text-white/44">{moment.body}</p></article>
            })}
          </div>
        </div>
      </section>

      <section id="trust" className="border-y border-white/[0.08] bg-[#0b0c0e] px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
        <div className="mx-auto grid max-w-[1220px] gap-12 lg:grid-cols-[1fr_.8fr] lg:items-center">
          <div><p className="text-xs font-semibold uppercase text-white/34">{c.trust.kicker}</p><h2 className="mt-5 max-w-3xl text-4xl font-semibold leading-tight sm:text-6xl">{c.trust.title}</h2><p className="mt-6 max-w-2xl text-base font-medium leading-7 text-white/46">{c.trust.body}</p></div>
          <div className="border-y border-white/[0.09]">{c.trust.points.map((point) => <div key={point} className="flex items-center gap-4 border-b border-white/[0.08] py-5 last:border-b-0"><ShieldCheck className="h-4 w-4 text-[#75d39b]" /><span className="font-medium text-white/68">{point}</span></div>)}</div>
        </div>
      </section>

      <section className="px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
        <div className="mx-auto max-w-[1220px] border-b border-white/[0.08] pb-16 text-center">
          <p className="text-xs font-semibold uppercase text-white/34">{release.kicker}</p>
          <h2 className="mx-auto mt-5 max-w-4xl text-4xl font-semibold leading-tight sm:text-6xl">{release.title}</h2>
          <p className="mx-auto mt-6 max-w-2xl text-base font-medium leading-7 text-white/46">{release.body}</p>
          <Link href="/register" className="landing-button mt-8"><Sparkles className="h-4 w-4" />{release.cta}</Link>
        </div>
      </section>

      <footer className="px-5 pb-12 sm:px-8 lg:px-10">
        <div className="mx-auto flex max-w-[1220px] flex-col gap-7 border-t border-white/[0.08] pt-8 sm:flex-row sm:items-center sm:justify-between">
          <div><Logo /><p className="mt-4 max-w-md text-xs font-medium leading-5 text-white/32">{c.footer}</p></div>
          <div className="flex flex-wrap gap-5 text-xs font-medium text-white/40"><Link href="/datenschutz"><LockKeyhole className="mr-1.5 inline h-3.5 w-3.5" />{c.privacy}</Link><Link href="/agb">{c.terms}</Link><Link href="/impressum">{c.imprint}</Link><Link href="/health-ai">{c.healthAi}</Link><Link href="/support">{c.support}</Link><span>© 2026 Kryvio. {c.rights}</span></div>
        </div>
      </footer>
    </main>
  )
}

function LanguageSelect({ locale, onChange, mobile = false }: { locale: Locale; onChange: (locale: Locale) => void; mobile?: boolean }) {
  return <select aria-label={copy[locale].language} value={locale} onChange={(event) => onChange(event.target.value as Locale)} className={`rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-sm font-medium text-white/60 outline-none focus:border-white/30 ${mobile ? "h-12 w-full" : "h-10 max-w-28"}`}>{locales.map((item) => <option value={item} key={item}>{localeNames[item]}</option>)}</select>
}
