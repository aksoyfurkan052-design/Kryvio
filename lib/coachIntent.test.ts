import { describe, expect, it } from "vitest"
import { coachOutputMatchesIntent, detectCoachIntent } from "./coachIntent"

describe("coach intent", () => {
  it.each([
    ["How should I train today?", "training"],
    ["Wie soll ich heute trainieren?", "training"],
    ["Bugün nasıl antrenman yapmalıyım?", "training"],
    ["What should I eat for my protein gap?", "nutrition"],
    ["Was beeinflusst meine Erholung?", "recovery"],
    ["HRV ve uyku ne anlama geliyor?", "recovery"],
    ["What should change today?", "general"],
  ] as const)("classifies %s", (message, expected) => {
    expect(detectCoachIntent(message)).toBe(expected)
  })

  it("rejects a nutrition action for a training question", () => {
    expect(coachOutputMatchesIntent("training", ["open_nutrition"])).toBe(false)
    expect(coachOutputMatchesIntent("training", ["start_workout"])).toBe(true)
  })

  it("requires nutrition questions to lead to nutrition", () => {
    expect(coachOutputMatchesIntent("nutrition", ["start_workout"])).toBe(false)
    expect(coachOutputMatchesIntent("nutrition", ["open_nutrition"])).toBe(true)
  })
})
