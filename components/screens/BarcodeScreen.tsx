"use client"

import { useState } from "react"
import { Plus, ScanLine, Search } from "lucide-react"
import { AppShell } from "@/components/layout/AppShell"
import { Card } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { ScannerOverlay } from "@/components/overlays/ScannerOverlay"
import { useFitCore } from "@/components/providers/FitCoreProvider"
import { t } from "@/lib/i18n"

export function BarcodeScreen() {
  const { state } = useFitCore()
  const locale = state.settings.locale
  const [open, setOpen] = useState(true)
  return (
    <AppShell title={t(locale, "scanner")}>
      <ScannerOverlay open={open} onClose={() => setOpen(false)} />
      <div className="mobile-page mx-auto max-w-3xl space-y-4">
        <Card className="mobile-card p-6 text-center" glow="cyan">
          <ScanLine className="mx-auto h-10 w-10 text-core-cyan" />
          <h1 className="mt-5 text-4xl font-black">{t(locale, "captureProduct")}</h1>
          <Button className="mt-6" onClick={() => setOpen(true)}>{t(locale, "openScanner")}</Button>
        </Card>
        <div className="grid gap-3 sm:grid-cols-2">
          <Card className="mobile-card p-4"><Search className="h-5 w-5 text-core-cyan" /><p className="mt-3 font-black">{t(locale, "search")}</p></Card>
          <Card className="mobile-card p-4"><Plus className="h-5 w-5 text-core-green" /><p className="mt-3 font-black">{t(locale, "manual")}</p></Card>
        </div>
      </div>
    </AppShell>
  )
}
