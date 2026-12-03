import type { Summary } from "./allocate"
import type { Category } from "./types"

export function toCsv(summary: Summary, categories: Category[]): string {
  const header = ["date", "type", "game", "amount", "note", "kept_in_bank", "sent_to_tfsa", "tfsa_moved", "owed_after"]
  const money = (c: number) => (c / 100).toFixed(2)
  const quote = (s: string) => `"${s.replace(/"/g, '""')}"`
  const lines = summary.rows.map((r) => {
    const isPending = r.entry.type === "transfer" && r.entry.status === "pending"
    const isTransfer = r.entry.type === "transfer" && !isPending
    const game = categories.find((c) => c.id === r.entry.categoryId)?.name ?? ""
    return [
      r.entry.date,
      isPending ? "cashout_pending" : r.entry.type,
      quote(game),
      money(r.entry.amountCents),
      quote(r.entry.note),
      isTransfer ? money(r.keepCents) : "",
      isTransfer ? money(r.tfsaCents) : "",
      isTransfer ? (r.entry.tfsaMoved ? "yes" : "no") : "",
      money(r.owedAfterCents),
    ].join(",")
  })
  return [header.join(","), ...lines].join("\n")
}

export function download(filename: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }))
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
