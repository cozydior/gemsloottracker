"use client"

import { Settings2 } from "lucide-react"
import { motion } from "motion/react"
import { Emote } from "@/components/emote"
import { GameIcon } from "@/components/game-icon"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { pickEmote } from "@/lib/emotes"
import type { GameStats } from "@/lib/categories"
import { formatCents } from "@/lib/money"
import { cn } from "@/lib/utils"
import { useState } from "react"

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
  const [emptyEmote] = useState(() => pickEmote("wait"))
  const maxSpent = Math.max(1, ...stats.map((s) => s.spentCents))

  return (
    <Card className="glow-card">
      <CardHeader>
        <CardTitle>Spending by game</CardTitle>
        <CardDescription>
          How much you have put into each game. Tap a game to filter the activity list.
        </CardDescription>
        <CardAction>
          <Button variant="outline" size="sm" onClick={onManage}>
            <Settings2 /> Manage games
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        {stats.length === 0 ? (
          <div className="flex items-center gap-3 rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
            <Emote id={emptyEmote.id} size={40} />
            <span>No games yet. Add one with Manage games, or create it while adding a purchase.</span>
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {stats.map((s, i) => {
              const active = selectedId === s.id
              return (
                <motion.li
                  key={s.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ type: "spring", stiffness: 200, damping: 22, delay: Math.min(i, 8) * 0.04 }}
                >
                  <button
                    type="button"
                    onClick={() => onSelect(active ? null : s.id)}
                    aria-pressed={active}
                    className={cn(
                      "w-full space-y-3 rounded-xl border p-3 text-left transition-colors hover:bg-accent/60",
                      active && "border-primary bg-primary/10"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <GameIcon name={s.name} color={s.color} icon={s.icon} size={36} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">{s.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {s.count} purchase{s.count === 1 ? "" : "s"}
                        </div>
                      </div>
                      <span className="text-sm font-semibold tabular text-loss">
                        {formatCents(s.spentCents)}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <motion.div
                        className="h-full rounded-full"
                        style={{ background: s.color }}
                        initial={{ width: 0 }}
                        animate={{ width: `${(s.spentCents / maxSpent) * 100}%` }}
                        transition={{ type: "spring", stiffness: 80, damping: 18 }}
                      />
                    </div>
                  </button>
                </motion.li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
