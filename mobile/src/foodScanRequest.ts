export class FoodScanRequestIdentity {
  private current: { image: string; requestId: string } | null = null

  forImage(image: string) {
    if (!image) throw new Error("food_scan_image_required")
    if (this.current?.image === image) return this.current.requestId
    const requestId = crypto.randomUUID()
    this.current = { image, requestId }
    return requestId
  }

  clear() {
    this.current = null
  }
}
