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
      className={cn("flex h-2 w-full overflow-hidden rounded-full bg-muted", className)}
      role="img"
      aria-label={`${keepPct.toFixed(0)}% kept in bank, ${(100 - keepPct).toFixed(0)}% to TFSA`}
    >
      <div className="bg-chart-2 transition-all" style={{ width: `${keepPct}%` }} />
      <div className="bg-chart-1 transition-all" style={{ width: `${total === 0 ? 0 : 100 - keepPct}%` }} />
    </div>
  )
}
