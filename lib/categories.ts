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
  spentCents: number
  receivedCents: number
  profitCents: number
  count: number
}

export function statsByGame(rows: LedgerRow[], categories: Category[]): GameStats[] {
  const map = new Map<string, GameStats>()
  const ensure = (id: string, name: string, color: string) => {
    let s = map.get(id)
    if (!s) {
      s = { id, name, color, spentCents: 0, receivedCents: 0, profitCents: 0, count: 0 }
      map.set(id, s)
    }
    return s
  }
  for (const c of categories) ensure(c.id, c.name, c.color)

  for (const r of rows) {
    const cat = categories.find((c) => c.id === r.entry.categoryId)
    const s = cat ? ensure(cat.id, cat.name, cat.color) : ensure(UNCATEGORIZED_ID, "No game", "#5b6b88")
    if (r.entry.type === "purchase") s.spentCents += r.entry.amountCents
    else s.receivedCents += r.entry.amountCents
    s.count += 1
  }

  const list = [...map.values()].map((s) => ({ ...s, profitCents: s.receivedCents - s.spentCents }))
  return list
    .filter((s) => s.id !== UNCATEGORIZED_ID || s.count > 0)
    .sort((a, b) => b.spentCents + b.receivedCents - (a.spentCents + a.receivedCents))
}
