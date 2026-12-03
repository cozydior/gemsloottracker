import type { LedgerRow } from "./allocate"
import type { Category } from "./types"

export const CATEGORY_COLORS = [
  "#3d95ff",
  "#2fd39b",
  "#f5b94a",
  "#ff5d73",
  "#9b8afb",
  "#22d3ee",
  "#f472b6",
  "#a3e635",
]

export const UNCATEGORIZED_ID = "none"

export interface GameStats {
  id: string
  name: string
  color: string
  icon: string | null
  spentCents: number
  count: number
}

export function statsByGame(rows: LedgerRow[], categories: Category[]): GameStats[] {
  const map = new Map<string, GameStats>()
  for (const c of categories) {
    map.set(c.id, { id: c.id, name: c.name, color: c.color, icon: c.icon, spentCents: 0, count: 0 })
  }
  const none: GameStats = {
    id: UNCATEGORIZED_ID,
    name: "No game set",
    color: "#5b6b88",
    icon: null,
    spentCents: 0,
    count: 0,
  }

  for (const r of rows) {
    if (r.entry.type !== "purchase") continue
    const stats = (r.entry.categoryId && map.get(r.entry.categoryId)) || none
    stats.spentCents += r.entry.amountCents
    stats.count += 1
  }

  const list = [...map.values()]
  if (none.count > 0) list.push(none)
  return list.sort((a, b) => b.spentCents - a.spentCents || a.name.localeCompare(b.name))
}

export function matchesGame(entry: { type: string; categoryId: string | null }, gameId: string): boolean {
  if (entry.type !== "purchase") return false
  return gameId === UNCATEGORIZED_ID ? !entry.categoryId : entry.categoryId === gameId
}
