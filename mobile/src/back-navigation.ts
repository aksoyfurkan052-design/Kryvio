export const nativeBackLayers = ["picker", "camera", "sheet", "modal", "fullscreen", "detail"] as const

export type NativeBackLayer = (typeof nativeBackLayers)[number]
export type NativeBackHandler = () => void | boolean | Promise<void | boolean>

type Entry = {
  id: number
  layer: NativeBackLayer
  handler: NativeBackHandler
}

const priority = new Map(nativeBackLayers.map((layer, index) => [layer, nativeBackLayers.length - index]))

export class NativeBackDispatcher {
  private entries = new Map<number, Entry>()
  private nextId = 1
  private dispatching = false

  register(layer: NativeBackLayer, handler: NativeBackHandler) {
    const id = this.nextId
    this.nextId += 1
    this.entries.set(id, { id, layer, handler })
    return () => { this.entries.delete(id) }
  }

  async dispatch() {
    if (this.dispatching) return true
    const entry = [...this.entries.values()].sort((left, right) => {
      const layerDifference = (priority.get(right.layer) ?? 0) - (priority.get(left.layer) ?? 0)
      return layerDifference || right.id - left.id
    })[0]
    if (!entry) return false
    this.dispatching = true
    try {
      const result = await entry.handler()
      return result !== false
    } finally {
      this.dispatching = false
    }
  }

  clear() {
    this.entries.clear()
    this.dispatching = false
  }

  activeLayer() {
    return [...this.entries.values()].sort((left, right) => {
      const layerDifference = (priority.get(right.layer) ?? 0) - (priority.get(left.layer) ?? 0)
      return layerDifference || right.id - left.id
    })[0]?.layer ?? null
  }
}

export const nativeBackDispatcher = new NativeBackDispatcher()

