import type { Summary } from "./allocate"
import type { NewEntry } from "./types"

export function toCsv(summary: Summary): string {
  const header = ["date", "type", "amount", "note", "kept_in_bank", "sent_to_tfsa", "owed_after"]
  const money = (c: number) => (c / 100).toFixed(2)
  const quote = (s: string) => `"${s.replace(/"/g, '""')}"`
  const lines = summary.rows.map((r) =>
    [
      r.entry.date,
      r.entry.type,
      money(r.entry.amountCents),
      quote(r.entry.note),
      r.entry.type === "transfer" ? money(r.keepCents) : "",
      r.entry.type === "transfer" ? money(r.tfsaCents) : "",
      money(r.owedAfterCents),
    ].join(",")
  )
  return [header.join(","), ...lines].join("\n")
}

export function toJson(summary: Summary): string {
  const entries: NewEntry[] = summary.rows.map((r) => ({
    type: r.entry.type,
    amountCents: r.entry.amountCents,
    date: r.entry.date,
    note: r.entry.note,
  }))
  return JSON.stringify(entries, null, 2)
}

export function parseImport(text: string): NewEntry[] {
  const data: unknown = JSON.parse(text)
  if (!Array.isArray(data)) throw new Error("Expected a list of entries.")
  return data.map((item, i) => {
    const e = item as Partial<NewEntry>
    const ok =
      (e.type === "purchase" || e.type === "transfer") &&
      Number.isInteger(e.amountCents) &&
      (e.amountCents as number) > 0 &&
      typeof e.date === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(e.date)
    if (!ok) throw new Error(`Entry ${i + 1} is not valid.`)
    return {
      type: e.type as NewEntry["type"],
      amountCents: e.amountCents as number,
      date: e.date as string,
      note: typeof e.note === "string" ? e.note : "",
    }
  })
}

export function download(filename: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }))
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
