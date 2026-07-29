import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { ProductStateNotice, formatProductStateFreshness, type ProductStateKind } from "@kryvio/product-ui"
import "@kryvio/product-ui/tokens.css"
import "./styles.css"
import "./state-visual-qa.css"

type Locale = "de" | "en" | "tr"

const params = new URLSearchParams(window.location.search)
const qaCase = params.get("case")?.split("-") ?? []
const largeText = qaCase.at(-1) === "large"
const caseLocale = qaCase.at(largeText ? -2 : -1)
const locale = (["de", "en", "tr"].includes(caseLocale || "") ? caseLocale : params.get("locale") || "en") as Locale
const caseSuffixLength = largeText ? 2 : 1
const requestedState = qaCase.length > caseSuffixLength ? qaCase.slice(0, -caseSuffixLength).join("-") : params.get("state") || "cold_offline"
const kind: ProductStateKind = requestedState === "timeout"
  ? "timeout"
  : requestedState === "data_error"
    ? "data_error"
    : requestedState === "auth_error"
      ? "auth_error"
      : requestedState === "reconnected"
        ? "reconnected"
        : "offline"
const cached = requestedState === "cached_offline" || requestedState === "retry_busy" || requestedState === "reconnected"

document.documentElement.lang = locale
if (largeText || params.get("font") === "1.5") document.documentElement.style.fontSize = "150%"

function StateVisualQa() {
  if (cached) {
    return <main className="qa-cached-state">
      <ProductStateNotice
        locale={locale}
        context="today_refresh"
        kind={kind}
        compact
        layout="inline"
        detail={requestedState === "reconnected" ? null : formatProductStateFreshness(locale, "2026-07-22T10:42:00.000Z")}
        actionBusy={requestedState === "retry_busy"}
        onAction={requestedState === "reconnected" ? undefined : () => undefined}
      />
    </main>
  }

  return <main className="native-bootstrap-failure">
    <ProductStateNotice
      locale={locale}
      context="bootstrap"
      kind={kind}
      compact={false}
      layout="cold"
      onAction={() => undefined}
      secondaryActionLabel={locale === "de" ? "Anderes Konto" : locale === "tr" ? "Başka hesap" : "Another account"}
      onSecondaryAction={() => undefined}
    />
  </main>
}

createRoot(document.getElementById("root")!).render(<StrictMode><StateVisualQa /></StrictMode>)
