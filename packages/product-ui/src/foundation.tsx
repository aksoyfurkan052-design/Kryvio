import { useId, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type ReactNode } from "react"
import { ArrowLeft, ArrowRight, CheckCircle, CloudSlash, Info, SpinnerGap, WarningCircle } from "@phosphor-icons/react"
import { formatMetric, type MetricUnit, type ProductLocale } from "@kryvio/core"
import {
  getProductStatePresentation,
  productStateRole,
  type ProductStateContext,
  type ProductStateKind,
} from "./state-presentation"

export type { ProductStateContext, ProductStateKind } from "./state-presentation"

export function AppScaffold({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`kui-app-scaffold ${className}`.trim()}>{children}</div>
}

export function RootScaffold({ topBar, children, bottomNavigation, className = "" }: { topBar: ReactNode; children: ReactNode; bottomNavigation?: ReactNode; className?: string }) {
  return <div className={`kui-root-scaffold ${className}`.trim()}>{topBar}<div className="kui-scaffold-content">{children}</div>{bottomNavigation}</div>
}

export function RootContent({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`kui-root-content ${className}`.trim()}>{children}</div>
}

export function DetailScaffold({ topBar, children, footer, className = "" }: { topBar: ReactNode; children: ReactNode; footer?: ReactNode; className?: string }) {
  return <div className={`kui-detail-scaffold ${className}`.trim()}>{topBar}<div className="kui-scaffold-content">{children}</div>{footer && <div className="kui-detail-footer">{footer}</div>}</div>
}

export function RootTopBar({ title, greeting, status, leading, quickAction, accountAction, className = "", navigationKey }: { title: string; greeting?: string; status?: ReactNode; leading?: ReactNode; quickAction?: ReactNode; accountAction: ReactNode; className?: string; navigationKey?: string }) {
  return <header className={`kui-root-topbar ${className}`.trim()} data-navigation-key={navigationKey}>
    {leading && <div className="kui-topbar-leading">{leading}</div>}
    <div className="kui-topbar-copy">{greeting && <span>{greeting}</span>}<h1>{title}</h1></div>
    <div className="kui-topbar-actions">{status}{quickAction}{accountAction}</div>
  </header>
}

export function DetailTopBar({ title, backLabel, onBack, action, detail, className = "" }: { title: string; backLabel: string; onBack: () => void; action?: ReactNode; detail?: string; className?: string }) {
  return <header className={`kui-detail-topbar ${className}`.trim()}>
    <IconButton label={backLabel} onClick={onBack} className="kui-detail-back"><ArrowLeft /></IconButton>
    <div className="kui-topbar-copy"><h1>{title}</h1>{detail && <span>{detail}</span>}</div>
    <div className="kui-topbar-actions">{action}</div>
  </header>
}

export type BottomNavigationItem = {
  id: string
  label: string
  accessibilityLabel?: string
  icon: ReactNode
  active?: boolean
  href?: string
  onSelect?: () => void
}

export function BottomNavigation({ items, label, className = "", navigationKey }: { items: BottomNavigationItem[]; label: string; className?: string; navigationKey?: string }) {
  return <nav className={`kui-bottom-navigation ${className}`.trim()} aria-label={label} data-navigation-key={navigationKey}>
    <div className="kui-bottom-navigation-grid">{items.map((item) => {
      const content = <><span className="kui-bottom-navigation-icon" aria-hidden="true">{item.icon}</span><span className="kui-bottom-navigation-label">{item.label}</span></>
      const common = { className: `kui-bottom-navigation-item${item.active ? " is-active" : ""}`, "aria-label": item.accessibilityLabel ?? item.label, "aria-current": item.active ? "page" as const : undefined, "data-kryvio-action": `root-tab:${item.id}`, "data-screen-id": "root-navigation" }
      return item.href
        ? <a {...common} href={item.href} key={item.id} onClick={item.onSelect}>{content}</a>
        : <button {...common} type="button" key={item.id} onClick={item.onSelect}>{content}</button>
    })}</div>
  </nav>
}

export function ScreenSection({ children, id, className = "", labelledBy }: { children: ReactNode; id?: string; className?: string; labelledBy?: string }) {
  return <section id={id} aria-labelledby={labelledBy} className={`kui-screen-section ${className}`.trim()}>{children}</section>
}

export function HeroSurface({ children, tone = "default", intelligenceLabel, className = "" }: { children: ReactNode; tone?: "default" | "kryvio" | "ultra"; intelligenceLabel?: string; className?: string }) {
  return <section className={`kui-hero-surface kui-hero-${tone}${intelligenceLabel ? " is-intelligence" : ""} ${className}`.trim()}>{intelligenceLabel && <IntelligenceMarker label={intelligenceLabel} decorative />}<div>{children}</div></section>
}

export function SectionHeader({ title, eyebrow, detail, action, id }: { title: string; eyebrow?: string; detail?: string; action?: ReactNode; id?: string }) {
  return <header className="kui-section-header"><div>{eyebrow && <p>{eyebrow}</p>}<h2 id={id}>{title}</h2>{detail && <span>{detail}</span>}</div>{action}</header>
}

export function MetricValue({ value, unit = "", locale, label, detail, size = "default" }: { value: number | null | undefined; unit?: MetricUnit; locale: ProductLocale; label: string; detail?: string; size?: "default" | "hero" }) {
  return <div className={`kui-metric-value kui-metric-value-${size}`}><small>{label}</small><strong>{formatMetric(value, unit, locale)}</strong>{detail && <span>{detail}</span>}</div>
}

export function MetricRow({ label, value, unit, detail, icon, action, status }: { label: string; value: ReactNode; unit?: string; detail?: string; icon?: ReactNode; action?: ReactNode; status?: ReactNode }) {
  return <div className="kui-metric-row">{icon && <span className="kui-metric-row-icon" aria-hidden="true">{icon}</span>}<div className="kui-metric-row-copy"><span>{label}</span><strong>{value}{unit && <small>{unit}</small>}</strong>{detail && <p>{detail}</p>}</div>{status && <div className="kui-metric-row-status">{status}</div>}{action}</div>
}

const stateIcons: Record<ProductStateKind, typeof Info> = {
  loading: SpinnerGap,
  empty: Info,
  no_result: Info,
  offline: CloudSlash,
  timeout: Info,
  server_error: WarningCircle,
  permission_denied: WarningCircle,
  stale: Info,
  reconnected: CheckCircle,
  data_error: WarningCircle,
  auth_error: WarningCircle,
  error: WarningCircle,
}

export function ProductState({
  kind,
  title,
  body,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
  actionBusy = false,
  compact = false,
  layout = "default",
  busyActionLabel,
}: {
  kind: ProductStateKind
  title: string
  body: string
  actionLabel?: string | null
  onAction?: () => void
  secondaryActionLabel?: string | null
  onSecondaryAction?: () => void
  actionBusy?: boolean
  compact?: boolean
  layout?: "default" | "inline" | "cold"
  busyActionLabel?: string
}) {
  const Icon = stateIcons[kind]
  const titleId = useId()
  const bodyId = useId()
  const busyLabel = busyActionLabel ?? actionLabel ?? title
  return <section className={`kui-product-state kui-state-${kind} ${compact ? "kui-state-compact" : ""} kui-state-layout-${layout}`.trim()} role={productStateRole(kind)} aria-busy={kind === "loading" || actionBusy} aria-labelledby={titleId} aria-describedby={bodyId}>
    <span className="kui-state-icon"><Icon className={kind === "loading" ? "kui-spin" : ""} /></span>
    <div><strong id={titleId} role="heading" aria-level={layout === "cold" ? 1 : 2}>{title}</strong><p id={bodyId}>{body}</p></div>
    {(actionLabel && onAction) || (secondaryActionLabel && onSecondaryAction) ? <div className="kui-state-actions">
      {actionLabel && onAction && <button type="button" onClick={onAction} disabled={actionBusy} autoFocus={layout === "cold"} aria-label={actionBusy ? busyLabel : actionLabel}>{actionBusy && <SpinnerGap className="kui-spin" />}{actionLabel}<ArrowRight /></button>}
      {secondaryActionLabel && onSecondaryAction && <button type="button" className="kui-state-secondary" onClick={onSecondaryAction} disabled={actionBusy}>{secondaryActionLabel}</button>}
    </div> : null}
    <span className="kui-sr-only" aria-live="polite">{actionBusy ? busyLabel : ""}</span>
  </section>
}

export function ProductStateNotice({
  locale,
  context = "generic",
  kind,
  detail,
  title,
  body,
  actionLabel,
  secondaryActionLabel,
  onAction,
  onSecondaryAction,
  actionBusy = false,
  compact = true,
  layout = "default",
}: {
  locale: ProductLocale
  context?: ProductStateContext
  kind: ProductStateKind
  detail?: string | null
  title?: string
  body?: string
  actionLabel?: string | null
  secondaryActionLabel?: string | null
  onAction?: () => void
  onSecondaryAction?: () => void
  actionBusy?: boolean
  compact?: boolean
  layout?: "default" | "inline" | "cold"
}) {
  const presentation = getProductStatePresentation({ locale, context, kind, detail })
  return <ProductState
    kind={presentation.kind}
    title={title ?? presentation.title}
    body={body ?? presentation.body}
    actionLabel={actionLabel === undefined ? presentation.primaryActionLabel : actionLabel}
    secondaryActionLabel={secondaryActionLabel === undefined ? presentation.secondaryActionLabel : secondaryActionLabel}
    onAction={onAction}
    onSecondaryAction={onSecondaryAction}
    actionBusy={actionBusy}
    compact={compact}
    layout={layout}
    busyActionLabel={presentation.busyActionLabel}
  />
}

export function StatusChip({ children, tone = "neutral", icon }: { children: ReactNode; tone?: "neutral" | "success" | "warning" | "error" | "info" | "ultra"; icon?: ReactNode }) {
  return <span className={`kui-status-chip kui-status-${tone}`}>{icon}{children}</span>
}

export function IntelligenceMarker({ label, active = false, decorative = false, className = "" }: { label: string; active?: boolean; decorative?: boolean; className?: string }) {
  return <span className={`kui-intelligence-marker${active ? " is-active" : ""} ${className}`.trim()} role={decorative ? undefined : "status"} aria-hidden={decorative || undefined}><i aria-hidden="true" /><span>{label}</span></span>
}

export function PlanBadge({ plan, label }: { plan: "free" | "pro" | "ultra"; label?: string }) {
  return <span className={`kui-plan-badge kui-plan-${plan}`}>{label ?? plan}</span>
}

export function UltraBadge({ children = "Ultra" }: { children?: ReactNode }) {
  return <span className="kui-ultra-badge">{children}</span>
}

export function RecommendationHero({ eyebrow, title, body, signalSummary, primaryAction, secondaryAction, tone = "cyan" }: {
  eyebrow: string
  title: string
  body: string
  signalSummary?: ReactNode
  primaryAction: { label: string; onClick: () => void; disabled?: boolean; loading?: boolean }
  secondaryAction?: { label: string; onClick: () => void }
  tone?: "cyan" | "mint" | "amber" | "violet"
}) {
  return <section className={`kui-recommendation-hero kui-recommendation-${tone}`}>
    <div className="kui-recommendation-copy"><p>{eyebrow}</p><h1>{title}</h1><span>{body}</span></div>
    {signalSummary && <div className="kui-recommendation-signals">{signalSummary}</div>}
    <div className="kui-recommendation-actions"><ProductButton loading={primaryAction.loading} disabled={primaryAction.disabled} onClick={primaryAction.onClick}>{primaryAction.label}<ArrowRight /></ProductButton>{secondaryAction && <ProductButton variant="secondary" onClick={secondaryAction.onClick}>{secondaryAction.label}</ProductButton>}</div>
  </section>
}

export function DataQualitySummary({ title, items, disclosureLabel, onDisclosure }: { title: string; items: Array<{ label: string; value: string; tone?: "neutral" | "success" | "warning" | "error" }>; disclosureLabel?: string; onDisclosure?: () => void }) {
  return <section className="kui-data-quality"><header><Info /><strong>{title}</strong>{disclosureLabel && onDisclosure && <button type="button" onClick={onDisclosure}>{disclosureLabel}</button>}</header><dl>{items.map((item) => <div key={item.label} className={`kui-quality-${item.tone ?? "neutral"}`}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}</dl></section>
}

export function ActionRow({ icon, eyebrow, title, detail, status, onClick, disabled = false }: { icon: ReactNode; eyebrow?: string; title: string; detail?: string; status?: ReactNode; onClick: () => void; disabled?: boolean }) {
  return <button type="button" className="kui-action-row" onClick={onClick} disabled={disabled}><span className="kui-action-row-icon">{icon}</span><span className="kui-action-row-copy">{eyebrow && <small>{eyebrow}</small>}<strong>{title}</strong>{detail && <p>{detail}</p>}</span>{status && <span className="kui-action-row-status">{status}</span>}<ArrowRight className="kui-action-row-arrow" /></button>
}

export function CompactAction({ icon, label, detail, onClick, disabled = false }: { icon?: ReactNode; label: string; detail?: string; onClick: () => void; disabled?: boolean }) {
  return <button type="button" className="kui-compact-action" onClick={onClick} disabled={disabled}>{icon && <span aria-hidden="true">{icon}</span>}<span><strong>{label}</strong>{detail && <small>{detail}</small>}</span><ArrowRight aria-hidden="true" /></button>
}

export function ProductButton({ children, variant = "primary", loading = false, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "tertiary" | "destructive"; loading?: boolean }) {
  return <button {...props} className={`kui-button kui-button-${variant} ${className}`.trim()} disabled={loading || props.disabled} aria-busy={loading || undefined}>{loading && <SpinnerGap className="kui-spin" />}{children}</button>
}

export function PrimaryButton(props: ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean }) { return <ProductButton {...props} variant="primary" /> }
export function SecondaryButton(props: ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean }) { return <ProductButton {...props} variant="secondary" /> }
export function TertiaryButton(props: ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean }) { return <ProductButton {...props} variant="tertiary" /> }
export function DestructiveButton(props: ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean }) { return <ProductButton {...props} variant="destructive" /> }

export function IconButton({ label, children, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button {...props} type={props.type ?? "button"} className={`kui-icon-button ${className}`.trim()} aria-label={label}>{children}</button>
}

export function AppLinkButton({ children, variant = "secondary", className = "", ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: "primary" | "secondary" | "tertiary" }) {
  return <a {...props} className={`kui-button kui-button-${variant} ${className}`.trim()}>{children}</a>
}

export function LoadingState(props: Omit<Parameters<typeof ProductState>[0], "kind">) { return <ProductState {...props} kind="loading" /> }
export function EmptyState(props: Omit<Parameters<typeof ProductState>[0], "kind">) { return <ProductState {...props} kind="empty" /> }
export function ErrorState(props: Omit<Parameters<typeof ProductState>[0], "kind">) { return <ProductState {...props} kind="error" /> }
export function OfflineState(props: Omit<Parameters<typeof ProductState>[0], "kind">) { return <ProductState {...props} kind="offline" /> }

export function Skeleton({ lines = 3, label = "Loading", className = "" }: { lines?: number; label?: string; className?: string }) {
  return <div className={`kui-skeleton ${className}`.trim()} role="status" aria-label={label}>{Array.from({ length: lines }, (_, index) => <i key={index} />)}</div>
}

export function AccessibleChartSummary({ children, id }: { children: ReactNode; id?: string }) {
  return <p id={id} className="kui-sr-only">{children}</p>
}
