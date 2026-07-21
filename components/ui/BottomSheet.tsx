"use client"

import type { CSSProperties, ReactNode } from "react"
import { createPortal } from "react-dom"
import { AppSheet, getFoundationCopy } from "@kryvio/product-ui"
import { useOverlayViewport } from "@/components/ui/useOverlayViewport"

type BottomSheetProps = {
  open: boolean
  title: string
  children: ReactNode
  onClose: () => void
  footer?: ReactNode
  closeLabel?: string
}

export function BottomSheet({ open, title, children, onClose, footer, closeLabel }: BottomSheetProps) {
  const viewportHeight = useOverlayViewport(open)

  if (typeof document === "undefined") return null
  const locale = document.documentElement.lang
  const resolvedCloseLabel = closeLabel ?? getFoundationCopy(locale).actions.close
  const style = viewportHeight ? { "--kui-viewport-height": `${viewportHeight}px` } as CSSProperties : undefined

  return createPortal(
    <div style={style}><AppSheet open={open} title={title} closeLabel={resolvedCloseLabel} onClose={onClose} footer={footer}>{children}</AppSheet></div>,
    document.body,
  )
}
