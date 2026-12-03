"use client"

import { useMemo, useState } from "react"
import { motion } from "motion/react"
import { Area, AreaChart, CartesianGrid, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { NamedEmote } from "@/components/named-emote"
import { MoodEmote } from "@/components/mood-emote"
import { AnimatedMoney } from "@/components/motion-bits"
import { Card, CardContent } from "@/components/ui/card"
import type { LedgerRow } from "@/lib/allocate"
import { buildDaily, DEFAULT_RANGE, RANGES, type DayPoint, type RangeKey } from "@/lib/daily"
import { formatCents, formatSignedCents } from "@/lib/money"
import type { BalanceSnapshot } from "@/lib/types"
import { cn } from "@/lib/utils"

type View = "current" | "solid"

const VIEWS: { key: View; label: string; title: string; hint: string }[] = [
  {
    key: "current",
    label: "Current",
    title: "Profit with your Gemsloot balance",
    hint: "Cashed-out profit plus what is sitting in Gemsloot and on its way.",
  },
  {
    key: "solid",
    label: "Cashed out",
    title: "Profit deposited to TFSA",
    hint: "Only profit you have marked as moved to your TFSA. Money still sitting in your bank does not count.",
  },
]

const BLUE = "#3d95ff"
const axis = { fontSize: 11, fill: "#6b7d9c" }

interface Point extends DayPoint {
  value: number
}

function PulseDot({ cx, cy }: { cx?: number; cy?: number }) {
  if (cx === undefined || cy === undefined) return null
  return (
    <g>
      <circle className="pulse-ring" cx={cx} cy={cy} r={6} fill={BLUE} />
      <circle cx={cx} cy={cy} r={9} fill={BLUE} opacity={0.18} />
      <circle cx={cx} cy={cy} r={5} fill={BLUE} stroke="#06101f" strokeWidth={2} />
    </g>
  )
}

function ChartTooltip({
  active,
  payload,
  view,
}: {
  active?: boolean
  payload?: { payload: Point }[]
  view: View
}) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  return (
    <div className="max-w-60 rounded-xl border bg-popover/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
      <div className="text-muted-foreground">{p.longLabel}</div>
      <div className="mt-1 text-sm font-semibold tabular text-foreground">
        {formatSignedCents(Math.round(p.value * 100))}
      </div>
      <div className="text-muted-foreground">
        {view === "current" ? "profit with Gemsloot balance" : "deposited to your TFSA"}
      </div>
      {view === "current" && (
        <div className="mt-1 text-muted-foreground tabular">
          {formatSignedCents(p.profitCents)} cashed out + {formatCents(p.paperProfitCents - p.profitCents)} in Gemsloot
        </div>
      )}
      {p.count > 0 ? (
        <div className="mt-1.5 space-y-0.5 border-t pt-1.5">
          {p.notes.slice(0, 3).map((n, i) => (
            <div key={i} className="truncate text-muted-foreground">
              {n}
            </div>
          ))}
          {p.notes.length > 3 && <div className="text-muted-foreground">+{p.notes.length - 3} more</div>}
        </div>
      ) : (
        <div className="mt-1 text-muted-foreground">No activity</div>
      )}
    </div>
  )
}

function Pills<T extends string>({
  items,
  value,
  onChange,
  layoutId,
  label,
}: {
  items: { key: T; label: string }[]
  value: T
  onChange: (v: T) => void
  layoutId: string
  label: string
}) {
  return (
    <div className="flex gap-1 overflow-x-auto rounded-lg bg-muted p-1 text-xs" role="radiogroup" aria-label={label}>
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          role="radio"
          aria-checked={value === item.key}
          onClick={() => onChange(item.key)}
          className={cn(
            "relative whitespace-nowrap rounded-md px-3 py-1 font-medium tabular transition-colors",
            value === item.key ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"
          )}
        >
          {value === item.key && (
            <motion.span
              layoutId={layoutId}
              className="absolute inset-0 rounded-md bg-primary"
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
            />
          )}
          <span className="relative">{item.label}</span>
        </button>
      ))}
    </div>
  )
}

export function ProfitChart({
  rows,
  profitCents,
  depositedCents,
  snapshots,
  balanceCents,
  inFlightCents,
  balanceReady,
}: {
  rows: LedgerRow[]
  profitCents: number
  depositedCents: number
  snapshots: BalanceSnapshot[]
  balanceCents: number
  inFlightCents: number
  balanceReady: boolean
}) {
  const [view, setView] = useState<View>("current")
  const [range, setRange] = useState<RangeKey>(DEFAULT_RANGE)

  const data = useMemo<Point[]>(
    () =>
      buildDaily(rows, range, new Date(), snapshots).map((d) => ({
        ...d,
        value: (view === "current" ? d.paperProfitCents : Math.max(0, d.depositedCents)) / 100,
      })),
    [rows, range, snapshots, view]
  )

  const paperProfit = profitCents + (balanceReady ? balanceCents : 0) + inFlightCents
  const shown = view === "current" ? paperProfit : Math.max(0, depositedCents)
  const up = shown >= 0
  const meta = VIEWS.find((v) => v.key === view)!

  return (
    <Card className="glow-card">
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-sm text-muted-foreground">{meta.title}</div>
            <div className="mt-1 flex items-center gap-3">
              <span className={cn("text-4xl font-semibold tracking-tight tabular", up ? "text-gain" : "text-loss")}>
                <AnimatedMoney cents={shown} signed />
              </span>
              <NamedEmote name="xqcFingerDown" size={40} />
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{meta.hint}</p>
          </div>
          <Pills items={VIEWS} value={view} onChange={setView} layoutId="view-pill" label="Profit view" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Pills items={RANGES} value={range} onChange={setRange} layoutId="range-pill" label="Time range" />
          <span className="text-xs text-muted-foreground">
            {range === "all" ? "Every day since your first entry" : `Last ${range} days, one point per day`}
          </span>
        </div>

        <div className="h-80 w-full">
          {data.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
              <MoodEmote mood="wait" size={64} />
              Add your first entry and your profit line starts here.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart key={`${range}-${view}`} data={data} margin={{ top: 12, right: 16, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="profitFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={BLUE} stopOpacity={0.32} />
                    <stop offset="100%" stopColor={BLUE} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#1b2742" strokeDasharray="2 6" vertical={false} />
                <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} minTickGap={36} />
                <YAxis
                  orientation="right"
                  tick={axis}
                  tickLine={false}
                  axisLine={false}
                  width={52}
                  domain={view === "solid" ? [0, "auto"] : ["auto", "auto"]}
                  tickFormatter={(v) => `$${v}`}
                />
                <ReferenceLine y={0} stroke="#2a3a5e" strokeDasharray="4 4" />
                <Tooltip
                  content={<ChartTooltip view={view} />}
                  cursor={{ stroke: "#4a5d86", strokeDasharray: "3 3" }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="none"
                  fill="url(#profitFill)"
                  isAnimationActive
                  animationDuration={900}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke={BLUE}
                  strokeWidth={3}
                  strokeLinecap="round"
                  style={{ filter: "drop-shadow(0 0 7px rgba(61,149,255,0.85))" }}
                  dot={(props) =>
                    props.index === data.length - 1 ? (
                      <PulseDot key="pulse" cx={props.cx} cy={props.cy} />
                    ) : (
                      <g key={`dot-${props.index}`} />
                    )
                  }
                  activeDot={{ r: 5, fill: BLUE, stroke: "#06101f", strokeWidth: 2 }}
                  isAnimationActive
                  animationDuration={900}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
