import type { Entry } from "./types"

export interface Split {
  keepCents: number
  tfsaCents: number
}

export interface LedgerRow {
  entry: Entry
  owedBeforeCents: number
  owedAfterCents: number
  keepCents: number
  tfsaCents: number
  cumulativeProfitCents: number
  cumulativeDepositedCents: number
}

export interface Summary {
  rows: LedgerRow[]
  totalSpentCents: number
  totalReceivedCents: number
  totalKeptCents: number
  keptWaitingCents: number
  keptWaitingIds: string[]
  totalTfsaCents: number
  tfsaPendingCents: number
  pendingTransferIds: string[]
  pendingTransfers: { id: string; cents: number }[]
  owedCents: number
  profitCents: number
  depositedCents: number
  inFlightCents: number
  pendingCashOuts: Entry[]
}

export function splitTransfer(owedCents: number, transferCents: number): Split {
  const keepCents = Math.min(Math.max(owedCents, 0), transferCents)
  return { keepCents, tfsaCents: transferCents - keepCents }
}

export function sortEntries(entries: Entry[]): Entry[] {
  return [...entries].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1
    if (a.type !== b.type) return a.type === "purchase" ? -1 : 1
    return a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0
  })
}

export function summarize(entries: Entry[]): Summary {
  let owed = 0
  let spent = 0
  let received = 0
  let kept = 0
  let deposited = 0
  let keptWaiting = 0
  const keptIds: string[] = []
  let tfsa = 0
  let pending = 0
  const pendingIds: string[] = []
  const pendingItems: { id: string; cents: number }[] = []
  let inFlight = 0
  const pendingCashOuts: Entry[] = []
  const rows: LedgerRow[] = []

  for (const entry of sortEntries(entries)) {
    const owedBefore = owed
    let keepCents = 0
    let tfsaCents = 0

    if (entry.type === "transfer" && entry.status === "pending") {
      inFlight += entry.amountCents
      pendingCashOuts.push(entry)
    } else if (entry.type === "purchase") {
      owed += entry.amountCents
      spent += entry.amountCents
    } else {
      const split = splitTransfer(owed, entry.amountCents)
      keepCents = split.keepCents
      tfsaCents = split.tfsaCents
      owed -= keepCents
      received += entry.amountCents
      kept += keepCents
      if (!entry.keptDone && keepCents > 0) {
        keptWaiting += keepCents
        keptIds.push(entry.id)
      }
      tfsa += tfsaCents
      if (entry.tfsaMoved && entry.status === "confirmed") {
        deposited += Math.max(0, entry.tfsaMovedCents ?? tfsaCents)
      }
      if (!entry.tfsaMoved && tfsaCents > 0) {
        pending += tfsaCents
        pendingIds.push(entry.id)
        pendingItems.push({ id: entry.id, cents: tfsaCents })
      }
    }

    rows.push({
      entry,
      owedBeforeCents: owedBefore,
      owedAfterCents: owed,
      keepCents,
      tfsaCents,
      cumulativeProfitCents: received - spent,
      cumulativeDepositedCents: deposited,
    })
  }

  return {
    rows,
    totalSpentCents: spent,
    totalReceivedCents: received,
    totalKeptCents: kept,
    keptWaitingCents: keptWaiting,
    keptWaitingIds: keptIds,
    totalTfsaCents: tfsa,
    tfsaPendingCents: pending,
    pendingTransferIds: pendingIds,
    pendingTransfers: pendingItems,
    owedCents: owed,
    profitCents: received - spent,
    depositedCents: deposited,
    inFlightCents: inFlight,
    pendingCashOuts,
  }
}
