import type { SupplementTemplateKey } from "@kryvio/core"
import type { KryvioGlyphName } from "./icons"

export function supplementGlyph(templateKey: SupplementTemplateKey = "custom", name = ""): KryvioGlyphName {
  if (templateKey === "creatine") return "creatine"
  if (templateKey === "vitamin_d") return "vitaminD"
  if (templateKey === "protein_powder") return "proteinPowder"

  const value = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  if (/creatine|kreatin/.test(value)) return "creatine"
  if (/omega\s*-?\s*3|fish\s*oil|fischol|balik\s*yagi/.test(value)) return "supplementOmega3"
  if (/magnesium|zinc|zink|calcium|kalzium|potassium|kalium|mineral|iron|eisen/.test(value)) return "minerals"
  if (/collagen|kollagen|kolajen/.test(value)) return "collagen"
  if (/pre\s*-?\s*workout|caffeine|koffein|booster|energy/.test(value)) return "preWorkout"
  if (/drop|tropfen|liquid|damla|\boil\b|\bol\b/.test(value)) return "supplementDrops"
  if (/protein|whey|casein|eiweiss/.test(value)) return "proteinPowder"
  if (/vitamin|multi/.test(value)) return "multivitamin"
  return "supplement"
}
