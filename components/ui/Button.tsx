import Link from "next/link"
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react"
import { cn } from "@/lib/utils"

type Common = {
  children: ReactNode
  variant?: "primary" | "secondary" | "ghost" | "premium"
  size?: "sm" | "md" | "lg"
  className?: string
}

type Props = Common & (
  | ButtonHTMLAttributes<HTMLButtonElement>
  | (AnchorHTMLAttributes<HTMLAnchorElement> & { href: string })
)

const variants = {
  primary: "bg-[var(--color-text-primary)] text-[var(--color-background-base)] hover:bg-white",
  secondary: "border border-[var(--color-border-strong)] bg-[var(--color-surface-secondary)] text-[var(--color-text-primary)] hover:bg-[var(--color-surface-interactive)]",
  ghost: "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]",
  premium: "border border-[color-mix(in_srgb,var(--color-accent-ultra)_35%,transparent)] bg-[var(--color-accent-ultra)] text-[var(--color-background-base)] hover:bg-[#eadcb9]",
}

const sizes = {
  sm: "h-10 px-4 text-sm",
  md: "h-12 px-5 text-sm",
  lg: "h-14 px-7 text-base",
}

export function Button(props: Props) {
  const { children, variant = "primary", size = "md", className, ...rest } = props
  const base = cn(
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-[var(--radius-control)] font-semibold transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-background-base)] active:scale-[.97] disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none motion-reduce:active:scale-100",
    variants[variant],
    sizes[size],
    className,
  )

  if ("href" in rest && rest.href) {
    return <Link className={base} {...rest}>{children}</Link>
  }

  return <button className={base} {...(rest as ButtonHTMLAttributes<HTMLButtonElement>)}>{children}</button>
}
