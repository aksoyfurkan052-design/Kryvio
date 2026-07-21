import { AlertTriangle, CheckCircle2, Info } from "lucide-react"
import { cn } from "@/lib/utils"

export function AuthNotice({
  tone,
  children,
}: {
  tone: "error" | "success" | "info"
  children: React.ReactNode
}) {
  const Icon = tone === "error" ? AlertTriangle : tone === "success" ? CheckCircle2 : Info
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      aria-live={tone === "error" ? "assertive" : "polite"}
      className={cn(
        "flex items-start gap-3 rounded-lg border px-4 py-3 text-sm font-medium leading-5",
        tone === "error" && "border-[#e38b84]/25 bg-[#e38b84]/[0.07] text-[#f0b1ac]",
        tone === "success" && "border-[#75d39b]/25 bg-[#75d39b]/[0.06] text-[#9ee5bb]",
        tone === "info" && "border-white/[0.1] bg-white/[0.035] text-white/56",
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{children}</span>
    </div>
  )
}
