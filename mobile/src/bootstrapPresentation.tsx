import { useLayoutEffect } from "react"
import { RootTopBar, getFoundationCopy } from "@kryvio/product-ui"
import type { SupportedLocale } from "@kryvio/core"
import { markStartup } from "./startupMetrics"
import type { RootTabId } from "./rootNavigation"

export function TodayBootstrapShell({ locale }: { locale: SupportedLocale }) {
  const copy = getFoundationCopy(locale)

  useLayoutEffect(() => {
    markStartup("app_shell")
  }, [])

  return <main className="native-shell native-bootstrap-shell" aria-busy="true" data-kryvio-locale={locale}>
    <RootTopBar
      className="native-foundation-topbar"
      title={copy.navigation.today}
      status={<span className="native-bootstrap-status-skeleton" aria-hidden="true" />}
      accountAction={<span className="native-bootstrap-icon-skeleton" aria-hidden="true" />}
    />
    <div className="native-content">
      <section className="native-today-bootstrap-skeleton" role="status" aria-label={loadingLabel(locale)}>
        <div className="native-bootstrap-greeting" data-bootstrap-slot="greeting"><i /><i /></div>
        <div className="native-bootstrap-decision" data-bootstrap-slot="decision"><i /><i /><i /></div>
        <i className="native-bootstrap-cta" data-bootstrap-slot="cta" />
        <div className="native-bootstrap-readiness" data-bootstrap-slot="readiness"><i /><i /></div>
        <div className="native-bootstrap-plan" data-bootstrap-slot="daily-plan">
          {Array.from({ length: 4 }, (_, index) => <div key={index}><i /><span><i /><i /></span></div>)}
        </div>
      </section>
    </div>
    <div className="native-bootstrap-nav-skeleton" aria-hidden="true">{Array.from({ length: 5 }, (_, index) => <i key={index} />)}</div>
  </main>
}

export function RootTabContentSkeleton({ locale, tabId }: { locale: SupportedLocale; tabId: RootTabId }) {
  const navigation = getFoundationCopy(locale).navigation
  const title = navigation[tabId]
  return <section className="native-root-tab-skeleton" role="status" aria-label={`${title}. ${loadingLabel(locale)}`} data-root-tab={tabId}>
    <i className="native-root-tab-skeleton-title" />
    <i className="native-root-tab-skeleton-hero" />
    <div>{Array.from({ length: 4 }, (_, index) => <i key={index} />)}</div>
  </section>
}

function loadingLabel(locale: SupportedLocale) {
  if (locale === "de") return "Heute wird vorbereitet"
  if (locale === "tr") return "Bugün hazırlanıyor"
  return "Preparing Today"
}
