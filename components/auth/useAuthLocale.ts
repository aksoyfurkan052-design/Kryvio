"use client"

import { useEffect, useState } from "react"
import { persistLocale, readStoredLocale } from "@/lib/localePreference"
import type { Locale } from "@/lib/types"

export function useAuthLocale() {
  const [locale, setLocale] = useState<Locale>("en")

  useEffect(() => {
    const stored = readStoredLocale()
    setLocale(stored)
    persistLocale(stored)
  }, [])

  function updateLocale(next: Locale) {
    setLocale(next)
    persistLocale(next)
  }

  return { locale, updateLocale }
}
