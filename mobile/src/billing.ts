import { Capacitor, registerPlugin } from "@capacitor/core"
import { unavailableBillingCatalog, type BillingCatalog, type BillingCatalogItem } from "@kryvio/core"

type NativeCatalogProduct = {
  productId: string
  title: string
  name: string
  basePlanId: string
  offerId?: string | null
  offerToken: string
  formattedPrice: string
  priceCurrencyCode: string
  priceAmountMicros: number
  billingPeriod: string
}

export type NativeGooglePurchase = {
  productId: "kryvio_pro" | "kryvio_ultra"
  purchaseToken: string
  state: "purchased" | "pending" | "unspecified"
  acknowledged: boolean
}

type NativePurchaseResponse = {
  purchaseToken?: string
  products?: string[]
  state: "purchased" | "pending" | "unspecified" | "canceled" | "failed"
  acknowledged?: boolean
  errorCode?: string
}

interface PlayBillingPlugin {
  getCatalog(): Promise<{ products: NativeCatalogProduct[]; responseCode: number }>
  purchase(options: { productId: string; basePlanId: string | null; offerToken: string | null; obfuscatedAccountId: string }): Promise<NativePurchaseResponse>
  restore(): Promise<{ purchases: Array<NativePurchaseResponse & { products: string[] }>; responseCode: number }>
}

const PlayBilling = registerPlugin<PlayBillingPlugin>("PlayBilling")

export function nativeBillingAvailable() {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android"
}

export async function loadNativeBillingCatalog(): Promise<BillingCatalog> {
  if (!nativeBillingAvailable()) return unavailableBillingCatalog("google_play", "store_unavailable")
  try {
    const result = await PlayBilling.getCatalog()
    const products = result.products.map(mapCatalogProduct).filter((product): product is BillingCatalogItem => product !== null)
    return {
      provider: "google_play",
      status: products.length > 0 ? "ready" : "unavailable",
      productionPurchasesEnabled: false,
      products,
      fetchedAt: new Date().toISOString(),
      errorCode: products.length > 0 ? null : "store_unavailable",
    }
  } catch {
    return unavailableBillingCatalog("google_play", "store_unavailable")
  }
}

export async function startNativePurchase(item: BillingCatalogItem, userId: string): Promise<NativeGooglePurchase | { state: "canceled" | "failed"; errorCode: string | null }> {
  if (!nativeBillingAvailable() || item.provider !== "google_play") return { state: "failed", errorCode: "store_unavailable" }
  const result = await PlayBilling.purchase({
    productId: item.productId,
    basePlanId: item.basePlanId,
    offerToken: item.offerToken,
    obfuscatedAccountId: await obfuscatedAccountId(userId),
  })
  if (result.state === "canceled" || result.state === "failed") return { state: result.state, errorCode: result.errorCode ?? null }
  return normalizePurchase(result)
}

export async function restoreNativePurchases(): Promise<NativeGooglePurchase[]> {
  if (!nativeBillingAvailable()) return []
  const result = await PlayBilling.restore()
  return result.purchases
    .filter((purchase) => purchase.state === "purchased" || purchase.state === "pending")
    .map(normalizePurchase)
}

export function mapCatalogProduct(product: NativeCatalogProduct): BillingCatalogItem | null {
  const plan = product.productId === "kryvio_pro" ? "pro" : product.productId === "kryvio_ultra" ? "ultra" : null
  if (!plan || (product.billingPeriod !== "P1M" && product.billingPeriod !== "P1Y") || !product.offerToken) return null
  return {
    plan,
    provider: "google_play",
    productId: product.productId,
    basePlanId: product.basePlanId || null,
    offerToken: product.offerToken,
    title: product.title || product.name || (plan === "pro" ? "Kryvio Pro" : "Kryvio Ultra"),
    formattedPrice: product.formattedPrice,
    priceCurrencyCode: product.priceCurrencyCode || null,
    priceAmountMicros: Number.isFinite(product.priceAmountMicros) ? product.priceAmountMicros : null,
    billingPeriod: product.billingPeriod,
    available: true,
  }
}

function normalizePurchase(result: NativePurchaseResponse & { products?: string[] }): NativeGooglePurchase {
  const productId = result.products?.find((product): product is NativeGooglePurchase["productId"] => product === "kryvio_pro" || product === "kryvio_ultra")
  if (!productId || !result.purchaseToken || (result.state !== "purchased" && result.state !== "pending")) throw new Error("invalid_native_purchase")
  return {
    productId,
    purchaseToken: result.purchaseToken,
    state: result.state,
    acknowledged: Boolean(result.acknowledged),
  }
}

async function obfuscatedAccountId(userId: string) {
  const bytes = new TextEncoder().encode(`kryvio:${userId}`)
  const digest = await crypto.subtle.digest("SHA-256", bytes)
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("")
}
