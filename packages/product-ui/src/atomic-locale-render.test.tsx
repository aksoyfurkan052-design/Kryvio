import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import type { ProductLocale } from "@kryvio/core"
import { commitLocalePresentation, createLocalePresentationSnapshot } from "../../../mobile/src/locale"
import { getAccountCopy } from "./account-view"
import { coachCopy } from "./coach-copy"
import { dailyCopy } from "./daily-copy"
import { getDevicesCopy } from "./devices-view"
import { getFoundationCopy } from "./foundation-copy"

const locales: ProductLocale[] = ["en", "de", "tr"]

function systemMarkers(locale: ProductLocale) {
  const foundation = getFoundationCopy(locale)
  const daily = dailyCopy(locale)
  const coach = coachCopy(locale)
  const account = getAccountCopy(locale)
  const devices = getDevicesCopy(locale)

  return [
    foundation.navigation.today,
    daily.greetings.morning("Furkan"),
    daily.todayImportant,
    daily.readiness,
    coach.currentDecision,
    account.currentPlan,
    account.profile,
    devices.permissions,
    foundation.common.supplements,
    foundation.actions.save,
  ]
}

function AtomicLocaleFrame({ locale, revision }: { locale: ProductLocale; revision: number }) {
  const markers = systemMarkers(locale)
  return createElement(
    "main",
    { "data-kryvio-locale": locale, "data-kryvio-locale-revision": revision },
    markers.map((marker, index) => createElement("span", { "data-system-copy": true, key: `${index}-${marker}` }, marker)),
  )
}

function decodeHtml(value: string) {
  return value
    .replaceAll("&amp;", "&")
    .replaceAll("&#x27;", "'")
    .replaceAll("&quot;", '"')
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
}

function renderedMarkers(markup: string) {
  return [...markup.matchAll(/<span data-system-copy="true">([^<]*)<\/span>/g)].map((match) => decodeHtml(match[1]))
}

describe("atomic visible locale commits", () => {
  it("renders EN -> DE -> TR -> EN without a mixed-language commit", () => {
    let snapshot = createLocalePresentationSnapshot("en")
    const trace = (["en", "de", "tr", "en"] as ProductLocale[]).map((nextLocale) => {
      snapshot = commitLocalePresentation(snapshot, nextLocale)
      const markup = renderToStaticMarkup(createElement(AtomicLocaleFrame, { locale: snapshot.locale, revision: snapshot.revision }))
      return { locale: snapshot.locale, revision: snapshot.revision, markup, markers: renderedMarkers(markup) }
    })

    expect(trace.map(({ locale, revision }) => ({ locale, revision }))).toEqual([
      { locale: "en", revision: 0 },
      { locale: "de", revision: 1 },
      { locale: "tr", revision: 2 },
      { locale: "en", revision: 3 },
    ])

    for (const commit of trace) {
      const activeMarkers = new Set(systemMarkers(commit.locale))
      expect(commit.markup).toContain(`data-kryvio-locale="${commit.locale}"`)
      expect(commit.markers).toEqual([...activeMarkers])

      for (const foreignLocale of locales.filter((locale) => locale !== commit.locale)) {
        for (const foreignMarker of systemMarkers(foreignLocale)) {
          if (!activeMarkers.has(foreignMarker)) expect(commit.markers).not.toContain(foreignMarker)
        }
      }
    }
  })
})
