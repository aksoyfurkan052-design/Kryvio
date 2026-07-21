import { cn, percent } from "@/lib/utils"

export function ProgressRing({ value, target = 100, size = 138, stroke = 12, label, sublabel, tone = "cyan" }: { value: number; target?: number; size?: number; stroke?: number; label: string; sublabel?: string; tone?: "cyan" | "gold" | "green" | "orange" | "blue" }) {
  const p = percent(value, target)
  const radius = (size - stroke) / 2
  const circumference = radius * 2 * Math.PI
  const offset = circumference - (p / 100) * circumference
  const color = tone === "gold" ? "stroke-core-gold" : tone === "green" ? "stroke-core-green" : tone === "orange" ? "stroke-core-orange" : tone === "blue" ? "stroke-core-blue" : "stroke-core-cyan"
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth={stroke} />
        <circle cx={size/2} cy={size/2} r={radius} fill="none" className={cn("transition-all duration-700", color)} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset} />
      </svg>
      <div className="absolute text-center">
        <p className="text-3xl font-black tracking-[-0.07em] text-white">{p}%</p>
        <p className="text-xs font-black uppercase tracking-[0.18em] text-white/35">{label}</p>
        {sublabel && <p className="mt-1 text-xs font-bold text-white/45">{sublabel}</p>}
      </div>
    </div>
  )
}
