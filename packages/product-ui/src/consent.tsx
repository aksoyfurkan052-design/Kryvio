"use client"

import { useState, type ReactNode } from "react"
import { Check, FileText, HeartPulse, ShieldCheck, Watch } from "lucide-react"
import type { LegalGateState, ProductLocale } from "@kryvio/core"

const legalCopy = {
  de: {
    eyebrow: "Vor dem Start",
    title: "Klarheit, bevor Kryvio personalisiert.",
    body: "Die drei Bestätigungen sind versioniert. Die optionale Einwilligung für Health- und Wearable-Daten folgt separat und bleibt widerrufbar.",
    terms: "Ich akzeptiere die Nutzungsbedingungen (AGB).",
    privacy: "Ich habe die Datenschutzhinweise gelesen.",
    wellness: "Ich bestätige, dass Kryvio ausschließlich Wellness- und Fitnesszwecken dient und keine medizinische, therapeutische oder fachliche Beratung ersetzt.",
    open: "Lesen",
    action: "Bestätigen und fortfahren",
    error: "Die Bestätigung konnte nicht gespeichert werden. Bitte erneut versuchen.",
    progress: (count: number) => `${count}/3 bestätigt`,
  },
  en: {
    eyebrow: "Before you start",
    title: "Clarity before Kryvio personalizes.",
    body: "These three acknowledgements are versioned. Optional consent for health and wearable data follows separately and remains withdrawable.",
    terms: "I accept the Terms of Use.",
    privacy: "I have read the Privacy Notice.",
    wellness: "I confirm that Kryvio is exclusively for wellness and fitness purposes and does not replace medical, therapeutic, or professional advice.",
    open: "Read",
    action: "Confirm and continue",
    error: "Your acceptance could not be saved. Please try again.",
    progress: (count: number) => `${count}/3 confirmed`,
  },
  tr: {
    eyebrow: "Başlamadan önce",
    title: "Kryvio kişiselleştirmeden önce netlik.",
    body: "Bu üç onay sürümlenir. Sağlık ve giyilebilir cihaz verileri için isteğe bağlı rıza ayrıca alınır ve geri çekilebilir.",
    terms: "Kullanım Koşulları'nı kabul ediyorum.",
    privacy: "Gizlilik Bildirimi'ni okudum.",
    wellness: "Kryvio'nun yalnızca wellness ve fitness amaçlı olduğunu ve tıbbi, terapötik veya profesyonel danışmanlığın yerini almadığını onaylıyorum.",
    open: "Oku",
    action: "Onayla ve devam et",
    error: "Onay kaydedilemedi. Lütfen tekrar dene.",
    progress: (count: number) => `${count}/3 onaylandı`,
  },
} as const

export function LegalAcceptanceGate({ locale, state, busy = false, error = "", legalBaseUrl = "", onAccept, onOpenDocument }: { locale: ProductLocale; state: LegalGateState; busy?: boolean; error?: string; legalBaseUrl?: string; onAccept: () => Promise<void> | void; onOpenDocument?: (kind: "terms" | "privacy") => void }) {
  const c = legalCopy[locale]
  const [terms, setTerms] = useState(false)
  const [privacy, setPrivacy] = useState(false)
  const [wellness, setWellness] = useState(false)
  const ready = terms && privacy && wellness && !busy
  const completed = Number(terms) + Number(privacy) + Number(wellness)
  const href = (path: string) => `${legalBaseUrl}${path}`
  return <main className="kui-legal-gate-shell">
    <section className="kui-legal-gate" aria-labelledby="kui-legal-title">
      <header><ShieldCheck /><span><small>{c.eyebrow}</small><h1 id="kui-legal-title">{c.title}</h1></span></header>
      <p>{c.body}</p>
      <div className="kui-legal-options">
        <ConsentRow icon={<FileText />} checked={terms} onChange={setTerms} label={c.terms} href={href("/agb")} openLabel={c.open} version={state.termsVersion} onOpen={onOpenDocument ? () => onOpenDocument("terms") : undefined} />
        <ConsentRow icon={<ShieldCheck />} checked={privacy} onChange={setPrivacy} label={c.privacy} href={href("/datenschutz")} openLabel={c.open} version={state.privacyVersion} onOpen={onOpenDocument ? () => onOpenDocument("privacy") : undefined} />
        <ConsentRow icon={<HeartPulse />} checked={wellness} onChange={setWellness} label={c.wellness} href={href("/agb#wellness")} openLabel={c.open} version={state.wellnessVersion} onOpen={onOpenDocument ? () => onOpenDocument("terms") : undefined} />
      </div>
      {(error || state.missing.length > 0) && <p className="kui-legal-status" aria-live="polite">{error ? c.error : c.progress(completed)}</p>}
      <button type="button" className="kui-primary kui-full" disabled={!ready} aria-busy={busy} onClick={() => void onAccept()}><Check />{c.action}</button>
    </section>
  </main>
}

function ConsentRow({ icon, checked, onChange, label, href, openLabel, version, onOpen }: { icon: ReactNode; checked: boolean; onChange: (checked: boolean) => void; label: string; href: string; openLabel: string; version: string; onOpen?: () => void }) {
  return <article>
    <span className="kui-legal-option-icon" aria-hidden="true">{icon}</span>
    <label><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} /><span>{label}</span></label>
    {onOpen ? <button type="button" className="kui-legal-open" onClick={onOpen}>{openLabel}<small>{version}</small></button> : <a href={href} target="_blank" rel="noreferrer">{openLabel}<small>{version}</small></a>}
  </article>
}

const copy = {
  de: {
    eyebrow: "Personalisierung & Datenschutz",
    title: "Deine Daten. Deine Entscheidung.",
    body: "Health-Sync, Recovery, Coach und AI Scan werden erst nach deiner ausdrücklichen Einwilligung aktiviert. Manuelle Ernährung und Training bleiben verfügbar.",
    consent: "Ich willige ausdrücklich ein, dass Kryvio meine Fitness-, Ernährungs- und Körperdaten verarbeitet, um personalisierte Analysen und Ziele zu berechnen. Diese Einwilligung kann ich jederzeit in den Einstellungen widerrufen.",
    action: "Einwilligung erteilen",
  },
  en: {
    eyebrow: "Personalization & privacy",
    title: "Your data. Your decision.",
    body: "Health sync, Recovery, Coach, and AI Scan activate only after your explicit consent. Manual nutrition and training remain available.",
    consent: "I expressly consent to Kryvio processing my fitness, nutrition, and body data to calculate personalized analyses and goals. I can withdraw this consent at any time in Settings.",
    action: "Grant consent",
  },
  tr: {
    eyebrow: "Kişiselleştirme ve gizlilik",
    title: "Verilerin. Kararın.",
    body: "Health senkronizasyonu, Recovery, Koç ve AI Scan yalnızca açık izninle etkinleşir. Manuel beslenme ve antrenman kullanılabilir kalır.",
    consent: "Kryvio'nun kişiselleştirilmiş analizler ve hedefler hesaplamak için fitness, beslenme ve vücut verilerimi işlemesine açıkça izin veriyorum. Bu izni Ayarlar'dan istediğim zaman geri çekebilirim.",
    action: "İzin ver",
  },
} as const

export function HealthConsentGate({ locale, busy = false, compact = false, onGrant }: { locale: ProductLocale; busy?: boolean; compact?: boolean; onGrant: () => Promise<void> | void }) {
  const c = copy[locale]
  const [checked, setChecked] = useState(false)
  return <section className={`kui-consent-gate ${compact ? "kui-consent-gate-compact" : ""}`}>
    <header><ShieldCheck /><span><small>{c.eyebrow}</small><strong>{c.title}</strong></span></header>
    <p>{c.body}</p>
    <label><input type="checkbox" checked={checked} onChange={(event) => setChecked(event.target.checked)} /><span>{c.consent}</span></label>
    <button type="button" className="kui-primary" disabled={!checked || busy} onClick={() => void onGrant()}><Check />{c.action}</button>
  </section>
}

const wearableCopy = {
  de: { eyebrow: "Wearable-Daten", title: "Health-Zugriff getrennt erlauben", body: "Kryvio fragt Android oder iOS erst danach nach den ausgewählten Leserechten. Rohdaten bleiben auf deinem Gerät; übertragen werden nur tägliche Summaries, Quelle, Messmethode, Zeitzone und Aktualität.", consent: "Ich willige ausdrücklich ein, dass Kryvio die von mir ausgewählten Fitness- und Recovery-Daten aus Health Connect oder Apple Health liest und daraus tägliche Summaries für meinen Kryvio-Plan verarbeitet. Diese Einwilligung kann ich jederzeit widerrufen.", action: "Wearable-Zugriff vorbereiten" },
  en: { eyebrow: "Wearable data", title: "Allow health access separately", body: "Only after this step will Kryvio ask Android or iOS for the selected read permissions. Raw records remain on your device; only daily summaries, source, measurement method, timezone, and freshness are transferred.", consent: "I expressly consent to Kryvio reading the fitness and recovery data I select from Health Connect or Apple Health and processing daily summaries for my Kryvio plan. I can withdraw this consent at any time.", action: "Prepare wearable access" },
  tr: { eyebrow: "Giyilebilir cihaz verileri", title: "Health erişimine ayrı izin ver", body: "Kryvio ancak bu adımdan sonra Android veya iOS'tan seçilen okuma izinlerini ister. Ham kayıtlar cihazında kalır; yalnızca günlük özetler, kaynak, ölçüm yöntemi, saat dilimi ve güncellik aktarılır.", consent: "Kryvio'nun Health Connect veya Apple Health'ten seçtiğim fitness ve toparlanma verilerini okumasına ve Kryvio planım için günlük özetleri işlemesine açıkça izin veriyorum. Bu izni istediğim zaman geri çekebilirim.", action: "Wearable erişimini hazırla" },
} as const

export function WearableConsentGate({ locale, busy = false, compact = false, onGrant }: { locale: ProductLocale; busy?: boolean; compact?: boolean; onGrant: () => Promise<void> | void }) {
  const c = wearableCopy[locale]
  const [checked, setChecked] = useState(false)
  return <section className={`kui-consent-gate ${compact ? "kui-consent-gate-compact" : ""}`}>
    <header><Watch /><span><small>{c.eyebrow}</small><strong>{c.title}</strong></span></header>
    <p>{c.body}</p>
    <label><input type="checkbox" checked={checked} onChange={(event) => setChecked(event.target.checked)} /><span>{c.consent}</span></label>
    <button type="button" className="kui-primary" disabled={!checked || busy} onClick={() => void onGrant()}><Check />{c.action}</button>
  </section>
}
