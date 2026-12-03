"use client"

import { useState } from "react"
import { Landmark, PiggyBank } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { MoodEmote } from "@/components/mood-emote"
import { SplitBar } from "@/components/split-bar"
import { splitTransfer } from "@/lib/allocate"
import { formatCents, parseDollarsToCents } from "@/lib/money"

export function NextTransfer({ owedCents }: { owedCents: number }) {
  const [value, setValue] = useState("")
  const cents = parseDollarsToCents(value)
  const split = cents && cents > 0 ? splitTransfer(owedCents, cents) : null
  const stillOwed = split ? owedCents - split.keepCents : owedCents

  return (
    <Card className="glow-card h-full">
      <CardHeader>
        <CardTitle>Planning a transfer?</CardTitle>
        <CardDescription>
          Type how much Gemsloot is about to send you and see where it should go.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="relative">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-lg text-muted-foreground">
            $
          </span>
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
              <div className="rounded-xl border border-bank/30 bg-bank/10 p-3">
                <div className="flex items-center gap-1.5 text-xs text-bank">
                  <Landmark className="size-3.5" /> Keep in bank
                </div>
                <div className="mt-1 text-xl font-semibold tabular">{formatCents(split.keepCents)}</div>
              </div>
              <div className="rounded-xl border border-tfsa/30 bg-tfsa/10 p-3">
                <div className="flex items-center gap-1.5 text-xs text-tfsa">
                  <PiggyBank className="size-3.5" /> Send to TFSA
                </div>
                <div className="mt-1 text-xl font-semibold tabular">{formatCents(split.tfsaCents)}</div>
              </div>
            </div>
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <MoodEmote mood={split.tfsaCents > 0 ? "gain" : "neutral"} size={28} />
              {stillOwed > 0
                ? `After this you will still need ${formatCents(stillOwed)} in the bank for unpaid spending.`
                : "This pays back everything you have spent so far."}
            </p>
          </div>
        ) : (
          <p className="flex items-center gap-3 rounded-xl border border-dashed p-3 text-sm text-muted-foreground">
            <MoodEmote mood="wait" size={40} />
            <span>
            {owedCents > 0
              ? `Right now ${formatCents(owedCents)} of your spending is waiting to be paid back.`
              : "Nothing is waiting to be paid back, so a new transfer would go entirely to your TFSA."}
            </span>
          </p>
        )}
      </CardContent>
    </Card>
  )
}
