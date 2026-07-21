import { BarcodeFormat, BarcodeScanner } from "@capacitor-mlkit/barcode-scanning"

let cancelCurrent: (() => Promise<void>) | null = null

function setScannerActive(active: boolean) {
  document.documentElement.classList.toggle("native-scanner-active", active)
  document.body.classList.toggle("native-scanner-active", active)
}

export async function scanNativeBarcode(): Promise<string> {
  const support = await BarcodeScanner.isSupported()
  if (!support.supported) throw new Error("camera_unavailable")
  const permission = await BarcodeScanner.checkPermissions()
  const camera = permission.camera === "granted" ? "granted" : (await BarcodeScanner.requestPermissions()).camera
  if (camera !== "granted" && camera !== "limited") throw new Error("camera_denied")

  setScannerActive(true)
  return new Promise<string>(async (resolve, reject) => {
    let settled = false
    const cleanup = async () => {
      if (settled) return
      settled = true
      window.clearTimeout(timeout)
      setScannerActive(false)
      await BarcodeScanner.disableTorch().catch(() => undefined)
      await BarcodeScanner.removeAllListeners()
      await BarcodeScanner.stopScan().catch(() => undefined)
      cancelCurrent = null
    }
    const finish = async (code?: string, error?: Error) => {
      await cleanup()
      if (code) resolve(code)
      else reject(error || new Error("scan_cancelled"))
    }
    cancelCurrent = () => finish(undefined, new Error("scan_cancelled"))
    const timeout = window.setTimeout(() => void finish(undefined, new Error("scan_timeout")), 60_000)
    await BarcodeScanner.addListener("barcodesScanned", (event) => {
      const code = event.barcodes.map((barcode) => (barcode.rawValue || barcode.displayValue).replace(/\D/g, "")).find(Boolean)
      if (!code) return
      // ML Kit emits only after its native multi-frame vote threshold is met.
      void finish(code)
    })
    await BarcodeScanner.addListener("scanError", (event) => void finish(undefined, new Error(event.message)))
    try {
      await BarcodeScanner.startScan({ formats: [BarcodeFormat.Ean13, BarcodeFormat.Ean8, BarcodeFormat.UpcA, BarcodeFormat.UpcE, BarcodeFormat.Code128] })
    } catch (error) {
      await finish(undefined, error instanceof Error ? error : new Error("scan_failed"))
    }
  })
}

export async function cancelNativeBarcodeScan() {
  await cancelCurrent?.()
}

export async function nativeBarcodeTorchAvailable() {
  try {
    return (await BarcodeScanner.isTorchAvailable()).available
  } catch {
    return false
  }
}

export async function toggleNativeBarcodeTorch() {
  if (!(await nativeBarcodeTorchAvailable())) return false
  await BarcodeScanner.toggleTorch()
  return (await BarcodeScanner.isTorchEnabled()).enabled
}
