"use client"

import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { Bell, Check, Clock3, Edit3, Plus, Save, SkipForward, Trash2, X } from "lucide-react"
import {
  formatSupplementDose,
  normalizeSupplementDose,
  type ProductLocale,
  type SupplementDoseUnit,
  type SupplementLogStatus,
  type SupplementRoutine,
  type SupplementTemplateKey,
  type SupplementToday,
} from "@kryvio/core"
import { KryvioGlyph } from "./icons"
import { supplementGlyph } from "./supplement-icons"
import { getFoundationCopy } from "./foundation-copy"

const copy = {
  de: {
    title: "Supplements",
    body: "Deine Routinen, deine Mengen und lokale Erinnerungen.",
    add: "Routine hinzufügen",
    name: "Name",
    amount: "Eigene Menge",
    unit: "Einheit",
    amountHint: "Kryvio schlägt keine Dosierung vor.",
    time: "Uhrzeit",
    reminder: "Erinnerung",
    save: "Speichern",
    taken: "Genommen",
    skipped: "Übersprungen",
    edit: "Bearbeiten",
    remove: "Löschen",
    active: "Aktiv",
    inactive: "Pausiert",
    none: "Noch keine Supplement-Routine.",
    privacy: "Kryvio empfiehlt keine Dosierungen und zeigt keine Gesundheitswerte in Benachrichtigungen.",
    presets: { creatine: "Kreatin", vitamin_d: "Vitamin D", protein_powder: "Proteinpulver", custom: "Eigenes Supplement" },
  },
  en: {
    title: "Supplements",
    body: "Your routines, your amounts, and local reminders.",
    add: "Add routine",
    name: "Name",
    amount: "Your amount",
    unit: "Unit",
    amountHint: "Kryvio does not suggest a dose.",
    time: "Time",
    reminder: "Reminder",
    save: "Save",
    taken: "Taken",
    skipped: "Skipped",
    edit: "Edit",
    remove: "Delete",
    active: "Active",
    inactive: "Paused",
    none: "No supplement routine yet.",
    privacy: "Kryvio does not recommend doses and never puts health values in notifications.",
    presets: { creatine: "Creatine", vitamin_d: "Vitamin D", protein_powder: "Protein powder", custom: "Custom supplement" },
  },
  tr: {
    title: "Takviyeler",
    body: "Rutinlerin, kendi miktarların ve yerel hatırlatıcıların.",
    add: "Rutin ekle",
    name: "Ad",
    amount: "Kendi miktarın",
    unit: "Birim",
    amountHint: "Kryvio doz önermez.",
    time: "Saat",
    reminder: "Hatırlatıcı",
    save: "Kaydet",
    taken: "Aldım",
    skipped: "Atladım",
    edit: "Düzenle",
    remove: "Sil",
    active: "Aktif",
    inactive: "Duraklatıldı",
    none: "Henüz takviye rutini yok.",
    privacy: "Kryvio doz önermez ve bildirimlerde sağlık değeri göstermez.",
    presets: { creatine: "Kreatin", vitamin_d: "D Vitamini", protein_powder: "Protein tozu", custom: "Özel takviye" },
  },
} as const

export function SupplementsPanel({ locale, routines, today, busy = false, onCreate, onUpdate, onDelete, onLog }: {
  locale: ProductLocale
  routines: SupplementRoutine[]
  today: SupplementToday[]
  busy?: boolean
  onCreate: (routine: Omit<SupplementRoutine, "createdAt" | "updatedAt" | "sortOrder">) => void
  onUpdate: (id: string, patch: Partial<SupplementRoutine>) => void
  onDelete: (id: string) => void
  onLog: (id: string, status: SupplementLogStatus) => void
}) {
  const c = copy[locale]
  const [editor, setEditor] = useState<Partial<SupplementRoutine> | null>(null)
  const editorOpen = editor !== null
  useEffect(() => {
    if (!editorOpen) return
    const body = document.body
    const previousOverflow = body.style.overflow
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setEditor(null)
    }
    body.classList.add("kui-supplement-editor-open")
    body.style.overflow = "hidden"
    window.addEventListener("keydown", closeOnEscape)
    return () => {
      body.classList.remove("kui-supplement-editor-open")
      body.style.overflow = previousOverflow
      window.removeEventListener("keydown", closeOnEscape)
    }
  }, [editorOpen])
  const start = (templateKey: SupplementTemplateKey = "custom") => setEditor({
    id: crypto.randomUUID(),
    templateKey,
    name: c.presets[templateKey],
    doseLabel: "",
    doseAmount: null,
    doseUnit: templateKey === "vitamin_d" ? "mcg" : "g",
    reminderTime: "15:00",
    reminderEnabled: false,
    active: true,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Vienna",
  })
  const edit = (routine: SupplementRoutine) => setEditor(routine)
  const dose = normalizeSupplementDose(editor?.doseAmount, editor?.doseUnit)
  const submit = () => {
    if (!editor?.id || !editor.name?.trim() || !editor.reminderTime || !dose) return
    const existing = routines.some((item) => item.id === editor.id)
    const payload = {
      id: editor.id,
      templateKey: editor.templateKey || "custom",
      name: editor.name.trim(),
      doseAmount: dose.amount,
      doseUnit: dose.unit,
      doseLabel: formatSupplementDose(dose.amount, dose.unit),
      reminderTime: editor.reminderTime,
      reminderEnabled: Boolean(editor.reminderEnabled),
      active: editor.active !== false,
      timezone: editor.timezone || "Europe/Vienna",
    }
    if (existing) onUpdate(editor.id, payload)
    else onCreate(payload)
    setEditor(null)
  }

  const editorDialog = editor && typeof document !== "undefined" ? createPortal(
    <div className="kui-supplement-editor-backdrop" onClick={() => setEditor(null)}>
      <form className="kui-supplement-editor" role="dialog" aria-modal="true" aria-labelledby="kui-supplement-editor-title" onClick={(event) => event.stopPropagation()} onSubmit={(event) => { event.preventDefault(); submit() }}>
        <div className="kui-editor-heading"><KryvioGlyph name={supplementGlyph(editor.templateKey || "custom", editor.name)} size={34} /><div><small>Kryvio Routine</small><h2 id="kui-supplement-editor-title">{routines.some((item) => item.id === editor.id) ? c.edit : c.add}</h2></div></div>
        <button className="kui-editor-close" type="button" aria-label="Close" onClick={() => setEditor(null)}><X /></button>
        <label className="kui-editor-name"><span>{c.name}</span><input value={editor.name || ""} onChange={(event) => setEditor({ ...editor, name: event.target.value })} /></label>
        <div className="kui-dose-fields">
          <label><span>{c.amount}</span><input type="number" inputMode="decimal" min="0.001" max="100000" step={editor.doseUnit === "g" ? "0.1" : "1"} value={editor.doseAmount ?? ""} onChange={(event) => setEditor({ ...editor, doseAmount: event.target.value === "" ? null : Number(event.target.value) })} /></label>
          <label><span>{c.unit}</span><select value={editor.doseUnit || "mg"} onChange={(event) => setEditor({ ...editor, doseUnit: event.target.value as SupplementDoseUnit })}><option value="mg">mg</option><option value="g">g</option><option value="mcg">mcg</option></select></label>
          <small>{c.amountHint}</small>
        </div>
        <div className="kui-schedule-fields">
          <label><span>{c.time}</span><input type="time" value={editor.reminderTime || "15:00"} onChange={(event) => setEditor({ ...editor, reminderTime: event.target.value })} /></label>
          <label className="kui-inline-check"><span>{c.reminder}</span><input type="checkbox" checked={Boolean(editor.reminderEnabled)} onChange={(event) => setEditor({ ...editor, reminderEnabled: event.target.checked })} /></label>
        </div>
        <button className="kui-primary kui-editor-save" disabled={busy || !editor.name?.trim() || !dose} type="submit"><Save />{c.save}</button>
      </form>
    </div>,
    document.body,
  ) : null

  return <section className="kui-supplements">
    <header><p><KryvioGlyph name="supplement" size={22} />Kryvio Routine</p><h1>{c.title}</h1><span>{c.body}</span></header>
    <div className="kui-supplement-presets">
      {(["creatine", "vitamin_d", "protein_powder"] as const).map((key) => <button type="button" key={key} onClick={() => start(key)}><KryvioGlyph name={supplementGlyph(key, c.presets[key])} size={24} />{c.presets[key]}</button>)}
      <button className="kui-primary" type="button" onClick={() => start()}><Plus />{c.add}</button>
    </div>
    {editorDialog}
    <div className="kui-routine-list">{routines.length ? routines.map((routine) => {
      const status = today.find((item) => item.routine.id === routine.id)?.log?.status
      const label = formatSupplementDose(routine.doseAmount, routine.doseUnit) || routine.doseLabel
      return <article className={!routine.active ? "inactive" : ""} key={routine.id}>
        <div className="kui-routine-main"><span><KryvioGlyph name={supplementGlyph(routine.templateKey, routine.name)} size={34} /></span><div><strong>{routine.name}</strong><small><Clock3 />{routine.reminderTime}{label ? ` · ${label}` : ""}</small></div><button type="button" aria-label={c.edit} onClick={() => edit(routine)}><Edit3 /></button></div>
        <div className="kui-routine-actions"><button className={status === "taken" ? "active positive" : ""} disabled={busy || !routine.active} onClick={() => onLog(routine.id, "taken")}><Check />{c.taken}</button><button className={status === "skipped" ? "active" : ""} disabled={busy || !routine.active} onClick={() => onLog(routine.id, "skipped")}><SkipForward />{c.skipped}</button><button onClick={() => onUpdate(routine.id, { active: !routine.active })}><Bell />{routine.active ? c.active : c.inactive}</button><button aria-label={c.remove} onClick={() => onDelete(routine.id)}><Trash2 /></button></div>
      </article>
    }) : <p className="kui-empty-routine">{c.none}</p>}</div>
    <p className="kui-supplement-trust"><Bell />{c.privacy}</p>
  </section>
}

export function SupplementTodayPrompt({ locale, items, onOpen }: { locale: ProductLocale; items: SupplementToday[]; onOpen: () => void }) {
  const due = items.filter((item) => item.routine.active && !item.log)
  if (!due.length) return null
  const foundation = getFoundationCopy(locale)
  const label = foundation.common.supplementsDue
  const action = foundation.common.openSupplementRoutines
  const first = due[0].routine
  return <button className="kui-supplement-today" type="button" onClick={onOpen}><span><KryvioGlyph name={supplementGlyph(first.templateKey, first.name)} size={34} /></span><span><small>{label}</small><strong>{due.slice(0, 2).map((item) => item.routine.name).join(" · ")}{due.length > 2 ? ` +${due.length - 2}` : ""}</strong></span><b>{action}</b></button>
}
