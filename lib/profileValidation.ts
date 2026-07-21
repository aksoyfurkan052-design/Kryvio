export type ProfileValidationInput = {
  name: string
  age: number
  heightCm: number
  weightKg: number
  targetWeightKg: number
  trainingExperienceMonths: number
}

export type ProfileValidationField = keyof ProfileValidationInput

export function validateProfileDraft(input: ProfileValidationInput): ProfileValidationField | null {
  if (!input.name.trim() || input.name.trim().length > 80) return "name"
  if (!integerInRange(input.age, 18, 90)) return "age"
  if (!inRange(input.heightCm, 120, 230)) return "heightCm"
  if (!inRange(input.weightKg, 35, 300)) return "weightKg"
  if (!inRange(input.targetWeightKg, 35, 300)) return "targetWeightKg"
  if (!integerInRange(input.trainingExperienceMonths, 0, 600)) return "trainingExperienceMonths"
  return null
}

function inRange(value: number, minimum: number, maximum: number) {
  return Number.isFinite(value) && value >= minimum && value <= maximum
}

function integerInRange(value: number, minimum: number, maximum: number) {
  return Number.isInteger(value) && inRange(value, minimum, maximum)
}
