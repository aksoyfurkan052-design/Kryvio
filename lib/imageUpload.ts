import "server-only"

import sharp from "sharp"
import { hasSupportedImageSignature } from "@/lib/imageSecurity"

const maxInputBytes = 5 * 1024 * 1024
const maxPixels = 12_000_000

export async function readAndSanitizeImage(request: Request): Promise<{ dataUrl: string; locale?: string; mealType?: string }> {
  const contentType = (request.headers.get("content-type") || "").toLowerCase()
  let bytes: Uint8Array
  let locale: string | undefined
  let mealType: string | undefined

  if (contentType.startsWith("multipart/form-data")) {
    const form = await request.formData()
    const image = form.get("image")
    if (!(image instanceof File) || image.size < 16 || image.size > maxInputBytes) throw new ImageUploadError("invalid_image", image instanceof File && image.size > maxInputBytes ? 413 : 400)
    if (!new Set(["image/jpeg", "image/png", "image/webp"]).has(image.type)) throw new ImageUploadError("unsupported_image", 415)
    bytes = new Uint8Array(await image.arrayBuffer())
    locale = typeof form.get("locale") === "string" ? String(form.get("locale")) : undefined
    mealType = typeof form.get("mealType") === "string" ? String(form.get("mealType")) : undefined
  } else if (contentType.startsWith("application/json")) {
    const body = await request.json().catch(() => null) as { image?: string; locale?: string; mealType?: string } | null
    const match = /^data:image\/(jpeg|png|webp);base64,([a-z0-9+/=]+)$/i.exec(body?.image || "")
    if (!match) throw new ImageUploadError("invalid_image", 400)
    const buffer = Buffer.from(match[2], "base64")
    if (buffer.byteLength > maxInputBytes) throw new ImageUploadError("invalid_image", 413)
    bytes = new Uint8Array(buffer)
    locale = body?.locale
    mealType = body?.mealType
  } else {
    throw new ImageUploadError("unsupported_content_type", 415)
  }

  const output = await sanitizeImageBytes(bytes, { maxPixels, maxDimension: 1600, quality: 82 })
  return { dataUrl: `data:image/jpeg;base64,${output.toString("base64")}`, locale, mealType }
}

export async function sanitizeImageBytes(bytes: Uint8Array, options: { maxPixels?: number; maxDimension?: number; quality?: number } = {}) {
  if (!hasSupportedImageSignature(bytes)) throw new ImageUploadError("invalid_image", 400)
  const pixelLimit = options.maxPixels ?? maxPixels
  try {
    const image = sharp(bytes, { failOn: "warning", limitInputPixels: pixelLimit })
    const metadata = await image.metadata()
    if (!metadata.width || !metadata.height || metadata.width * metadata.height > pixelLimit) throw new ImageUploadError("image_too_large", 413)
    return await image
      .rotate()
      .resize({ width: options.maxDimension ?? 1600, height: options.maxDimension ?? 1600, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: options.quality ?? 82, mozjpeg: true })
      .toBuffer()
  } catch (error) {
    if (error instanceof ImageUploadError) throw error
    throw new ImageUploadError("invalid_image", 400)
  }
}

export class ImageUploadError extends Error {
  constructor(message: string, readonly status: number) { super(message) }
}
