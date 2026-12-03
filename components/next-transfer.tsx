"use client"

import { useState } from "react"
import { ArrowRight, Landmark, PiggyBank } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { splitTransfer } from "@/lib/allocate"
import { formatCents, parseDollarsToCents } from "@/lib/money"
import { SplitBar } from "@/components/split-bar"

export function NextTransfer({ owedCents }: { owedCents: number }) {
  const [value, setValue] = useState("")
  const cents = parseDollarsToCents(value)
  const split = cents && cents > 0 ? splitTransfer(owedCents, cents) : null
  const stillOwed = split ? owedCents - split.keepCents : owedCents

  return (
    <Card>
      <CardHeader>
        <CardTitle>Next transfer</CardTitle>
        <CardDescription>
          Type what Gemsloot is about to send and see where it should go.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="relative">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-lg text-muted-foreground">$</span>
          <Input
            inputMode="decimal"
            placeholder="0.00"
            aria-label="Incoming transfer amount"
            className="h-12 pl-7 text-xl tabular"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </div>

        {split ? (
          <div className="space-y-3">
            <SplitBar keepCents={split.keepCents} tfsaCents={split.tfsaCents} className="h-3" />
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-chart-2/30 bg-chart-2/10 p-3">
                <div className="flex items-center gap-1.5 text-xs text-chart-2">
                  <Landmark className="size-3.5" /> Keep in bank
                </div>
                <div className="mt-1 text-xl font-semibold tabular">{formatCents(split.keepCents)}</div>
              </div>
              <div className="rounded-xl border border-chart-1/30 bg-chart-1/10 p-3">
                <div className="flex items-center gap-1.5 text-xs text-chart-1">
                  <PiggyBank className="size-3.5" /> Send to TFSA
                </div>
                <div className="mt-1 text-xl font-semibold tabular">{formatCents(split.tfsaCents)}</div>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              {stillOwed > 0
                ? `You will still have ${formatCents(stillOwed)} of spend left to cover.`
                : "This covers everything you have spent so far."}
            </p>
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-xl border border-dashed p-3 text-sm text-muted-foreground">
            <ArrowRight className="size-4 shrink-0" />
            {owedCents > 0
              ? `${formatCents(owedCents)} of spend is waiting to be covered.`
              : "Nothing is owed, so the whole transfer would go to your TFSA."}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
