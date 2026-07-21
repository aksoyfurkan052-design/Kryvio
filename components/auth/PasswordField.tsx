"use client"

import { useState } from "react"
import { Eye, EyeOff } from "lucide-react"
import { Input } from "@/components/ui/Input"

export function PasswordField({
  id,
  name,
  label,
  hint,
  showLabel,
  hideLabel,
  autoComplete,
  minLength = 8,
  pattern,
}: {
  id: string
  name: string
  label: string
  hint?: string
  showLabel: string
  hideLabel: string
  autoComplete: string
  minLength?: number
  pattern?: string
}) {
  const [visible, setVisible] = useState(false)
  return (
    <label htmlFor={id} className="grid gap-2 text-sm font-semibold text-white/68">
      <span className="flex items-center justify-between gap-3"><span>{label}</span>{hint && <span className="text-xs font-medium text-white/28">{hint}</span>}</span>
      <span className="relative block">
        <Input id={id} name={name} type={visible ? "text" : "password"} minLength={minLength} pattern={pattern} required autoComplete={autoComplete} className="pr-12" />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? hideLabel : showLabel}
          title={visible ? hideLabel : showLabel}
          className="absolute inset-y-0 right-0 grid w-12 place-items-center text-white/36 transition-colors duration-200 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#d8d4cb]/50"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </span>
    </label>
  )
}
