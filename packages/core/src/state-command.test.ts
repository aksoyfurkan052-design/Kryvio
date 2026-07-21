import { describe, expect, it, vi } from "vitest"
import { applyStateCommand } from "./state-command"

describe("applyStateCommand", () => {
  it("commits a concrete next state once so Strict Mode cannot replay persistence", () => {
    const commit = vi.fn()
    const persist = vi.fn()

    const transition = applyStateCommand<number, { delta: number }>(1, { delta: 2 }, (state, action) => state + action.delta, commit)
    persist(transition)

    expect(commit).toHaveBeenCalledOnce()
    expect(commit).toHaveBeenCalledWith(3)
    expect(typeof commit.mock.calls[0][0]).not.toBe("function")
    expect(persist).toHaveBeenCalledOnce()
    expect(transition).toEqual({ previous: 1, next: 3, action: { delta: 2 } })
  })
})
