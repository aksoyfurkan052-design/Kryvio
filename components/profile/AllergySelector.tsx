"use client"

import type { Locale } from "@/lib/types"

const options = ["milk", "egg", "peanut", "tree_nuts", "soy", "gluten", "fish", "shellfish", "sesame"] as const
const labels = {
  de: { title: "Allergien und Unverträglichkeiten", warning: "Kryvio filtert Vorschläge, garantiert aber keine Allergenfreiheit oder medizinische Eignung.", milk: "Milch", egg: "Ei", peanut: "Erdnuss", tree_nuts: "Schalenfrüchte", soy: "Soja", gluten: "Gluten", fish: "Fisch", shellfish: "Krustentiere", sesame: "Sesam" },
  en: { title: "Allergies and intolerances", warning: "Kryvio filters suggestions but never guarantees allergen safety or medical suitability.", milk: "Milk", egg: "Egg", peanut: "Peanut", tree_nuts: "Tree nuts", soy: "Soy", gluten: "Gluten", fish: "Fish", shellfish: "Shellfish", sesame: "Sesame" },
  tr: { title: "Alerjiler ve intoleranslar", warning: "Kryvio önerileri filtreler ancak alerjen güvenliği veya tıbbi uygunluk garantisi vermez.", milk: "Süt", egg: "Yumurta", peanut: "Yer fıstığı", tree_nuts: "Sert kabuklu yemiş", soy: "Soya", gluten: "Gluten", fish: "Balık", shellfish: "Kabuklu deniz ürünü", sesame: "Susam" },
} as const

export function AllergySelector({ locale, value, onChange }: { locale: Locale; value: string[]; onChange: (value: string[]) => void }) {
  const c = labels[locale]
  const selected = new Set(value)
  return <fieldset className="rounded-lg border border-white/[0.09] p-4">
    <legend className="px-1 text-xs font-semibold uppercase text-white/38">{c.title}</legend>
    <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-3">{options.map((option) => <label key={option} className="flex min-h-11 items-center gap-2 rounded-lg border border-white/[0.08] px-3 text-sm font-medium text-white/58"><input type="checkbox" checked={selected.has(option)} onChange={() => onChange(selected.has(option) ? value.filter((item) => item !== option) : [...value, option])} className="h-4 w-4 accent-[#d8d4cb]" /><span>{c[option]}</span></label>)}</div>
    <p className="mt-3 text-xs font-medium leading-5 text-white/34">{c.warning}</p>
  </fieldset>
}
