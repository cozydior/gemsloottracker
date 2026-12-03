import { describe, expect, it } from "vitest"
import { splitTransfer, summarize } from "./allocate"
import { parseDollarsToCents } from "./money"
import type { Entry } from "./types"

let n = 0
const e = (
  type: Entry["type"],
  dollars: string,
  date: string,
  createdAt = String(++n).padStart(6, "0")
): Entry => ({
  id: `id-${createdAt}`,
  type,
  amountCents: parseDollarsToCents(dollars)!,
  date,
  note: "",
  categoryId: null,
  tfsaMoved: false,
  keptDone: false,
  createdAt,
  status: "confirmed",
  grossCents: null,
  feeLtc: null,
  ltcCad: null,
})

describe("splitTransfer", () => {
  it("keeps the owed amount and sends the rest to the TFSA", () => {
    expect(splitTransfer(1000, 1300)).toEqual({ keepCents: 1000, tfsaCents: 300 })
  })

  it("keeps the whole transfer when it does not cover what is owed", () => {
    expect(splitTransfer(2500, 1300)).toEqual({ keepCents: 1300, tfsaCents: 0 })
  })

  it("sends everything to the TFSA when nothing is owed", () => {
    expect(splitTransfer(0, 500)).toEqual({ keepCents: 0, tfsaCents: 500 })
  })
})

describe("summarize", () => {
  it("handles the $10 bingo pass / $13 reward example", () => {
    const s = summarize([e("purchase", "10", "2026-01-01"), e("transfer", "13", "2026-01-02")])
    expect(s.rows[1].keepCents).toBe(1000)
    expect(s.rows[1].tfsaCents).toBe(300)
    expect(s.owedCents).toBe(0)
    expect(s.profitCents).toBe(300)
    expect(s.totalTfsaCents).toBe(300)
  })

  it("carries unreimbursed spend over to later transfers", () => {
    const s = summarize([
      e("purchase", "10", "2026-01-01"),
      e("purchase", "20", "2026-01-02"),
      e("transfer", "13", "2026-01-03"),
      e("transfer", "30", "2026-01-04"),
    ])
    expect(s.rows[2]).toMatchObject({ keepCents: 1300, tfsaCents: 0, owedAfterCents: 1700 })
    expect(s.rows[3]).toMatchObject({ keepCents: 1700, tfsaCents: 1300, owedAfterCents: 0 })
    expect(s.profitCents).toBe(1300)
  })

  it("sends a transfer to the TFSA when it arrives before any purchase", () => {
    const s = summarize([e("transfer", "5", "2026-01-01")])
    expect(s.rows[0]).toMatchObject({ keepCents: 0, tfsaCents: 500 })
  })

  it("keeps same-day entries in the order they were added", () => {
    const transfer = { ...e("transfer", "17.28", "2026-01-01"), tfsaMoved: true }
    const purchase = e("purchase", "0.77", "2026-01-01")
    const s = summarize([transfer, purchase])
    expect(s.rows[0].entry.type).toBe("transfer")
    expect(s.rows[0]).toMatchObject({ keepCents: 0, tfsaCents: 1728 })
    expect(s.depositedCents).toBe(1728)
    expect(s.owedCents).toBe(77)
    expect(s.keptWaitingCents).toBe(0)
    expect(s.profitCents).toBe(1651)
  })

  it("recalculates when an earlier entry is inserted", () => {
    const base = [e("transfer", "13", "2026-01-05")]
    expect(summarize(base).totalTfsaCents).toBe(1300)
    expect(summarize([...base, e("purchase", "10", "2026-01-01")]).totalTfsaCents).toBe(300)
  })

  it("never drifts on cents", () => {
    const s = summarize([
      e("purchase", "0.10", "2026-01-01"),
      e("purchase", "0.20", "2026-01-01"),
      e("transfer", "0.30", "2026-01-02"),
    ])
    expect(s.rows[2]).toMatchObject({ keepCents: 30, tfsaCents: 0, owedAfterCents: 0 })
  })

  it("keeps kept + tfsa equal to received", () => {
    const s = summarize([
      e("purchase", "7.77", "2026-02-01"),
      e("transfer", "9.99", "2026-02-02"),
      e("purchase", "3.33", "2026-02-03"),
      e("transfer", "1.11", "2026-02-04"),
    ])
    expect(s.totalKeptCents + s.totalTfsaCents).toBe(s.totalReceivedCents)
  })
})

describe("pending TFSA transfers", () => {
  it("only counts transfers not yet marked as moved", () => {
    const first = { ...e("transfer", "13", "2026-01-02"), tfsaMoved: true }
    const s = summarize([
      e("purchase", "10", "2026-01-01"),
      first,
      e("purchase", "5", "2026-01-03"),
      e("transfer", "9", "2026-01-04"),
    ])
    expect(s.totalTfsaCents).toBe(300 + 400)
    expect(s.tfsaPendingCents).toBe(400)
    expect(s.pendingTransferIds).toHaveLength(1)
  })
})

describe("deposited to TFSA", () => {
  it("only counts TFSA profit from transfers marked as moved", () => {
    const s = summarize([
      e("purchase", "10", "2026-01-01"),
      { ...e("transfer", "13", "2026-01-02"), tfsaMoved: true },
      e("purchase", "5", "2026-01-03"),
      e("transfer", "9", "2026-01-04"),
    ])
    expect(s.depositedCents).toBe(300)
    expect(s.rows[1].cumulativeDepositedCents).toBe(300)
    expect(s.rows[3].cumulativeDepositedCents).toBe(300)
  })
})

describe("deposited never goes negative", () => {
  it("ignores unconfirmed transfers and spending when summing deposits", () => {
    const s = summarize([
      e("purchase", "50", "2026-01-01"),
      { ...e("transfer", "10", "2026-01-02"), tfsaMoved: true },
      { ...e("transfer", "8", "2026-01-03"), tfsaMoved: true, status: "pending" as const },
    ])
    expect(s.depositedCents).toBe(0)
    expect(s.rows.every((r) => r.cumulativeDepositedCents >= 0)).toBe(true)
  })
})

describe("kept money", () => {
  it("only counts kept amounts not yet acknowledged", () => {
    const s = summarize([
      e("purchase", "10", "2026-01-01"),
      { ...e("transfer", "4", "2026-01-02"), keptDone: true },
      e("transfer", "13", "2026-01-03"),
    ])
    expect(s.totalKeptCents).toBe(1000)
    expect(s.keptWaitingCents).toBe(600)
    expect(s.keptWaitingIds).toHaveLength(1)
  })
})

describe("parseDollarsToCents", () => {
  it("parses common inputs", () => {
    expect(parseDollarsToCents("$1,234.5")).toBe(123450)
    expect(parseDollarsToCents("13")).toBe(1300)
    expect(parseDollarsToCents("0.07")).toBe(7)
    expect(parseDollarsToCents("abc")).toBeNull()
    expect(parseDollarsToCents("1.234")).toBeNull()
  })
})

describe("deposited is frozen once moved", () => {
  it("does not shrink when a backdated purchase changes the split", () => {
    const moved = { ...e("transfer", "13", "2026-01-02"), tfsaMoved: true, tfsaMovedCents: 300 }
    const before = summarize([e("purchase", "10", "2026-01-01"), moved])
    expect(before.depositedCents).toBe(300)
    const after = summarize([e("purchase", "10", "2026-01-01"), e("purchase", "2.50", "2026-01-01"), moved])
    expect(after.depositedCents).toBe(300)
  })
})
