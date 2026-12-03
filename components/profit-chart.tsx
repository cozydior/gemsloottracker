"use client"

import { useMemo, useState } from "react"
import { format, parseISO } from "date-fns"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { MoodEmote } from "@/components/mood-emote"
import { Card, CardContent } from "@/components/ui/card"
import type { LedgerRow } from "@/lib/allocate"
import { formatCents, formatSignedCents } from "@/lib/money"
import { cn } from "@/lib/utils"

type View = "profit" | "split"

const BLUE = "#3d95ff"
const TFSA = "#3d95ff"
const BANK = "#f5b94a"
const axis = { fontSize: 11, fill: "#6b7d9c" }

interface Point {
  label: string
  date: string
  note: string
  kind: string
  profit: number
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

function ProfitTooltip({ active, payload }: { active?: boolean; payload?: { payload: Point }[] }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  return (
    <div className="rounded-xl border bg-popover/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
      <div className="text-muted-foreground">{p.date}</div>
      {p.note && <div className="mt-0.5 font-medium text-foreground">{p.note}</div>}
      <div className="mt-1 text-sm font-semibold tabular text-foreground">
        {formatSignedCents(Math.round(p.profit * 100))}
      </div>
      <div className="text-muted-foreground">profit so far</div>
    </div>
  )
}

export function ProfitChart({ rows, profitCents }: { rows: LedgerRow[]; profitCents: number }) {
  const [view, setView] = useState<View>("profit")

  const data = useMemo<Point[]>(() => {
    if (rows.length === 0) return []
    const start: Point = { label: "", date: "Start", note: "", kind: "start", profit: 0 }
    return [
      start,
      ...rows.map((r) => ({
        label: format(parseISO(r.entry.date), "MMM d"),
        date: format(parseISO(r.entry.date), "MMM d, yyyy"),
        note:
          r.entry.note || (r.entry.type === "transfer" ? "Gemsloot transfer" : "Purchase"),
        kind: r.entry.type,
        profit: r.cumulativeProfitCents / 100,
      })),
    ]
  }, [rows])

  const splitData = useMemo(
    () =>
      rows
        .filter((r) => r.entry.type === "transfer")
        .map((r) => ({
          label: format(parseISO(r.entry.date), "MMM d"),
          bank: r.keepCents / 100,
          tfsa: r.tfsaCents / 100,
        })),
    [rows]
  )

  const lastChange =
    rows.length > 1
      ? rows[rows.length - 1].cumulativeProfitCents - rows[rows.length - 2].cumulativeProfitCents
      : rows.length === 1
        ? rows[0].cumulativeProfitCents
        : 0
  const up = profitCents >= 0
  const lineColor = BLUE

  return (
    <Card className="glow-card h-full">
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-sm text-muted-foreground">
              {view === "profit" ? "Profit so far" : "Where each transfer went"}
            </div>
            {view === "profit" && (
              <div className="mt-1 flex items-baseline gap-3">
                <span
                  className={cn(
                    "text-4xl font-semibold tracking-tight tabular",
                    up ? "text-gain" : "text-loss"
                  )}
                >
                  {formatSignedCents(profitCents)}
                </span>
                {rows.length > 0 && (
                  <MoodEmote mood={up ? "gain" : "loss"} size={36} className="self-center" />
                )}
                {rows.length > 0 && (
                  <span className={cn("text-sm tabular", lastChange >= 0 ? "text-gain" : "text-loss")}>
                    {lastChange >= 0 ? "▲" : "▼"} {formatCents(Math.abs(lastChange))} last entry
                  </span>
                )}
              </div>
            )}
            {view === "split" && (
              <div className="mt-2 flex gap-4 text-xs">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <span className="size-2 rounded-full bg-bank" /> Stays in bank
                </span>
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <span className="size-2 rounded-full bg-tfsa" /> Goes to TFSA
                </span>
              </div>
            )}
          </div>
          <div className="flex gap-1 rounded-lg bg-muted p-1 text-xs">
            {(
              [
                ["profit", "Profit"],
                ["split", "Splits"],
              ] as const
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={cn(
                  "rounded-md px-3 py-1 font-medium transition-colors",
                  view === v
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="h-64 w-full">
          {(view === "profit" ? data.length === 0 : splitData.length === 0) ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
              <MoodEmote mood="wait" size={64} />
              {view === "profit"
                ? "Add your first entry and your profit line starts here."
                : "Add a transfer to see how it was split."}
            </div>
          ) : view === "profit" ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 12, right: 16, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="profitFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={lineColor} stopOpacity={0.32} />
                    <stop offset="100%" stopColor={lineColor} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#1b2742" strokeDasharray="2 6" vertical={false} />
                <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} minTickGap={32} />
                <YAxis
                  orientation="right"
                  tick={axis}
                  tickLine={false}
                  axisLine={false}
                  width={52}
                  domain={["auto", "auto"]}
                  tickFormatter={(v) => `$${v}`}
                />
                <ReferenceLine y={0} stroke="#2a3a5e" strokeDasharray="4 4" />
                <Tooltip
                  content={<ProfitTooltip />}
                  cursor={{ stroke: "#4a5d86", strokeDasharray: "3 3" }}
                />
                <Area
                  type="monotone"
                  dataKey="profit"
                  stroke="none"
                  fill="url(#profitFill)"
                  isAnimationActive
                  animationDuration={900}
                />
                <Line
                  type="monotone"
                  dataKey="profit"
                  stroke={lineColor}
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
                  activeDot={{ r: 5, fill: lineColor, stroke: "#06101f", strokeWidth: 2 }}
                  isAnimationActive
                  animationDuration={900}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={splitData} margin={{ top: 12, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#1b2742" strokeDasharray="2 6" vertical={false} />
                <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} minTickGap={16} />
                <YAxis
                  orientation="right"
                  tick={axis}
                  tickLine={false}
                  axisLine={false}
                  width={52}
                  tickFormatter={(v) => `$${v}`}
                />
                <Tooltip
                  cursor={{ fill: "rgba(61,149,255,0.08)" }}
                  contentStyle={{
                    background: "#0f1729",
                    border: "1px solid #1b2742",
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                  labelStyle={{ color: "#8093b3" }}
                  formatter={(v, name) => [
                    formatCents(Math.round(Number(v) * 100)),
                    name === "bank" ? "Stays in bank" : "Goes to TFSA",
                  ]}
                />
                <Bar dataKey="bank" stackId="s" fill={BANK} radius={[0, 0, 5, 5]} />
                <Bar dataKey="tfsa" stackId="s" fill={TFSA} radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
