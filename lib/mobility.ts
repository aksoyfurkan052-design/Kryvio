import type { Locale, PlanTier, RecoveryState } from "@/lib/types"
import { resolveProductCapabilities } from "@kryvio/core"

export type MobilityMove = {
  id: string
  name: Record<Locale, string>
  cue: Record<Locale, string>
  seconds: number
}

export type MobilitySession = {
  id: string
  name: Record<Locale, string>
  reason: Record<Locale, string>
  durationMin: number
  adaptive: boolean
  moves: MobilityMove[]
}

const moves = {
  breathing: move("breathing", ["90/90 Atmung", "90/90 breathing", "90/90 nefes"], ["Lang ausatmen und Rippen ruhig senken.", "Exhale slowly and let the ribs settle.", "Yavaşça nefes ver ve kaburgaları rahatlat."], 60),
  catCow: move("cat-cow", ["Cat-Cow Flow", "Cat-cow flow", "Kedi-inek akışı"], ["Wirbelsäule langsam durch den vollen Bereich bewegen.", "Move the spine slowly through a comfortable range.", "Omurgayı rahat aralıkta yavaşça hareket ettir."], 60),
  hip: move("hip-switch", ["90/90 Hip Switch", "90/90 hip switch", "90/90 kalça geçişi"], ["Becken aufrecht halten, Bewegung kontrollieren.", "Keep the pelvis tall and control each switch.", "Kalçayı dik tut ve her geçişi kontrol et."], 75),
  ankle: move("ankle-rock", ["Ankle Rock", "Ankle rock", "Ayak bileği mobilitesi"], ["Knie über die Zehen führen, Ferse bleibt am Boden.", "Guide the knee over the toes while the heel stays down.", "Topuk yerdeyken dizi ayak parmaklarının üzerine götür."], 60),
  thoracic: move("thoracic-open", ["Thoracic Opener", "Thoracic opener", "Göğüs omurgası açma"], ["Rotation aus dem oberen Rücken, Hüfte bleibt stabil.", "Rotate through the upper back while the hips stay stable.", "Kalça sabitken üst sırttan dön."], 75),
  adductor: move("adductor-rock", ["Adductor Rock Back", "Adductor rock back", "İç bacak geriye salınım"], ["Nur bis zu einer ruhigen Dehnung zurücksetzen.", "Rock back only into a calm stretch.", "Sadece rahat bir esnemeye kadar geriye git."], 75),
  shoulder: move("shoulder-cars", ["Shoulder CARs", "Shoulder CARs", "Omuz kontrollü dönüş"], ["Kleine, langsame Kreise ohne Ausweichbewegung.", "Use slow circles without compensating through the ribs.", "Kaburgaları oynatmadan yavaş daireler çiz."], 60),
  hamstring: move("hamstring-floss", ["Hamstring Floss", "Hamstring floss", "Arka bacak akışı"], ["Spannung sanft aufbauen und wieder lösen.", "Build and release tension gently.", "Gerginliği nazikçe artır ve bırak."], 75),
  childPose: move("child-pose", ["Child's Pose Reset", "Child's pose reset", "Çocuk pozu reset"], ["Atmung verlangsamen und Schultern entspannen.", "Slow the breath and release the shoulders.", "Nefesi yavaşlat ve omuzları rahatlat."], 60),
}

export function buildMobilitySession(recovery: RecoveryState, plan: PlanTier): MobilitySession {
  const adaptive = resolveProductCapabilities({ plan }).adaptiveMobility
  if (!adaptive) {
    return {
      id: "free-warmup",
      name: trilingual("5-Minuten Warm-up", "5-minute warm-up", "5 dakikalık ısınma"),
      reason: trilingual("Feste Basis für freie Bewegung.", "A fixed foundation for comfortable movement.", "Rahat hareket için sabit temel."),
      durationMin: 5,
      adaptive: false,
      moves: [moves.catCow, moves.hip, moves.ankle, moves.shoulder],
    }
  }

  const low = recovery.band === "recovery"
  const balanced = recovery.band === "balanced"
  const selected = low
    ? [moves.breathing, moves.catCow, moves.hip, moves.thoracic, moves.adductor, moves.hamstring, moves.childPose]
    : balanced
      ? [moves.catCow, moves.hip, moves.ankle, moves.thoracic, moves.shoulder]
      : [moves.hip, moves.ankle, moves.thoracic, moves.shoulder]
  const durationMin = low ? 12 : balanced ? 8 : 6
  return {
    id: `adaptive-${recovery.band}`,
    name: trilingual(low ? "Recovery Mobility" : "Adaptive Mobility", low ? "Recovery mobility" : "Adaptive mobility", low ? "Toparlanma mobilitesi" : "Adaptif mobilite"),
    reason: low
      ? trilingual("Recovery ist reduziert. Heute lösen wir Spannung ohne zusätzliche Belastung.", "Recovery is reduced. Release tension without adding training load.", "Toparlanma düşük. Ek yük oluşturmadan gerginliği azalt.")
      : trilingual("Die Einheit passt Dauer und Fokus an deine heutige Recovery an.", "Duration and focus match today's recovery.", "Süre ve odak bugünkü toparlanmana uyar."),
    durationMin,
    adaptive: true,
    moves: scaleMoves(selected, durationMin * 60),
  }
}

function scaleMoves(source: MobilityMove[], targetSeconds: number) {
  const total = source.reduce((sum, item) => sum + item.seconds, 0)
  return source.map((item) => ({ ...item, seconds: Math.max(45, Math.round(item.seconds * targetSeconds / total)) }))
}

function move(id: string, name: [string, string, string], cue: [string, string, string], seconds: number): MobilityMove {
  return { id, name: trilingual(...name), cue: trilingual(...cue), seconds }
}

function trilingual(de: string, en: string, tr: string): Record<Locale, string> {
  return { de, en, tr }
}
