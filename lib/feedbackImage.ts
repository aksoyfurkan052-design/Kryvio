export async function sanitizeFeedbackScreenshot(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("invalid_image")
  const bitmap = await createImageBitmap(file)
  try {
    const scale = Math.min(1, 1440 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement("canvas")
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext("2d", { alpha: false })
    if (!context) throw new Error("canvas_unavailable")
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png", 0.88))
    if (!blob || blob.size > 3 * 1024 * 1024) throw new Error("image_too_large")
    return blob
  } finally {
    bitmap.close()
  }
}
