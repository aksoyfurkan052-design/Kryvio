import { ArrowRight, RotateCcw } from "lucide-react"
import { type IntelligenceActivityItem, type ProductLocale } from "@kryvio/core"
import { KryvioGlyph, type KryvioGlyphName } from "./icons"
import { intelligenceActivityCopy, intelligenceActivityPresentation } from "./intelligence-activity"

export function IntelligenceActivityTimeline({ locale, items, onAction, onUndo }: {
  locale: ProductLocale
  items: IntelligenceActivityItem[]
  onAction?: (item: IntelligenceActivityItem) => void
  onUndo?: (item: IntelligenceActivityItem) => void
}) {
  const c = intelligenceActivityCopy[locale]
  return <section className="kui-intelligence-activity">
    <header><div><span>{c.eyebrow}</span><h2>{c.title}</h2></div></header>
    {items.length === 0
      ? <p className="kui-activity-empty">{c.empty}</p>
      : <ol>{items.slice(0, 5).map((item) => <ActivityRow key={item.id} locale={locale} item={item} onAction={onAction} onUndo={onUndo} />)}</ol>}
  </section>
}

function ActivityRow({ locale, item, onAction, onUndo }: { locale: ProductLocale; item: IntelligenceActivityItem; onAction?: (item: IntelligenceActivityItem) => void; onUndo?: (item: IntelligenceActivityItem) => void }) {
  const c = intelligenceActivityCopy[locale]
  const content = intelligenceActivityPresentation(locale, item)
  return <li>
    <span className="kui-activity-icon"><KryvioGlyph name={activityGlyph(item)} size={22} /></span>
    <div><small><time dateTime={item.occurredAt}>{formatActivityTime(locale, item.occurredAt)}</time> · {content.trigger}{content.confidence ? ` · ${content.confidence}` : ""}</small><strong>{content.title}</strong><p>{content.body}</p></div>
    <div className="kui-activity-actions">
      {item.action && onAction && <button type="button" onClick={() => onAction(item)}>{content.actionLabel}<ArrowRight /></button>}
      {item.reversible && onUndo && <button type="button" onClick={() => onUndo(item)}>{c.undo}<RotateCcw /></button>}
    </div>
  </li>
}

function activityGlyph(item: IntelligenceActivityItem): KryvioGlyphName {
  if (item.kind === "weekly_review") return "recovery"
  if (item.area === "calories" || item.area === "protein" || item.category === "nutrition") return "nutrition"
  if (item.area === "mobility") return "mobility"
  if (item.area === "workout_volume" || item.area === "workout_intensity" || item.area === "exercise" || item.category === "training") return "training"
  return "recovery"
}

function formatActivityTime(locale: ProductLocale, value: string) {
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return ""
  return new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" }).format(date)
}
