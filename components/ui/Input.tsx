import type { InputHTMLAttributes, SelectHTMLAttributes } from "react"
import { cn } from "@/lib/utils"

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn("h-12 w-full rounded-[var(--radius-control)] border border-[var(--color-border-strong)] bg-[var(--color-surface-secondary)] px-4 text-base font-medium text-[var(--color-text-primary)] outline-none transition duration-200 placeholder:text-[var(--color-text-tertiary)] focus:border-[var(--color-accent-primary)] focus:ring-2 focus:ring-[var(--color-accent-primary-muted)] sm:text-sm motion-reduce:transition-none", props.className)} />
}
export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cn("h-12 w-full rounded-[var(--radius-control)] border border-[var(--color-border-strong)] bg-[var(--color-surface-secondary)] px-4 text-base font-medium text-[var(--color-text-primary)] outline-none transition duration-200 focus:border-[var(--color-accent-primary)] focus:ring-2 focus:ring-[var(--color-accent-primary-muted)] sm:text-sm motion-reduce:transition-none [&_option]:bg-[var(--color-surface-secondary)]", props.className)} />
}
