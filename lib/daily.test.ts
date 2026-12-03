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
  keptDone: false,
  createdAt: String(n).padStart(6, "0"),
  status: "confirmed",
  grossCents: null,
  feeLtc: null,
  ltcCad: null,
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

describe("buildDaily on paper profit", () => {
  it("adds the Gemsloot balance and in-flight cash-outs to profit", () => {
    const pending: Entry = { ...e("transfer", 500, "2026-12-08"), status: "pending", grossCents: 500 }
    const { rows } = summarize([e("purchase", 1000, "2026-12-02"), e("transfer", 1300, "2026-12-04"), pending])
    const snaps = [
      { id: "s1", balanceCents: 2000, date: "2026-12-03", createdAt: "1" },
      { id: "s2", balanceCents: 1500, date: "2026-12-08", createdAt: "2" },
    ]
    const days = buildDaily(rows, "30", today, snaps)
    const at = (d: string) => days.find((x) => x.date === d)!
    expect(at("2026-12-02").paperProfitCents).toBe(-1000)
    expect(at("2026-12-03").paperProfitCents).toBe(-1000 + 2000)
    expect(at("2026-12-04").profitCents).toBe(300)
    expect(at("2026-12-04").paperProfitCents).toBe(300 + 2000)
    expect(at("2026-12-08").paperProfitCents).toBe(300 + 1500 + 500)
    expect(at("2026-12-08").receivedCents).toBe(0)
  })

  it("ignores pending cash-outs in the solid profit", () => {
    const pending: Entry = { ...e("transfer", 500, "2026-12-08"), status: "pending", grossCents: 500 }
    const { rows, profitCents, inFlightCents } = summarize([e("purchase", 1000, "2026-12-02"), pending])
    expect(profitCents).toBe(-1000)
    expect(inFlightCents).toBe(500)
    expect(buildDaily(rows, "30", today).at(-1)?.profitCents).toBe(-1000)
  })
})
