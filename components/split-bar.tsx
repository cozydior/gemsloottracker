import { cn } from "@/lib/utils"

export function SplitBar({
  keepCents,
  tfsaCents,
  className,
}: {
  keepCents: number
  tfsaCents: number
  className?: string
}) {
  const total = keepCents + tfsaCents
  const keepPct = total === 0 ? 0 : (keepCents / total) * 100
  return (
    <div
      className={cn("flex h-2 w-full gap-0.5 overflow-hidden rounded-full bg-muted", className)}
      role="img"
      aria-label={`${keepPct.toFixed(0)}% stays in bank, ${(100 - keepPct).toFixed(0)}% goes to TFSA`}
    >
      <div className="rounded-full bg-bank transition-all" style={{ width: `${keepPct}%` }} />
      <div
        className="rounded-full bg-tfsa shadow-[0_0_10px_rgba(61,149,255,0.6)] transition-all"
        style={{ width: `${total === 0 ? 0 : 100 - keepPct}%` }}
      />
    </div>
  )
}
