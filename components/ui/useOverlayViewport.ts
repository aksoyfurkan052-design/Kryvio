"use client"

import { useEffect, useState } from "react"

let overlayLocks = 0
let previousOverflow = ""
let previousPaddingRight = ""

export function useOverlayViewport(open: boolean) {
  const [viewportHeight, setViewportHeight] = useState<number | null>(null)

  useEffect(() => {
    if (!open) return

    const body = document.body
    const viewport = window.visualViewport
    const updateViewport = () => setViewportHeight(Math.round(viewport?.height ?? window.innerHeight))

    if (overlayLocks === 0) {
      previousOverflow = body.style.overflow
      previousPaddingRight = body.style.paddingRight
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth
      body.style.overflow = "hidden"
      if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`
      body.dataset.overlayOpen = "true"
    }
    overlayLocks += 1
    updateViewport()
    viewport?.addEventListener("resize", updateViewport)
    window.addEventListener("resize", updateViewport)

    return () => {
      viewport?.removeEventListener("resize", updateViewport)
      window.removeEventListener("resize", updateViewport)
      overlayLocks = Math.max(0, overlayLocks - 1)
      if (overlayLocks === 0) {
        body.style.overflow = previousOverflow
        body.style.paddingRight = previousPaddingRight
        delete body.dataset.overlayOpen
      }
    }
  }, [open])

  return viewportHeight
}
