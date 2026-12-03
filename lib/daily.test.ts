import { describe, expect, it } from "vitest"
import { summarize } from "./allocate"
import { buildDaily } from "./daily"
import type { Entry } from "./types"

let n = 0
const e = (type: Entry["type"], cents: number, date: string): Entry => ({
  id: `id-${++n}`,
  type,
  amountCents: cents,
  date,
  note: "",
  categoryId: null,
  tfsaMoved: false,
  createdAt: String(n).padStart(6, "0"),
})

const today = new Date(2026, 11, 10)

describe("buildDaily", () => {
  it("returns nothing without entries", () => {
    expect(buildDaily([], "30", today)).toEqual([])
  })

  it("groups several entries on one day into a single point", () => {
    const { rows } = summarize([
      e("purchase", 1000, "2026-12-02"),
      e("transfer", 1300, "2026-12-02"),
      e("purchase", 500, "2026-12-02"),
    ])
    const days = buildDaily(rows, "30", today)
    const dec2 = days.filter((d) => d.date === "2026-12-02")
    expect(dec2).toHaveLength(1)
    expect(dec2[0].count).toBe(3)
    expect(dec2[0].spentCents).toBe(1500)
    expect(dec2[0].receivedCents).toBe(1300)
    expect(dec2[0].profitCents).toBe(-200)
  })

  it("fills every day in the window and carries profit forward", () => {
    const { rows } = summarize([e("purchase", 1000, "2026-12-02"), e("transfer", 1300, "2026-12-04")])
    const days = buildDaily(rows, "30", today)
    expect(days).toHaveLength(30)
    expect(days[days.length - 1].date).toBe("2026-12-10")
    expect(days.find((d) => d.date === "2026-12-03")?.profitCents).toBe(-1000)
    expect(days[days.length - 1].profitCents).toBe(300)
    expect(days[0].profitCents).toBe(0)
  })

  it("starts the window with the profit made before it", () => {
    const { rows } = summarize([e("purchase", 1000, "2026-01-02"), e("transfer", 1300, "2026-01-03")])
    const days = buildDaily(rows, "30", today)
    expect(days[0].profitCents).toBe(300)
    expect(days[0].count).toBe(0)
  })

  it("shows the whole history for all time", () => {
    const { rows } = summarize([e("purchase", 1000, "2026-10-01")])
    const days = buildDaily(rows, "all", today)
    expect(days[0].date).toBe("2026-10-01")
    expect(days[days.length - 1].date).toBe("2026-12-10")
  })
})
