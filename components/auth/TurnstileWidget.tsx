"use client"

import Script from "next/script"
import { useEffect, useRef, useState } from "react"

declare global {
  interface Window {
    turnstile?: {
      render(container: HTMLElement, options: Record<string, unknown>): string
      remove(widgetId: string): void
    }
  }
}

export function TurnstileWidget({ action, onToken }: { action: string; onToken: (token: string) => void }) {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
  const containerRef = useRef<HTMLDivElement>(null)
  const widgetRef = useRef("")
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (!siteKey || !loaded || !containerRef.current || !window.turnstile || widgetRef.current) return
    widgetRef.current = window.turnstile.render(containerRef.current, {
      sitekey: siteKey,
      action,
      theme: "dark",
      size: "flexible",
      callback: (token: string) => onToken(token),
      "expired-callback": () => onToken(""),
      "error-callback": () => onToken(""),
    })
    return () => {
      if (widgetRef.current && window.turnstile) window.turnstile.remove(widgetRef.current)
      widgetRef.current = ""
    }
  }, [action, loaded, onToken, siteKey])

  if (!siteKey) return null
  return <>
    <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" onLoad={() => setLoaded(true)} />
    <div ref={containerRef} className="min-h-[65px] w-full overflow-hidden rounded-lg" />
  </>
}
