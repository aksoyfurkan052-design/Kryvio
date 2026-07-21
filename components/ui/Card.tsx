import type { HTMLAttributes, ReactNode } from "react"
import { cn } from "@/lib/utils"

type CardProps = HTMLAttributes<HTMLElement> & {
  children: ReactNode
  glow?: "cyan" | "gold" | "green" | "orange" | ""
}

export function Card({ children, className, glow = "", ...props }: CardProps) {
  return (
    <section {...props} className={cn("glass-card relative overflow-hidden rounded-[var(--radius-card)]", className)} data-tone={glow || undefined}>
      <div>{children}</div>
    </section>
  )
}
