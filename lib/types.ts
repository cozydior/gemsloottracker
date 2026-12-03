export type EntryType = "purchase" | "transfer"

export type EntryStatus = "pending" | "confirmed"

export interface Entry {
  id: string
  type: EntryType
  amountCents: number
  date: string
  note: string
  categoryId: string | null
  tfsaMoved: boolean
  tfsaMovedCents?: number | null
  keptDone: boolean
  createdAt: string
  status: EntryStatus
  grossCents: number | null
  feeLtc: number | null
  ltcCad: number | null
}

export interface BalanceSnapshot {
  id: string
  balanceCents: number
  date: string
  createdAt: string
}

export type NewEntry = Pick<Entry, "type" | "amountCents" | "date" | "note" | "categoryId"> &
  Partial<Pick<Entry, "status" | "grossCents" | "feeLtc" | "ltcCad">>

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
