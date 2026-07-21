import type { ExerciseMedia } from "@kryvio/core"

const readyMediaIds = new Set(String(process.env.NEXT_PUBLIC_EXERCISE_MEDIA_READY || "").split(",").map((value) => value.trim()).filter(Boolean))
const storageBaseUrl = String(process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "")

export const exerciseMediaCatalog: ExerciseMedia[] = [
  guide("barbell-back-squat", "Barbell Back Squat", ["squat", "kniebeuge", "barbell squat"], {
    de: ["Füße stabil in den Boden schrauben.", "Knie folgen der Fußlinie.", "Rumpf fest, kontrolliert aus der Tiefe drücken."],
    en: ["Anchor both feet into the floor.", "Keep knees tracking over the feet.", "Brace, reach depth with control, then drive up."],
    tr: ["Ayaklarını zemine sabitle.", "Dizleri ayak yönünde takip ettir.", "Merkezi sıkı tut ve kontrollü şekilde yüksel."],
  }),
  guide("barbell-bench-press", "Barbell Bench Press", ["bench press", "bankdrücken", "bankdruecken"], {
    de: ["Schulterblätter hinten und unten fixieren.", "Unterarme unten möglichst senkrecht halten.", "Stange kontrolliert absenken und gleichmäßig drücken."],
    en: ["Set shoulder blades back and down.", "Keep forearms close to vertical at the bottom.", "Lower with control and press evenly."],
    tr: ["Kürek kemiklerini geriye ve aşağıya sabitle.", "Alt pozisyonda ön kolları dik tut.", "Barı kontrollü indir ve dengeli it."],
  }),
  guide("romanian-deadlift", "Romanian Deadlift", ["rdl", "romanian deadlift", "rumänisches kreuzheben", "rumaenisches kreuzheben"], {
    de: ["Hüfte weit nach hinten schieben.", "Stange dicht an den Beinen führen.", "Nur so tief gehen, wie der Rücken neutral bleibt."],
    en: ["Push the hips back.", "Keep the bar close to the legs.", "Stop before the spine loses its neutral position."],
    tr: ["Kalçayı geriye gönder.", "Barı bacaklara yakın tut.", "Omurga nötr kaldığı sürece alçal."],
  }),
  guide("seated-cable-row", "Seated Cable Row", ["cable row", "kabelrudern", "seated row", "rudern"], {
    de: ["Brustbein ruhig anheben.", "Ellbogen nach hinten statt nach oben ziehen.", "Gewicht kontrolliert in die Streckung zurückführen."],
    en: ["Keep the chest tall and still.", "Drive elbows back rather than up.", "Return to full reach under control."],
    tr: ["Göğsü dik ve sabit tut.", "Dirsekleri yukarı değil geriye çek.", "Ağırlığı kontrollü şekilde uzat."],
  }),
  guide("lat-pulldown", "Lat Pulldown", ["lat pulldown", "latziehen", "lat pull down"], {
    de: ["Rippen unten und Rumpf stabil halten.", "Ellbogen in Richtung Hüfte ziehen.", "Oben vollständig, aber kontrolliert strecken."],
    en: ["Keep ribs down and torso stable.", "Pull elbows toward the hips.", "Reach fully overhead without losing control."],
    tr: ["Kaburgaları aşağıda ve gövdeyi sabit tut.", "Dirsekleri kalçaya doğru çek.", "Üstte kontrolü kaybetmeden tam uzan."],
  }),
  guide("overhead-press", "Overhead Press", ["shoulder press", "schulterdrücken", "schulterdruecken", "overhead press"], {
    de: ["Gesäß und Rumpf fest anspannen.", "Stange nah am Gesicht nach oben führen.", "Oben stabil abschließen, ohne ins Hohlkreuz zu fallen."],
    en: ["Brace glutes and trunk.", "Press the bar close to the face.", "Finish stacked overhead without overextending."],
    tr: ["Kalça ve merkezi sıkı tut.", "Barı yüze yakın bir hatla kaldır.", "Bel boşluğunu artırmadan tepede sabitle."],
  }),
  guide("bulgarian-split-squat", "Bulgarian Split Squat", ["bulgarian split squat", "bulgarische kniebeuge", "split squat"], {
    de: ["Vorderen Fuß vollständig belasten.", "Becken gerade nach unten führen.", "Mit kontrolliertem Kniepfad aus dem Vorderbein drücken."],
    en: ["Load the full front foot.", "Lower the hips straight down.", "Drive through the front leg with controlled knee tracking."],
    tr: ["Öndeki ayağın tamamına bas.", "Kalçayı düz aşağı indir.", "Dizi kontrollü izleyerek ön bacaktan yüksel."],
  }),
  guide("leg-curl", "Leg Curl", ["leg curl", "beinbeuger", "lying leg curl", "seated leg curl"], {
    de: ["Becken fest an der Auflage halten.", "Ferse kontrolliert zum Gesäß ziehen.", "In der Streckung Spannung behalten."],
    en: ["Keep the hips anchored to the pad.", "Curl the heel with control.", "Maintain tension as the knee extends."],
    tr: ["Kalçayı mindere sabitle.", "Topuğu kontrollü şekilde çek.", "Diz açılırken gerilimi koru."],
  }),
]

export function findExerciseMedia(name: string) {
  const target = normalize(name)
  return exerciseMediaCatalog.find((item) => [item.exerciseName, ...item.aliases].some((value) => normalize(value) === target))
}

function guide(id: string, exerciseName: string, aliases: string[], cues: ExerciseMedia["cues"]): ExerciseMedia {
  const ready = readyMediaIds.has(id) && Boolean(storageBaseUrl)
  return {
    id,
    exerciseName,
    aliases,
    status: ready ? "ready" : "awaiting_footage",
    videoUrl: ready ? `${storageBaseUrl}/storage/v1/object/public/exercise-media/${id}.mp4` : null,
    posterUrl: null,
    objectPath: `${id}.mp4`,
    durationSeconds: 8,
    cues,
  }
}

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()
}
