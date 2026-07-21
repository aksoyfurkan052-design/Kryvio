import {
  formatNumber,
  normalizeRecommendationCandidate,
  type ProductLocale,
  type RankedRecommendation,
  type RecommendationCategory,
  type RecommendationEvidence,
} from "@kryvio/core"

export interface RecommendationPresentation {
  title: string
  summary: string
  evidenceLines: string[]
  route: string
  category: RecommendationCategory
}

const copy = {
  de: {
    titles: {
      decisionTrain: "Empfohlenes Training öffnen",
      decisionFuel: "Ernährungslücke schließen",
      decisionRecover: "Erholung heute priorisieren",
      decisionCheckIn: "30-Sekunden-Check-in durchführen",
      decisionConnectHealth: "Aktuelle Health-Signale verbinden",
      decisionPauseTraining: "Training pausieren und Angaben prüfen",
      decisionReviewToday: "Tagesplan prüfen",
    },
    summaries: {
      reasonSleepSupport: "Dein Schlaf unterstützt den heutigen Plan.",
      reasonSleepLow: "Wenig Schlaf spricht für einen kontrollierten Tag.",
      reasonStressHigh: "Dein Check-in zeigt erhöhten Stress.",
      reasonStressStable: "Dein gemeldeter Stress liegt im mittleren Bereich.",
      reasonSorenessHigh: "Starker Muskelkater begrenzt heute die Belastung.",
      reasonCheckInMissing: "Ein kurzer Check-in schließt die wichtigsten Datenlücken.",
      reasonRecoveryPriority: "Erholung und Mobility haben heute Vorrang.",
      reasonNutritionGap: "Deine aktuelle Energie- oder Proteinlücke ist die nächste sinnvolle Aktion.",
      reasonReadyProgress: "Die verfügbaren Signale erlauben kontrollierten Fortschritt.",
      reasonControlledTraining: "Heute passt kontrolliertes Training besser als maximale Belastung.",
      decisionEvidenceSummary: "Die Empfehlung basiert auf deinen aktuellen, verfügbaren Signalen.",
    },
    categoryFallback: {
      safety: "Kryvio gibt auf Basis deiner Angaben heute keine normale Trainingsanweisung.",
      data: "Für eine zuverlässigere Entscheidung fehlen aktuelle Signale.",
      recovery: "Deine aktuellen Erholungssignale sprechen für einen kontrollierten Tag.",
      training: "Dein heutiger Trainingsvorschlag berücksichtigt die verfügbaren Erholungssignale.",
      nutrition: "Deine verbleibenden Tagesziele bestimmen den nächsten Ernährungsschritt.",
      routine: "Eine offene Routine ist der nächste sinnvolle Schritt.",
    },
    labels: {
      sleep: "Schlaf",
      hrv: "HRV",
      restingHeartRate: "Ruhepuls",
      steps: "Schritte",
      activeEnergy: "Aktive Energie",
      weight: "Gewicht",
      trainingLoad: "Trainingslast",
      energy: "Energie",
      stress: "Stress",
      soreness: "Muskelkater",
      calories: "Kalorien offen",
      protein: "Protein offen",
      missing: "Fehlende Signale",
    },
    units: { hours: "Std.", minutes: "Min.", score: "von 5" },
  },
  en: {
    titles: {
      decisionTrain: "Open recommended training",
      decisionFuel: "Close the nutrition gap",
      decisionRecover: "Prioritize recovery today",
      decisionCheckIn: "Complete the 30-second check-in",
      decisionConnectHealth: "Connect current health signals",
      decisionPauseTraining: "Pause training and review your input",
      decisionReviewToday: "Review today's plan",
    },
    summaries: {
      reasonSleepSupport: "Your sleep supports today's plan.",
      reasonSleepLow: "Limited sleep points to a controlled day.",
      reasonStressHigh: "Your check-in shows elevated stress.",
      reasonStressStable: "Your reported stress is in the middle range.",
      reasonSorenessHigh: "High soreness limits today's load.",
      reasonCheckInMissing: "A short check-in closes the most important data gaps.",
      reasonRecoveryPriority: "Recovery and mobility take priority today.",
      reasonNutritionGap: "Your current energy or protein gap is the next useful action.",
      reasonReadyProgress: "Available signals support controlled progression.",
      reasonControlledTraining: "Controlled training fits better than maximum load today.",
      decisionEvidenceSummary: "The recommendation is based on your current available signals.",
    },
    categoryFallback: {
      safety: "Based on your input, Kryvio is not giving a normal training instruction today.",
      data: "Current signals are missing for a more reliable decision.",
      recovery: "Your current recovery signals point to a controlled day.",
      training: "Today's training suggestion uses the recovery signals currently available.",
      nutrition: "Your remaining daily targets determine the next nutrition step.",
      routine: "An open routine is the next useful step.",
    },
    labels: {
      sleep: "Sleep",
      hrv: "HRV",
      restingHeartRate: "Resting HR",
      steps: "Steps",
      activeEnergy: "Active energy",
      weight: "Weight",
      trainingLoad: "Training load",
      energy: "Energy",
      stress: "Stress",
      soreness: "Soreness",
      calories: "Calories remaining",
      protein: "Protein remaining",
      missing: "Missing signals",
    },
    units: { hours: "h", minutes: "min", score: "of 5" },
  },
  tr: {
    titles: {
      decisionTrain: "Önerilen antrenmanı aç",
      decisionFuel: "Beslenme açığını kapat",
      decisionRecover: "Bugün toparlanmayı önceliklendir",
      decisionCheckIn: "30 saniyelik check-in'i tamamla",
      decisionConnectHealth: "Güncel sağlık sinyallerini bağla",
      decisionPauseTraining: "Antrenmana ara ver ve bilgilerini kontrol et",
      decisionReviewToday: "Bugünün planını kontrol et",
    },
    summaries: {
      reasonSleepSupport: "Uykun bugünkü planı destekliyor.",
      reasonSleepLow: "Sınırlı uyku kontrollü bir güne işaret ediyor.",
      reasonStressHigh: "Check-in yüksek stres gösteriyor.",
      reasonStressStable: "Bildirdiğin stres orta aralıkta.",
      reasonSorenessHigh: "Yüksek kas ağrısı bugünkü yükü sınırlıyor.",
      reasonCheckInMissing: "Kısa bir check-in en önemli veri boşluklarını kapatır.",
      reasonRecoveryPriority: "Bugün toparlanma ve mobility öncelikli.",
      reasonNutritionGap: "Enerji veya protein açığın sıradaki anlamlı adım.",
      reasonReadyProgress: "Mevcut sinyaller kontrollü ilerlemeyi destekliyor.",
      reasonControlledTraining: "Bugün kontrollü antrenman maksimum yükten daha uygun.",
      decisionEvidenceSummary: "Öneri mevcut güncel sinyallerine dayanır.",
    },
    categoryFallback: {
      safety: "Kryvio, verdiğin bilgilere göre bugün normal bir antrenman yönlendirmesi yapmıyor.",
      data: "Daha güvenilir bir karar için güncel sinyaller eksik.",
      recovery: "Güncel toparlanma sinyallerin kontrollü bir güne işaret ediyor.",
      training: "Bugünkü antrenman önerisi mevcut toparlanma sinyallerini dikkate alır.",
      nutrition: "Kalan günlük hedeflerin sıradaki beslenme adımını belirler.",
      routine: "Açık bir rutin sıradaki anlamlı adım.",
    },
    labels: {
      sleep: "Uyku",
      hrv: "HRV",
      restingHeartRate: "Dinlenik nabız",
      steps: "Adım",
      activeEnergy: "Aktif enerji",
      weight: "Kilo",
      trainingLoad: "Antrenman yükü",
      energy: "Enerji",
      stress: "Stres",
      soreness: "Kas ağrısı",
      calories: "Kalan kalori",
      protein: "Kalan protein",
      missing: "Eksik sinyaller",
    },
    units: { hours: "sa", minutes: "dk", score: "5 üzerinden" },
  },
} as const

const allowedRoute = /^\/(?:dashboard|nutrition|workouts|recovery|connect|supplements)(?:[/?#].*)?$/

export function recommendationPresentation(locale: ProductLocale, recommendation: RankedRecommendation): RecommendationPresentation {
  const c = copy[locale]
  const normalized = normalizeRecommendationCandidate(recommendation)
  const title = c.titles[normalized.titleKey as keyof typeof c.titles] ?? c.titles.decisionReviewToday
  const summary = c.summaries[normalized.summaryKey as keyof typeof c.summaries] ?? c.categoryFallback[normalized.category]
  const evidenceLines = normalized.evidence
    .filter((evidence) => evidence.value !== null && Number.isFinite(evidence.value))
    .map((evidence) => formatEvidence(locale, evidence))
    .filter((line): line is string => Boolean(line))

  if (normalized.missingSignals.length && evidenceLines.length < 4) {
    const missing = normalized.missingSignals
      .slice(0, 3)
      .map((signal) => c.labels[signal])
      .join(", ")
    evidenceLines.push(`${c.labels.missing}: ${missing}`)
  }

  return {
    title,
    summary,
    evidenceLines: evidenceLines.slice(0, 4),
    route: allowedRoute.test(normalized.primaryAction.route) ? normalized.primaryAction.route : "/dashboard",
    category: normalized.category,
  }
}

function formatEvidence(locale: ProductLocale, evidence: RecommendationEvidence) {
  if (evidence.value === null || !Number.isFinite(evidence.value)) return null
  const c = copy[locale]
  const label = c.labels[evidence.signal]
  const value = evidence.value

  if (evidence.signal === "sleep") {
    const totalMinutes = Math.max(0, Math.round(value))
    const hours = Math.floor(totalMinutes / 60)
    const minutes = totalMinutes % 60
    return `${label}: ${hours} ${c.units.hours}${minutes ? ` ${minutes} ${c.units.minutes}` : ""}`
  }
  if (evidence.signal === "stress" || evidence.signal === "soreness" || evidence.signal === "energy") {
    return `${label}: ${formatNumber(value, locale, { maximumFractionDigits: 1 })} ${c.units.score}`
  }
  if (evidence.signal === "steps") {
    return `${label}: ${formatNumber(value, locale, { maximumFractionDigits: 0 })}`
  }
  if (evidence.signal === "restingHeartRate") {
    return `${label}: ${formatNumber(value, locale, { maximumFractionDigits: 0 })} bpm`
  }
  if (evidence.signal === "hrv") {
    return `${label}: ${formatNumber(value, locale, { maximumFractionDigits: 1 })} ms`
  }
  if (evidence.signal === "weight") {
    return `${label}: ${formatNumber(value, locale, { maximumFractionDigits: 1 })} kg`
  }
  if (evidence.signal === "protein") {
    return `${label}: ${formatNumber(value, locale, { maximumFractionDigits: 0 })} g`
  }
  if (evidence.signal === "calories" || evidence.signal === "activeEnergy") {
    return `${label}: ${formatNumber(value, locale, { maximumFractionDigits: 0 })} kcal`
  }
  return `${label}: ${formatNumber(value, locale, { maximumFractionDigits: 0 })}`
}
