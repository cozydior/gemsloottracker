import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns"
import type { LedgerRow } from "./allocate"
import type { BalanceSnapshot } from "./types"

export type RangeKey = "30" | "60" | "90" | "120" | "360" | "all"

export const RANGES: { key: RangeKey; label: string; days: number | null }[] = [
  { key: "30", label: "30D", days: 30 },
  { key: "60", label: "60D", days: 60 },
  { key: "90", label: "90D", days: 90 },
  { key: "120", label: "120D", days: 120 },
  { key: "360", label: "360D", days: 360 },
  { key: "all", label: "All", days: null },
]

export const DEFAULT_RANGE: RangeKey = "30"

export interface DayPoint {
  date: string
  label: string
  longLabel: string
  profitCents: number
  depositedCents: number
  paperProfitCents: number
  balanceCents: number
  changeCents: number
  spentCents: number
  receivedCents: number
  keepCents: number
  tfsaCents: number
  count: number
  notes: string[]
}

const MIN_ALL_DAYS = 7
const iso = (d: Date) => format(d, "yyyy-MM-dd")

export function buildDaily(
  rows: LedgerRow[],
  range: RangeKey,
  today: Date = new Date(),
  snapshots: BalanceSnapshot[] = []
): DayPoint[] {
  if (rows.length === 0) return []

  const byDay = new Map<string, LedgerRow[]>()
  for (const r of rows) {
    const list = byDay.get(r.entry.date)
    if (list) list.push(r)
    else byDay.set(r.entry.date, [r])
  }

  const firstDate = parseISO(rows[0].entry.date)
  const lastDate = parseISO(rows[rows.length - 1].entry.date)
  const todayDate = parseISO(iso(today))
  const end = lastDate > todayDate ? lastDate : todayDate

  const days = RANGES.find((r) => r.key === range)?.days ?? null
  const start =
    days !== null
      ? addDays(end, -(days - 1))
      : differenceInCalendarDays(end, firstDate) + 1 < MIN_ALL_DAYS
        ? addDays(end, -(MIN_ALL_DAYS - 1))
        : firstDate

  let running = 0
  let deposited = 0
  for (const r of rows) {
    if (parseISO(r.entry.date) >= start) break
    running = r.cumulativeProfitCents
    deposited = r.cumulativeDepositedCents
  }

  const orderedSnapshots = [...snapshots].sort(
    (a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt)
  )
  const inFlight = rows.filter((r) => r.entry.type === "transfer" && r.entry.status === "pending")
  let snapIndex = 0
  let balance = 0

  const total = differenceInCalendarDays(end, start) + 1
  const points: DayPoint[] = []
  for (let i = 0; i < total; i++) {
    const day = addDays(start, i)
    const key = iso(day)
    const entries = byDay.get(key) ?? []
    const before = running
    while (snapIndex < orderedSnapshots.length && orderedSnapshots[snapIndex].date <= key) {
      balance = orderedSnapshots[snapIndex].balanceCents
      snapIndex++
    }
    const inFlightCents = inFlight.reduce((sum, r) => (r.entry.date <= key ? sum + r.entry.amountCents : sum), 0)
    if (entries.length) {
      running = entries[entries.length - 1].cumulativeProfitCents
      deposited = entries[entries.length - 1].cumulativeDepositedCents
    }

    let spent = 0
    let received = 0
    let keep = 0
    let tfsa = 0
    for (const r of entries) {
      if (r.entry.type === "purchase") spent += r.entry.amountCents
      else if (r.entry.status === "pending") continue
      else {
        received += r.entry.amountCents
        keep += r.keepCents
        tfsa += r.tfsaCents
      }
    }

    points.push({
      date: key,
      label: format(day, "MMM d"),
      longLabel: format(day, "EEE, MMM d, yyyy"),
      profitCents: running,
      depositedCents: deposited,
      paperProfitCents: running + (orderedSnapshots.length ? balance : 0) + inFlightCents,
      balanceCents: balance,
      changeCents: running - before,
      spentCents: spent,
      receivedCents: received,
      keepCents: keep,
      tfsaCents: tfsa,
      count: entries.length,
      notes: entries.map(
        (r) => r.entry.note || (r.entry.type === "transfer" ? "Gemsloot transfer" : "Purchase")
      ),
    })
  }
  return points
}
