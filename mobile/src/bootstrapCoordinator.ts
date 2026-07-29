export type BootstrapCoordinatorInput<TCache, TNetwork> = {
  key: string
  readCache: () => Promise<TCache | null>
  loadNetwork: () => Promise<TNetwork>
  isCurrent: () => boolean
  onCache: (cache: TCache) => void
}

type ActiveFlight<T> = { key: string; promise: Promise<T> }

export class BootstrapCoordinator {
  private flight: ActiveFlight<unknown> | null = null

  run<TCache, TNetwork>(input: BootstrapCoordinatorInput<TCache, TNetwork>): Promise<TNetwork> {
    if (this.flight?.key === input.key) return this.flight.promise as Promise<TNetwork>

    const promise = this.execute(input)
    this.flight = { key: input.key, promise }
    const clear = () => {
      if (this.flight?.promise === promise) this.flight = null
    }
    void promise.then(clear, clear)
    return promise
  }

  clear() {
    this.flight = null
  }

  private async execute<TCache, TNetwork>(input: BootstrapCoordinatorInput<TCache, TNetwork>) {
    let networkSucceeded = false
    let networkRequest: Promise<TNetwork>
    try {
      networkRequest = input.loadNetwork()
    } catch (error) {
      networkRequest = Promise.reject(error)
    }
    const networkOutcome = networkRequest
      .then(
        (value) => {
          networkSucceeded = true
          return { ok: true as const, value }
        },
        (error: unknown) => {
          return { ok: false as const, error }
        },
      )

    const cache = await input.readCache().catch(() => null)
    if (cache && !networkSucceeded && input.isCurrent()) input.onCache(cache)

    const outcome = await networkOutcome
    if (!outcome.ok) throw outcome.error
    return outcome.value
  }
}
