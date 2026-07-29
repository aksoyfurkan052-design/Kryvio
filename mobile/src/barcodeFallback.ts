export async function handoffBarcodeScanToManualLookup<T>(
  activeScan: Promise<unknown> | null,
  cancelScan: () => Promise<unknown>,
  lookup: () => Promise<T>,
): Promise<T> {
  await cancelScan()
  await activeScan?.catch(() => undefined)
  return lookup()
}
