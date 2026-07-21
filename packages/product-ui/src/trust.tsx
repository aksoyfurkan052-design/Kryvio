import { ShieldAlert, ShieldCheck, Sparkles } from "lucide-react"
import type { ProductLocale } from "@kryvio/core"
import { getFoundationCopy } from "./foundation-copy"

const aiNotice = {
  de: "Wichtiger Hinweis: Kryvio dient ausschließlich Wellness- und Fitnesszwecken. Die KI-generierten Analysen ersetzen keine medizinische, therapeutische oder fachliche Beratung. KI-Ergebnisse können ungenau sein. Bitte triff keine gesundheitlichen Entscheidungen auf Basis dieser App.",
  en: "Important: Kryvio is intended solely for wellness and fitness purposes. AI-generated analyses do not replace medical, therapeutic, or professional advice. AI results may be inaccurate. Do not make health decisions based on this app.",
  tr: "Önemli uyarı: Kryvio yalnızca zindelik ve fitness amaçlıdır. Yapay zeka tarafından oluşturulan analizler tıbbi, terapötik veya uzman tavsiyesinin yerini tutmaz. Yapay zeka sonuçları hatalı olabilir. Bu uygulamaya dayanarak sağlık kararı vermeyin.",
} as const

export function AiSafetyNotice({ locale, compact = false }: { locale: ProductLocale; compact?: boolean }) {
  return <aside className={`kui-ai-notice ${compact ? "kui-ai-notice-compact" : ""}`.trim()} role="note">
    <ShieldAlert aria-hidden="true" />
    <p>{aiNotice[locale]}</p>
  </aside>
}

const recoveryNotice = {
  de: "Dieser Wert beschreibt deine aktuelle Trainingsbereitschaft und ist keine medizinische Bewertung.",
  en: "This value describes your current training readiness and is not a medical assessment.",
  tr: "Bu değer mevcut antrenman hazırlığını açıklar ve tıbbi bir değerlendirme değildir.",
} as const

export function RecoverySafetyNotice({ locale, compact = false }: { locale: ProductLocale; compact?: boolean }) {
  return <aside className={`kui-ai-notice kui-recovery-notice ${compact ? "kui-ai-notice-compact" : ""}`.trim()} role="note">
    <ShieldCheck aria-hidden="true" />
    <p>{recoveryNotice[locale]}</p>
  </aside>
}

export function AiProcessingState({ locale, label }: { locale: ProductLocale; label?: string }) {
  const fallback = getFoundationCopy(locale).common.analyzingData
  return <div className="kui-ai-processing" role="status" aria-live="polite"><Sparkles aria-hidden="true" /><span>{label || fallback}</span></div>
}
