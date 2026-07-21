import {
  ArrowLeft,
  BadgeInfo,
  Building2,
  CircleHelp,
  CreditCard,
  FileText,
  HeartPulse,
  LifeBuoy,
  LockKeyhole,
  ShieldCheck,
  Trash2,
} from "lucide-react"
import {
  buildLegalDocument,
  type LegalDocumentKind,
  type LegalProviderDetails,
  type ProductLocale,
} from "@kryvio/core"

export type { LegalDocumentKind, LegalProviderDetails } from "@kryvio/core"

const chrome = {
  de: { back: "Zurück", kicker: "Rechtliches · Offline verfügbar", published: "Veröffentlicht", review: "Entwurf für fachliche Prüfung" },
  en: { back: "Back", kicker: "Legal · Available offline", published: "Published", review: "Draft for professional review" },
  tr: { back: "Geri", kicker: "Yasal · Çevrimdışı kullanılabilir", published: "Yayımlandı", review: "Profesyonel inceleme taslağı" },
} as const

const icons = {
  imprint: Building2,
  privacy: ShieldCheck,
  terms: FileText,
  withdrawal: CircleHelp,
  support: LifeBuoy,
  privacyRequest: LockKeyhole,
  security: ShieldCheck,
  billing: CreditCard,
  accountDeletion: Trash2,
  subscriptionTerms: CreditCard,
  fairUse: BadgeInfo,
  healthAi: HeartPulse,
} satisfies Record<LegalDocumentKind, typeof FileText>

export function LegalDocument({
  kind,
  locale,
  provider = {},
  onBack,
  showBack = true,
}: {
  kind: LegalDocumentKind
  locale: ProductLocale
  provider?: LegalProviderDetails
  onBack: () => void
  showBack?: boolean
}) {
  const content = buildLegalDocument(kind, locale, provider)
  const ui = chrome[locale]
  const Icon = icons[kind]
  const [reviewSection, ...sections] = content.sections

  return <section className="kui-legal-document" lang={locale}>
    {showBack && <button type="button" className="kui-legal-back" onClick={onBack}><ArrowLeft aria-hidden="true" />{ui.back}</button>}
    <header>
      <p><Icon aria-hidden="true" />{ui.kicker}</p>
      <h1>{content.title}</h1>
      <span>{content.description}</span>
      <small>{ui.published}: {content.publishedAt} · {content.version}</small>
    </header>
    <div className="kui-legal-sections">
      {sections.map((section) => <article key={section.title}><h2>{section.title}</h2><ul>{section.items.map((item) => <li key={item}>{item}</li>)}</ul></article>)}
    </div>
    {content.actions?.length ? <nav className="kui-legal-actions" aria-label={content.title}>{content.actions.map((action) => <a key={action.href} className="secondary" href={action.href}>{action.label}</a>)}</nav> : null}
    <aside><LockKeyhole aria-hidden="true" /><span><strong>{ui.review}</strong>{reviewSection?.items.join(" · ")}</span></aside>
  </section>
}
