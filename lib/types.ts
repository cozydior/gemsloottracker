export type EntryType = "purchase" | "transfer"

export interface Entry {
  id: string
  type: EntryType
  amountCents: number
  date: string
  note: string
  createdAt: string
}

export type NewEntry = Omit<Entry, "id" | "createdAt">
