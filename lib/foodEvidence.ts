import { normalizeFoodKey } from "@/lib/foodReconciliation"

export function visibleComponentsForReconciliation<T extends { name: string; role: string }>(
  items: T[],
  assumption: { ingredientKey: "added_oil" | "sauce" } | null,
) {
  if (!assumption) return items
  return items.filter((item) => {
    const key = normalizeFoodKey(item.name)
    if (assumption.ingredientKey === "added_oil") return !(item.role === "fat" && /oil|olivenol|olivenoel|zeytinyagi|cooking fat|kochfett|yag/.test(key))
    return !(item.role === "sauce" && /sauce|dressing|sos/.test(key))
  })
}

export function normalizeDetectedFoodComponents<T extends {
  name: string
  role: string
  estimatedGrams: number
  minGrams: number
  maxGrams: number
}>(
  items: T[],
  assumption: { ingredientKey: "added_oil" | "sauce" } | null,
) {
  return visibleComponentsForReconciliation(items, assumption)
    .filter((item) => !isNegligibleSeasoning(item))
    .map((item) => {
      const estimatedGrams = Math.max(1, item.estimatedGrams)
      return {
        ...item,
        estimatedGrams,
        minGrams: Math.max(1, Math.min(item.minGrams, estimatedGrams)),
        maxGrams: Math.max(estimatedGrams, item.maxGrams),
      }
    })
}

function isNegligibleSeasoning(item: { name: string; role: string; estimatedGrams: number }) {
  if (item.estimatedGrams > 3 || item.role !== "mixed") return false
  const key = normalizeFoodKey(item.name)
  return /pepper|black pepper|salt|seasoning|spice|herb|pfeffer|salz|gewurz|krauter|karabiber|tuz|baharat|otlar/.test(key)
}
