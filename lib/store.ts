import { getSupabase } from "./supabase"
import type { Entry, NewEntry } from "./types"

export interface EntryStore {
  list(): Promise<Entry[]>
  add(entry: NewEntry): Promise<Entry>
  update(id: string, patch: NewEntry): Promise<void>
  remove(id: string): Promise<void>
  addMany(entries: NewEntry[]): Promise<void>
}

const LOCAL_KEY = "gemsloot-tracker:entries:v1"

function newId(): string {
  return crypto.randomUUID()
}

export function readLocalEntries(): Entry[] {
  if (typeof window === "undefined") return []
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY)
    return raw ? (JSON.parse(raw) as Entry[]) : []
  } catch {
    return []
  }
}

export function clearLocalEntries() {
  window.localStorage.removeItem(LOCAL_KEY)
}

function writeLocal(entries: Entry[]) {
  window.localStorage.setItem(LOCAL_KEY, JSON.stringify(entries))
}

export const localStore: EntryStore = {
  async list() {
    return readLocalEntries()
  },
  async add(input) {
    const entry: Entry = { ...input, id: newId(), createdAt: new Date().toISOString() }
    writeLocal([...readLocalEntries(), entry])
    return entry
  },
  async update(id, patch) {
    writeLocal(readLocalEntries().map((e) => (e.id === id ? { ...e, ...patch } : e)))
  },
  async remove(id) {
    writeLocal(readLocalEntries().filter((e) => e.id !== id))
  },
  async addMany(inputs) {
    const now = Date.now()
    const entries = inputs.map<Entry>((input, i) => ({
      ...input,
      id: newId(),
      createdAt: new Date(now + i).toISOString(),
    }))
    writeLocal([...readLocalEntries(), ...entries])
  },
}

interface Row {
  id: string
  type: "purchase" | "transfer"
  amount_cents: number
  occurred_on: string
  note: string
  created_at: string
}

function fromRow(r: Row): Entry {
  return {
    id: r.id,
    type: r.type,
    amountCents: Number(r.amount_cents),
    date: r.occurred_on,
    note: r.note,
    createdAt: r.created_at,
  }
}

function toRow(e: NewEntry) {
  return {
    type: e.type,
    amount_cents: e.amountCents,
    occurred_on: e.date,
    note: e.note,
  }
}

export const cloudStore: EntryStore = {
  async list() {
    const { data, error } = await getSupabase()
      .from("entries")
      .select("*")
      .order("occurred_on", { ascending: true })
      .order("created_at", { ascending: true })
    if (error) throw new Error(error.message)
    return (data as Row[]).map(fromRow)
  },
  async add(input) {
    const { data, error } = await getSupabase()
      .from("entries")
      .insert(toRow(input))
      .select()
      .single()
    if (error) throw new Error(error.message)
    return fromRow(data as Row)
  },
  async update(id, patch) {
    const { error } = await getSupabase().from("entries").update(toRow(patch)).eq("id", id)
    if (error) throw new Error(error.message)
  },
  async remove(id) {
    const { error } = await getSupabase().from("entries").delete().eq("id", id)
    if (error) throw new Error(error.message)
  },
  async addMany(inputs) {
    if (inputs.length === 0) return
    const { error } = await getSupabase().from("entries").insert(inputs.map(toRow))
    if (error) throw new Error(error.message)
  },
}
