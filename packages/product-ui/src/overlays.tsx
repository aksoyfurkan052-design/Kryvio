"use client"

import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react"
import { X } from "@phosphor-icons/react"
import { DestructiveButton, IconButton, PrimaryButton, SecondaryButton } from "./foundation"

type OverlayBaseProps = {
  open: boolean
  title: string
  closeLabel: string
  children: ReactNode
  onClose: () => void
  description?: string
  footer?: ReactNode
  className?: string
  kind?: "modal" | "confirmation" | "destructive"
  dismissOnBackdrop?: boolean
  dismissOnEscape?: boolean
}

export function AppSheet({ open, title, closeLabel, children, onClose, description, footer, className = "" }: OverlayBaseProps) {
  const titleId = useId()
  const descriptionId = useId()
  const dialogRef = useRef<HTMLElement>(null)
  useOverlayFocus(open, dialogRef, onClose)
  if (!open) return null

  return <div className="kui-overlay kui-sheet-overlay" role="presentation" data-kryvio-overlay="sheet" data-overlay-open="true" onPointerDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section ref={dialogRef} className={`kui-app-sheet ${className}`.trim()} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined} tabIndex={-1}>
      <div className="kui-sheet-handle" aria-hidden="true" />
      <header className="kui-overlay-header"><div><h2 id={titleId}>{title}</h2>{description && <p id={descriptionId}>{description}</p>}</div><IconButton label={closeLabel} onClick={onClose}><X /></IconButton></header>
      <div className="kui-overlay-content">{children}</div>
      {footer && <footer className="kui-overlay-footer">{footer}</footer>}
    </section>
  </div>
}

export function AppModal({ open, title, closeLabel, children, onClose, description, footer, className = "", kind = "modal", dismissOnBackdrop = true, dismissOnEscape = true }: OverlayBaseProps) {
  const titleId = useId()
  const descriptionId = useId()
  const dialogRef = useRef<HTMLElement>(null)
  useOverlayFocus(open, dialogRef, onClose, { dismissOnEscape })
  if (!open) return null

  return <div className="kui-overlay kui-modal-overlay" role="presentation" data-kryvio-overlay={kind} data-overlay-open="true" onPointerDown={(event) => { if (dismissOnBackdrop && event.target === event.currentTarget) onClose() }}>
    <section ref={dialogRef} className={`kui-app-modal ${className}`.trim()} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined} tabIndex={-1}>
      <header className="kui-overlay-header"><div><h2 id={titleId}>{title}</h2>{description && <p id={descriptionId}>{description}</p>}</div><IconButton label={closeLabel} onClick={onClose}><X /></IconButton></header>
      <div className="kui-overlay-content">{children}</div>
      {footer && <footer className="kui-overlay-footer">{footer}</footer>}
    </section>
  </div>
}

export function FullscreenFlow({ open, title, closeLabel, children, onClose, action, className = "" }: Omit<OverlayBaseProps, "footer"> & { action?: ReactNode }) {
  const titleId = useId()
  const dialogRef = useRef<HTMLElement>(null)
  useOverlayFocus(open, dialogRef, onClose)
  if (!open) return null
  return <section ref={dialogRef} className={`kui-fullscreen-flow ${className}`.trim()} role="dialog" aria-modal="true" aria-labelledby={titleId} data-kryvio-overlay="fullscreen" data-overlay-open="true" tabIndex={-1}>
    <header className="kui-overlay-header"><IconButton label={closeLabel} onClick={onClose}><X /></IconButton><h2 id={titleId}>{title}</h2><div className="kui-overlay-action">{action}</div></header>
    <div className="kui-overlay-content">{children}</div>
  </section>
}

export function ConfirmationDialog({ open, title, body, confirmLabel, cancelLabel, closeLabel, onConfirm, onClose, destructive = false, busy = false }: { open: boolean; title: string; body: string; confirmLabel: string; cancelLabel: string; closeLabel: string; onConfirm: () => void; onClose: () => void; destructive?: boolean; busy?: boolean }) {
  const ConfirmButton = destructive ? DestructiveButton : PrimaryButton
  return <AppModal open={open} title={title} closeLabel={closeLabel} onClose={onClose} description={body} footer={<div className="kui-confirmation-actions"><SecondaryButton onClick={onClose} disabled={busy}>{cancelLabel}</SecondaryButton><ConfirmButton onClick={onConfirm} loading={busy}>{confirmLabel}</ConfirmButton></div>}><span className="kui-sr-only">{body}</span></AppModal>
}

export function LoadingOverlay({ open, label }: { open: boolean; label: string }) {
  if (!open) return null
  return <div className="kui-loading-overlay" role="status" aria-live="polite" aria-label={label} data-kryvio-overlay="loading" data-overlay-open="true"><span aria-hidden="true" /><strong>{label}</strong></div>
}

export function ErrorDialog({ open, title, body, retryLabel, closeLabel, onRetry, onClose }: { open: boolean; title: string; body: string; retryLabel: string; closeLabel: string; onRetry: () => void; onClose: () => void }) {
  return <AppModal open={open} title={title} closeLabel={closeLabel} onClose={onClose} description={body} footer={<PrimaryButton onClick={onRetry}>{retryLabel}</PrimaryButton>}><span className="kui-sr-only">{body}</span></AppModal>
}

function useOverlayFocus(open: boolean, dialogRef: RefObject<HTMLElement | null>, onClose: () => void, options: { dismissOnEscape?: boolean } = {}) {
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    window.requestAnimationFrame(() => dialogRef.current?.focus())

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && options.dismissOnEscape !== false) {
        event.preventDefault()
        closeRef.current()
        return
      }
      if (event.key !== "Tab" || !dialogRef.current) return
      const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'))
      if (!focusable.length) { event.preventDefault(); dialogRef.current.focus(); return }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("keydown", onKeyDown)
      previous?.focus()
    }
  }, [dialogRef, open, options.dismissOnEscape])
}
