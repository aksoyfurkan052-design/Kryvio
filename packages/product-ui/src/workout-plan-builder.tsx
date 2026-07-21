"use client"

import { ArrowDown, ArrowUp, Dumbbell, Plus, Trash2 } from "lucide-react"
import { moveWorkoutExerciseDraft, normalizeWorkoutExerciseDraft, type ProductLocale, type WorkoutExerciseDraft } from "@kryvio/core"

const copy = {
  de: { title: "Übungen", add: "Übung hinzufügen", exercise: "Übung", name: "Name", sets: "Sätze", reps: "Wdh.", weight: "Gewicht", rpe: "RPE", up: "Nach oben", down: "Nach unten", remove: "Übung entfernen", empty: "Füge mindestens eine Übung hinzu." },
  en: { title: "Exercises", add: "Add exercise", exercise: "Exercise", name: "Name", sets: "Sets", reps: "Reps", weight: "Weight", rpe: "RPE", up: "Move up", down: "Move down", remove: "Remove exercise", empty: "Add at least one exercise." },
  tr: { title: "Egzersizler", add: "Egzersiz ekle", exercise: "Egzersiz", name: "Ad", sets: "Set", reps: "Tekrar", weight: "Ağırlık", rpe: "RPE", up: "Yukarı taşı", down: "Aşağı taşı", remove: "Egzersizi kaldır", empty: "En az bir egzersiz ekle." },
} as const

export function WorkoutPlanBuilder({ locale, value, onChange, disabled = false }: {
  locale: ProductLocale
  value: WorkoutExerciseDraft[]
  onChange: (value: WorkoutExerciseDraft[]) => void
  disabled?: boolean
}) {
  const c = copy[locale]
  const replace = (index: number, draft: WorkoutExerciseDraft) => onChange(value.map((item, itemIndex) => itemIndex === index ? draft : item))
  const update = <Key extends keyof WorkoutExerciseDraft>(index: number, key: Key, nextValue: WorkoutExerciseDraft[Key]) => replace(index, { ...value[index], [key]: nextValue })
  const normalize = (index: number) => replace(index, normalizeWorkoutExerciseDraft(value[index]))

  return <section className="kui-workout-builder" aria-labelledby="workout-builder-title">
    <div className="kui-workout-builder-heading"><span id="workout-builder-title"><Dumbbell />{c.title}</span><small>{value.length}</small></div>
    {value.length === 0 && <p className="kui-workout-builder-empty">{c.empty}</p>}
    <div className="kui-workout-builder-list">
      {value.map((draft, index) => <article className="kui-exercise-draft" key={draft.id}>
        <header><span>{index + 1}</span><strong>{draft.name || `${c.exercise} ${index + 1}`}</strong><div>
          <button type="button" aria-label={c.up} title={c.up} disabled={disabled || index === 0} onClick={() => onChange(moveWorkoutExerciseDraft(value, index, index - 1))}><ArrowUp /></button>
          <button type="button" aria-label={c.down} title={c.down} disabled={disabled || index === value.length - 1} onClick={() => onChange(moveWorkoutExerciseDraft(value, index, index + 1))}><ArrowDown /></button>
          <button type="button" aria-label={c.remove} title={c.remove} disabled={disabled} onClick={() => onChange(value.filter((_, itemIndex) => itemIndex !== index))}><Trash2 /></button>
        </div></header>
        <label className="kui-exercise-name"><span>{c.name}</span><input value={draft.name} disabled={disabled} onChange={(event) => update(index, "name", event.target.value)} onBlur={() => normalize(index)} required /></label>
        <div className="kui-exercise-fields">
          <NumberField label={c.sets} value={draft.sets} min={1} max={10} step={1} disabled={disabled} onChange={(next) => update(index, "sets", next)} onBlur={() => normalize(index)} />
          <NumberField label={c.reps} value={draft.reps} min={1} max={100} step={1} disabled={disabled} onChange={(next) => update(index, "reps", next)} onBlur={() => normalize(index)} />
          <NumberField label={`${c.weight} (kg)`} value={draft.weightKg} min={0} max={1000} step={0.5} disabled={disabled} onChange={(next) => update(index, "weightKg", next)} onBlur={() => normalize(index)} />
          <NumberField label={c.rpe} value={draft.rpe} min={1} max={10} step={0.5} disabled={disabled} onChange={(next) => update(index, "rpe", next)} onBlur={() => normalize(index)} />
        </div>
      </article>)}
    </div>
    <button className="kui-workout-add" type="button" disabled={disabled} onClick={() => onChange([...value, normalizeWorkoutExerciseDraft()])}><Plus />{c.add}</button>
  </section>
}

function NumberField({ label, value, min, max, step, disabled, onChange, onBlur }: { label: string; value: number; min: number; max: number; step: number; disabled: boolean; onChange: (value: number) => void; onBlur: () => void }) {
  return <label><span>{label}</span><input type="number" inputMode="decimal" value={value} min={min} max={max} step={step} disabled={disabled} onChange={(event) => onChange(Number(event.target.value))} onBlur={onBlur} /></label>
}
