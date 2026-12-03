"use client"

import { useMemo, useState } from "react"
import { format, parseISO } from "date-fns"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { LedgerRow } from "@/lib/allocate"
import { formatCents } from "@/lib/money"
import { cn } from "@/lib/utils"

type View = "profit" | "split"

const axis = { fontSize: 11, fill: "#7f93a8" }

function tooltipStyle() {
  return {
    contentStyle: {
      background: "#121b26",
      border: "1px solid #223142",
      borderRadius: 10,
      fontSize: 12,
    },
    labelStyle: { color: "#7f93a8" },
    itemStyle: { color: "#e8eef5" },
  }
}

export function Charts({ rows }: { rows: LedgerRow[] }) {
  const [view, setView] = useState<View>("profit")

  const profitData = useMemo(
    () =>
      rows.map((r) => ({
        label: format(parseISO(r.entry.date), "MMM d"),
        profit: r.cumulativeProfitCents / 100,
      })),
    [rows]
  )

  const splitData = useMemo(
    () =>
      rows
        .filter((r) => r.entry.type === "transfer")
        .map((r) => ({
          label: format(parseISO(r.entry.date), "MMM d"),
          keep: r.keepCents / 100,
          tfsa: r.tfsaCents / 100,
        })),
    [rows]
  )

  const empty = view === "profit" ? profitData.length === 0 : splitData.length === 0

  return (
    <Card className="h-full">
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>{view === "profit" ? "Profit over time" : "Where each transfer went"}</CardTitle>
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
                view === v ? "bg-background text-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-64 w-full">
          {empty ? (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              {view === "profit"
                ? "Add an entry to start the chart."
                : "Add a transfer to see how it was split."}
            </div>
          ) : view === "profit" ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={profitData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="profitFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#27ae60" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#27ae60" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#223142" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} minTickGap={24} />
                <YAxis tick={axis} tickLine={false} axisLine={false} width={48} tickFormatter={(v) => `$${v}`} />
                <Tooltip
                  {...tooltipStyle()}
                  formatter={(v) => [formatCents(Math.round(Number(v) * 100)), "Profit"]}
                />
                <Area
                  type="linear"
                  dataKey="profit"
                  stroke="#27ae60"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: "#27ae60", strokeWidth: 0 }}
                  fill="url(#profitFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={splitData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#223142" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} minTickGap={16} />
                <YAxis tick={axis} tickLine={false} axisLine={false} width={48} tickFormatter={(v) => `$${v}`} />
                <Tooltip
                  {...tooltipStyle()}
                  cursor={{ fill: "#1a2634" }}
                  formatter={(v, name) => [
                    formatCents(Math.round(Number(v) * 100)),
                    name === "keep" ? "Kept in bank" : "To TFSA",
                  ]}
                />
                <Bar dataKey="keep" stackId="s" fill="#2d9cdb" radius={[0, 0, 4, 4]} />
                <Bar dataKey="tfsa" stackId="s" fill="#27ae60" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
