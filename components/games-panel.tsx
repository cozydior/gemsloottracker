"use client"

import { Gamepad2, Settings2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { UNCATEGORIZED_ID, type GameStats } from "@/lib/categories"
import { formatCents, formatSignedCents } from "@/lib/money"
import { cn } from "@/lib/utils"

export function GamesPanel({
  stats,
  selectedId,
  onSelect,
  onManage,
}: {
  stats: GameStats[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  onManage: () => void
}) {
  const maxFlow = Math.max(1, ...stats.map((s) => Math.max(s.spentCents, s.receivedCents)))

  return (
    <Card className="glow-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Gamepad2 className="size-4 text-primary" /> By game
        </CardTitle>
        <CardDescription>
          What each game cost you and paid back. Tap a game to filter the activity list.
        </CardDescription>
        <CardAction>
          <Button variant="outline" size="sm" onClick={onManage}>
            <Settings2 /> Manage games
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        {stats.length === 0 ? (
          <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
            No games yet. Add one with Manage games, or create it while adding a purchase.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {stats.map((s) => {
              const active = selectedId === s.id
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(active ? null : s.id)}
                    aria-pressed={active}
                    className={cn(
                      "w-full space-y-3 rounded-xl border p-3 text-left transition-colors hover:bg-accent/60",
                      active && "border-primary bg-primary/10"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-2 text-sm font-medium">
                        <span className="size-2.5 shrink-0 rounded-full" style={{ background: s.color }} />
                        <span className="truncate">{s.id === UNCATEGORIZED_ID ? "No game set" : s.name}</span>
                      </span>
                      <span
                        className={cn(
                          "text-sm font-semibold tabular",
                          s.profitCents >= 0 ? "text-gain" : "text-loss"
                        )}
                      >
                        {formatSignedCents(s.profitCents)}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="w-14">Spent</span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-loss"
                            style={{ width: `${(s.spentCents / maxFlow) * 100}%` }}
                          />
                        </div>
                        <span className="w-16 text-right tabular">{formatCents(s.spentCents)}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="w-14">Received</span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-gain"
                            style={{ width: `${(s.receivedCents / maxFlow) * 100}%` }}
                          />
                        </div>
                        <span className="w-16 text-right tabular">{formatCents(s.receivedCents)}</span>
                      </div>
                    </div>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
