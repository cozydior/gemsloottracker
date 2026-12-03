export type EntryType = "purchase" | "transfer"

export interface Entry {
  id: string
  type: EntryType
  amountCents: number
  date: string
  note: string
  categoryId: string | null
  tfsaMoved: boolean
  createdAt: string
}

export type NewEntry = Pick<Entry, "type" | "amountCents" | "date" | "note" | "categoryId">

export interface Category {
  id: string
  name: string
  color: string
  icon: string | null
}

export interface NewCategory {
  name: string
  color: string
  icon?: string | null
}
